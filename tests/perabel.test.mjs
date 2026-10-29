import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(file, globals = {}, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, setTimeout, clearTimeout, ...globals,
    require: name => {
      if (name in dependencies) return dependencies[name];
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  return exports;
}
const types = load("../features/perabel/types.ts");
const clientModule = load("../features/perabel/room-socket.ts", {
  process: { env: {} },
}, { "./types": types, "socket.io-client": { io: () => { throw new Error("Expected injected socket"); } } });
const room = (change = {}) => ({
  id: "internal-id", roomCode: "ABC123", name: "함께 즐겨요", hostId: "host", maxPlayer: 4,
  players: ["host"], status: "watting", ...change,
});
const tick = () => new Promise(resolve => setImmediate(resolve));

function harness() {
  const handlers = new Map(), managerHandlers = new Map(), calls = [];
  const replies = new Map([["room:list", () => []]]);
  const socket = {
    id: "host", connected: false, active: true,
    io: { on: (name, callback) => managerHandlers.set(name, callback) },
    on: (name, callback) => handlers.set(name, callback),
    timeout: () => socket,
    emitWithAck: async (name, payload) => {
      calls.push({ name, payload });
      if (!replies.has(name)) throw new Error("operation has timed out");
      return replies.get(name)(payload);
    },
    emit: (name, callback) => { calls.push({ name }); if (typeof callback === "function") callback(); },
    connect() { socket.connected = true; handlers.get("connect")?.(); },
    disconnect() { socket.connected = false; handlers.get("disconnect")?.(); },
  };
  const client = clientModule.createGameClient(socket);
  client.start();
  return { client, socket, handlers, managerHandlers, calls, replies, push: (name, value) => handlers.get(name)?.(value) };
}

test("GameRoom validates the actual server contract, including watting and maxPlayer", () => {
  assert.equal(types.isGameRoom(room()), true);
  assert.equal(types.isGameRoom(room({ maxPlayer: 16 })), true);
  for (const value of [null, {}, room({ status: "waiting" }), room({ maxPlayer: 17 }),
    room({ players: ["host", "host"] }), room({ players: ["guest"] }),
    room({ maxPlayer: 2, players: ["host", "two", "three"] }), room({ name: " " }), room({ roomCode: undefined }), room({ roomCode: "abc123" }), room({ roomCode: "ABCDE" }),
  ]) assert.equal(types.isGameRoom(value), false);
  assert.equal(types.isRoomList([room(), room()]), false);
  assert.equal(types.isRoomList([]), true);
});

test("creation validates trimmed names and the server's 2–16 player limit", () => {
  const input = types.validateRoomInput({ name: "  방  ", maxPlayers: 16 });
  assert.equal(input.name, "방");
  assert.equal(input.maxPlayers, 16);
  for (const settings of [{ name: "", maxPlayers: 4 }, { name: " ".repeat(3), maxPlayers: 4 },
    { name: "a".repeat(51), maxPlayers: 4 }, { name: "방", maxPlayers: 1 },
    { name: "방", maxPlayers: 17 }, { name: "방", maxPlayers: 2.5 },
  ]) assert.throws(() => types.validateRoomInput(settings));
});

test("create emits maxPlayers, preserves the socket and avoids duplicate joins after navigation", async () => {
  const h = harness(); await tick();
  h.replies.set("room:create", input => ({ success: true, room: room({ name: input.name, maxPlayer: input.maxPlayers }) }));
  const created = await h.client.create({ name: " 새 방 ", maxPlayers: 4 });
  assert.equal(created.name, "새 방");
  assert.equal(h.client.getSnapshot().viewerId, "host");
  const call = h.calls.find(call => call.name === "room:create");
  assert.equal(call.payload.name, "새 방"); assert.equal(call.payload.maxPlayers, 4);
  assert.equal("maxPlayer" in call.payload, false);
  await h.client.join(created.roomCode);
  assert.equal(h.calls.filter(call => call.name === "room:join").length, 0);
  h.push("room:update", room({ players: ["host", "guest"] }));
  assert.equal(h.client.getSnapshot().room.players.length, 2);
  h.client.stop(); await tick();
});

test("list broadcasts cannot be overwritten by a late list acknowledgment", async () => {
  const h = harness(); await tick();
  let resolve;
  h.replies.set("room:list", () => new Promise(done => { resolve = done; }));
  const refresh = h.client.refresh();
  h.push("room:list", [room()]);
  resolve([]);
  await refresh;
  assert.equal(h.client.getSnapshot().rooms.length, 1);
  h.push("room:list", [{ id: "bad" }]);
  assert.equal(h.client.getSnapshot().rooms.length, 1);
  assert.match(h.client.getSnapshot().error, /응답 형식/);
  h.client.stop(); await tick();
});

test("join uses roomCode and displays server rejections without inventing membership", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", payload => {
    assert.equal(payload.roomCode, "ABC123");
    assert.equal("roomId" in payload, false);
    return { success: false, message: "The room is completely full" };
  });
  await assert.rejects(h.client.join(" abc123 "), /completely full/);
  assert.equal(h.client.getSnapshot().room, null);
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  h.client.stop(); await tick();
});

test("leave waits for ack, clears membership and permits joining the next room", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  h.replies.set("room:leave", () => ({ success: false, message: "leave rejected" }));
  await h.client.join("ABC123");
  await assert.rejects(h.client.leave(), /leave rejected/);
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  h.replies.set("room:leave", () => ({ success: true }));
  await h.client.leave();
  assert.equal(h.client.getSnapshot().room, null);
  assert.equal(h.socket.connected, true);
  await h.client.join("ABC123");
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  h.client.stop(); await tick();
});

test("Strict Mode effect replay uses one connection and does not leave an active room", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  h.client.stop(); h.client.start();
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(h.calls.some(call => call.name === "room:leave"), false);
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  h.client.stop();
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(h.calls.filter(call => call.name === "room:leave").length, 1);
  assert.equal(h.socket.connected, false);
});

test("a response from a disconnected socket cannot restore stale membership", async () => {
  const h = harness(); await tick();
  let resolve;
  h.replies.set("room:join", () => new Promise(done => { resolve = done; }));
  const joining = h.client.join("ABC123");
  h.socket.disconnect();
  resolve({ success: true, room: room() });
  await assert.rejects(joining, /연결/);
  assert.equal(h.client.getSnapshot().room, null);
  h.client.stop(); await tick();
});


test("invalid codes fail before emitting and mismatched codes cannot establish membership", async () => {
  const h = harness(); await tick();
  for (const code of ["", "abc", "ABC12!", "ABC1234", "한글코드입력"]) {
    await assert.rejects(h.client.join(code), /6자리/);
  }
  assert.equal(h.calls.some(call => call.name === "room:join"), false);
  h.replies.set("room:join", () => ({ success: true, room: room({ roomCode: "XYZ789" }) }));
  await assert.rejects(h.client.join("ABC123"), /입장한 방 정보/);
  assert.equal(h.client.getSnapshot().room, null);
  h.client.stop(); await tick();
});

test("reconnection rejoins using the room code and ignores updates for other codes", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  h.push("room:update", room({ roomCode: "XYZ789", players: ["host", "guest"] }));
  assert.equal(h.client.getSnapshot().room.players.length, 1);
  h.socket.disconnect(); h.socket.connect(); await tick();
  const joins = h.calls.filter(call => call.name === "room:join");
  assert.equal(joins.length, 2);
  assert.equal(joins[1].payload.roomCode, "ABC123");
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  h.client.stop(); await tick();
});
