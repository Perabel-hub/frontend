import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

function harness({ status = 200, authenticated = true } = {}) {
  const events = new Map(), timers = new Map(), dispatched = [], requests = [];
  let config, timerId = 0;
  const socket = {
    connected: false, active: false, id: "viewer", io: { on() {} },
    on(name, callback) {
      const callbacks = events.get(name) || [];
      events.set(name, [...callbacks, callback]);
    },
    timeout() { return this; },
    async emitWithAck(name, body) { requests.push({ event: name, body }); return name === "room:list" ? [] : { success: true }; },
    connect() { this.connected = true; for (const cb of events.get("connect") || []) cb(); },
    disconnect() { this.connected = false; for (const cb of events.get("disconnect") || []) cb(); },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/perabel/shared/room-socket.ts", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, process: { env: {} }, AbortSignal, Event,
    window: { dispatchEvent: event => dispatched.push(event.type) },
    setTimeout: (callback, delay) => { timers.set(++timerId, { callback, delay }); return timerId; },
    clearTimeout: id => timers.delete(id),
    fetch: async (url, options) => { requests.push({ url, options }); return Response.json({ accessToken: "memory-only" }, { status }); },
    require: name => {
      if (name === "socket.io-client") return { io: (_url, options) => { config = options; return socket; } };
      if (name === "@/features/perabel/shared/types") return { isRoomList: Array.isArray };
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  const client = exports.createGameClient(undefined, authenticated);
  return { client, socket, timers, dispatched, requests, get config() { return config; },
    push: name => { for (const cb of events.get(name) || []) cb(); } };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('guest handshakes request no account token and start no renewal timer', async () => {
  const h = harness({ authenticated: false });
  const auth = await new Promise(resolve => h.config.auth(resolve));
  assert.equal(auth.guest, true);
  assert.equal(h.requests.length, 0);
  h.client.start(); await tick();
  assert.equal(h.timers.size, 0);
  assert.equal(h.requests.some(request => request.event === 'room:recover'), false);
});

test("socket handshake obtains an access token through same-origin POST", async () => {
  const h = harness();
  const auth = await new Promise(resolve => h.config.auth(resolve));
  assert.equal(auth.token, "memory-only");
  assert.equal(h.requests[0].url, "/api/auth/token");
  assert.equal(h.requests[0].options.method, "POST");
  assert.equal(h.config.autoConnect, false);
});

test("socket tokens renew without dropping the room connection and timers stop on disconnect", async () => {
  const h = harness();
  h.client.start();
  const renewal = [...h.timers.values()].find(timer => timer.delay === 600000);
  assert.ok(renewal);
  renewal.callback();
  await tick();
  assert.ok(h.requests.some(request => request.event === "auth:refresh" && request.body.token === "memory-only"));
  assert.equal(h.socket.connected, true);
  h.socket.disconnect();
  assert.equal([...h.timers.values()].filter(timer => timer.delay === 600000).length, 0);
});

test("revocation disconnects the game and invalidates the UI session", async () => {
  const h = harness();
  h.client.start();
  h.push("auth:expired");
  assert.equal(h.socket.connected, false);
  assert.ok(h.dispatched.includes("perabel:unauthorized"));
  const rejected = harness({ status: 401 });
  const auth = await new Promise(resolve => rejected.config.auth(resolve));
  assert.equal(auth.token, "");
  assert.ok(rejected.dispatched.includes("perabel:unauthorized"));
});

test("a replaced connection clears membership and waits for an explicit reconnect", async () => {
  const h = harness();
  h.client.start();
  h.push("auth:replaced");
  await tick();
  assert.equal(h.socket.connected, false);
  assert.equal(h.client.getSnapshot().replaced, true);
  assert.equal(h.client.getSnapshot().room, null);
  assert.equal(h.client.getSnapshot().rooms.length, 0);
  assert.equal(h.client.getSnapshot().status, "closed");
  assert.equal(h.timers.size, 0);
  assert.equal(h.dispatched.includes("perabel:unauthorized"), false);
  h.push("disconnect");
  assert.equal(h.client.getSnapshot().replaced, true);
  h.client.reconnect();
  await tick();
  assert.equal(h.socket.connected, true);
  assert.equal(h.client.getSnapshot().replaced, false);
  assert.equal(h.client.getSnapshot().status, "connected");
});
