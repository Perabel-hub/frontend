import { loadRoomClient } from "./helpers/room-client.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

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
  const exports = loadRoomClient({
    AbortSignal, Event, Error,
    window: { dispatchEvent: event => dispatched.push(event.type) },
    setTimeout: (callback, delay) => { timers.set(++timerId, { callback, delay }); return timerId; },
    clearTimeout: id => timers.delete(id),
    fetch: async (url, options) => { requests.push({ url, options }); return Response.json({ accessToken: "memory-only" }, { status }); },
  }, {
    "socket.io-client": { io: (_url, options) => { config = options; return socket; } },
  });
  const client = exports.createGameClient(undefined, authenticated);
  return { client, socket, timers, dispatched, requests, get config() { return config; },
    push: (name, value) => { for (const cb of events.get(name) || []) cb(value); } };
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

const seated = { id: "room", roomCode: "ABC123", name: "Room", hostId: "viewer", players: ["viewer"], maxPlayer: 2, status: "watting" };
/** Enter a room, then hand control of replies and timers to the test. */
async function playing() {
  const h = harness();
  h.recover = () => ({ success: true, room: seated });
  const emit = h.socket.emitWithAck;
  h.socket.emitWithAck = async (name, body) => name === "room:recover" ? h.recover() : emit(name, body);
  h.fire = delay => {
    const entry = [...h.timers].find(([, timer]) => timer.delay === delay);
    assert.ok(entry, `No timer after ${delay}ms`);
    h.timers.delete(entry[0]);
    entry[1].callback();
    return tick();
  };
  h.client.start(); await tick();
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  return h;
}

test("an auth outage during the handshake waits for a token instead of signing out", async () => {
  const h = harness({ status: 503 });
  h.socket.active = true;
  let auth;
  h.config.auth(value => { auth = value; });
  await tick();
  assert.equal(auth, undefined);
  const [retry] = h.timers.values();
  assert.equal(retry.delay, 1000);
  assert.deepEqual(h.dispatched, []);
  // A newer attempt takes over, so the abandoned one must not answer as well.
  let latest;
  h.config.auth(value => { latest = value; });
  await tick();
  retry.callback(); await tick();
  assert.equal(auth, undefined);
  assert.equal(latest, undefined);
  assert.equal(h.config.reconnectionAttempts, undefined);
});

test("a match stays on screen while the server closes the connection and refuses it", async () => {
  const h = await playing();
  h.socket.connected = false;
  h.push("disconnect", "io server disconnect");
  assert.equal(h.client.getSnapshot().status, "reconnecting");
  h.push("connect_error", new Error("AUTH_UNAVAILABLE"));
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  assert.equal(h.client.getSnapshot().error, "");
  assert.deepEqual(h.dispatched, []);
  await h.fire(2000);
  assert.equal(h.socket.connected, true);
  assert.equal(h.client.getSnapshot().status, "connected");
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
});

test("recovery repeats temporary failures but accepts a definite loss of the room", async () => {
  const h = await playing();
  h.recover = () => ({ success: false, retryable: true, message: "잠시 후 다시 시도해 주세요." });
  h.socket.disconnect(); h.socket.connect(); await tick();
  await h.fire(2000);
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  assert.equal(h.client.getSnapshot().status, "reconnecting");
  h.recover = () => { throw new Error("operation has timed out"); };
  await h.fire(2000);
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  h.recover = () => ({ success: true, room: seated });
  await h.fire(2000);
  assert.equal(h.client.getSnapshot().status, "connected");
});

test("only a rejected login stops reconnecting", async () => {
  const h = await playing();
  h.socket.connected = false;
  h.push("connect_error", new Error("UNAUTHORIZED"));
  assert.equal(h.client.getSnapshot().status, "closed");
  assert.ok(h.dispatched.includes("perabel:unauthorized"));
});

test('maintenance preserves existing membership during drain and clears only on closure', async () => {
  const h = await playing();
  h.push('server:maintenance', { mode: 'draining' });
  assert.equal(h.client.getSnapshot().maintenanceMode, 'draining');
  assert.equal(h.client.getSnapshot().room.roomCode, 'ABC123');
  h.push('room:maintenance-closed', { roomCode: 'ABC123' });
  assert.equal(h.client.getSnapshot().room, null);
  assert.equal(h.client.getSnapshot().maintenanceRedirect, true);
  h.push('server:maintenance', { mode: 'maintenance' });
  assert.equal(h.client.getSnapshot().maintenanceMode, 'maintenance');
  assert.equal(h.client.getSnapshot().room, null);
  h.push('server:maintenance', { mode: 'normal' });
  assert.equal(h.client.getSnapshot().maintenanceRedirect, false);
});

test('maintenance mode is visible to guest visitors without authenticating', async () => {
  const h = harness({ authenticated: false });
  h.client.start(); await tick();
  h.push('server:maintenance', { mode: 'maintenance' });
  assert.equal(h.client.getSnapshot().maintenanceMode, 'maintenance');
  assert.equal(h.client.getSnapshot().guest, true);
  assert.equal(h.client.getSnapshot().status, 'connected');
});
