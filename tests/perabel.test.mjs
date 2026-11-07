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
const types = load("../features/perabel/shared/types.ts");
const clientModule = load("../features/perabel/shared/room-socket.ts", {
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
     room({ name: " " }), room({ roomCode: undefined }), room({ roomCode: "abc123" }), room({ roomCode: "ABCDE" }),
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

test("game actions follow server broadcasts and strokes ignore stale turns and cleared canvases", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  h.replies.set("room:ready", ({ ready }) => {
    h.push("room:update", room({ readyPlayerIds: ready ? ["host"] : [] }));
    return { success: true };
  });
  await h.client.ready(true);
  assert.equal(h.client.getSnapshot().room.readyPlayerIds[0], "host");
  const game = { turnId: "turn-1", order: ["host", "guest"], turn: 0, drawerId: "host", phase: "drawing", endsAt: 99_999,
    word: "고양이", strokes: [], canvasVersion: 0, guessed: [], scores: { host: 0, guest: 0 }, messages: [], result: "" };
  h.replies.set("game:start", () => {
    h.push("room:update", room({ status: "playing", players: ["host", "guest"], game }));
    return { success: true };
  });
  await h.client.startGame();
  const stroke = { x1: 0, y1: 0, x2: 10, y2: 20, color: "#243248", width: 6 };
  const event = { roomCode: "ABC123", turnId: "turn-1", canvasVersion: 0, stroke };
  h.push("game:stroke", event);
  assert.equal(h.client.getSnapshot().room.game.strokes.length, 1);
  for (const change of [{ roomCode: "XYZ789" }, { turnId: "turn-old" }, { canvasVersion: 1 }, { stroke: { ...stroke, x2: Infinity } }]) h.push("game:stroke", { ...event, ...change });
  assert.equal(h.client.getSnapshot().room.game.strokes.length, 1);
  h.replies.set("game:clear", () => {
    h.push("room:update", room({ status: "playing", players: ["host", "guest"], game: { ...game, strokes: [], canvasVersion: 1 } }));
    return { success: true };
  });
  await h.client.clearCanvas("turn-1");
  h.push("game:stroke", event);
  assert.equal(h.client.getSnapshot().room.game.strokes.length, 0);
  h.push("game:stroke", { ...event, canvasVersion: 1 });
  assert.equal(h.client.getSnapshot().room.game.strokes.length, 1);
  let finish;
  h.replies.set("game:draw-batch", () => new Promise(resolve => { finish = resolve; }));
  const drawing = h.client.draw("turn-1", 1, stroke);
  assert.equal(h.client.getSnapshot().pending, false);
  await new Promise(resolve => setTimeout(resolve, 60));
  finish({ success: true }); await drawing;
  h.replies.set("game:guess", () => ({ success: false, message: "지금은 정답을 제출할 수 없어요." }));
  await assert.rejects(h.client.guess("turn-1", "고양이"), /정답/);
  assert.equal(h.client.getSnapshot().room.game.scores.host, 0);
  h.client.stop(); await tick();
});

test("drawing reports rejected and malformed acknowledgements so previews can be discarded", async () => {
  const h = harness(); await tick();
  const stroke = { x1: 1, y1: 2, x2: 3, y2: 4, color: "#243248", width: 6 };
  h.replies.set("game:draw-batch", () => ({ success: false, message: "출제자만 그릴 수 있어요." }));
  assert.equal(await h.client.draw("turn-1", 0, stroke), false);
  assert.match(h.client.getSnapshot().error, /출제자/);
  h.replies.set("game:draw-batch", () => ({}));
  assert.equal(await h.client.draw("turn-1", 0, stroke), false);
  assert.match(h.client.getSnapshot().error, /응답/);
  h.replies.set("game:draw-batch", () => ({ success: true }));
  assert.equal(await h.client.draw("turn-1", 0, stroke), true);
  h.client.stop(); await tick();
});

test("drawing batches strokes and metadata updates preserve the current canvas", async () => {
  const h = harness(); await tick();
  h.replies.set("room:create", () => ({ success: true, room: room() })); await h.client.create({ name: "batch", maxPlayers: 4 });
  const game = { turnId: "batch-turn", order: ["host", "guest"], turn: 0, drawerId: "host", phase: "drawing", endsAt: 99_999,
    word: "cat", strokes: [], canvasVersion: 0, guessed: [], scores: { host: 0, guest: 0 }, messages: [], result: "" };
  h.push("room:update", room({ status: "playing", players: ["host", "guest"], game }));
  const stroke = { x1: 1, y1: 2, x2: 3, y2: 4, color: "#123456", width: 8, tool: "fill" };
  h.replies.set("game:draw-batch", () => ({ success: true }));
  await Promise.all([h.client.draw("batch-turn", 0, stroke), h.client.draw("batch-turn", 0, stroke)]);
  assert.equal(h.calls.filter(call => call.name === "game:draw-batch").length, 1);
  assert.equal(h.calls.find(call => call.name === "game:draw-batch").payload.strokes.length, 2);
  const update = { roomCode: "ABC123", turnId: "batch-turn", canvasVersion: 0, strokes: [stroke, stroke] };
  h.push("game:strokes", update);
  const metadata = { ...game };
  delete metadata.strokes;
  h.push("room:state", room({ status: "playing", players: ["host", "guest"], game: { ...metadata, scores: { host: 50, guest: 100 } } }));
  assert.equal(h.client.getSnapshot().room.game.strokes.length, 2);
  assert.equal(h.client.getSnapshot().room.game.scores.guest, 100);
  h.push("game:strokes", { ...update, canvasVersion: 99 });
  assert.equal(h.client.getSnapshot().room.game.strokes.length, 2);
  h.client.stop(); await tick();
});

test("region fill respects boundaries, canvas edges and no-op colors", () => {
  const { floodFill } = load("../features/perabel/games/drawing/canvas-paint.ts");
  const data = new Uint8ClampedArray(5 * 5 * 4).fill(255);
  for (let y = 0; y < 5; y++) { const i = (y * 5 + 2) * 4; data[i] = data[i + 1] = data[i + 2] = 0; }
  let writes = 0;
  const context = { canvas: { width: 5, height: 5 }, getImageData: () => ({ data }), putImageData: () => writes++ };
  floodFill(context, 0, 0, "#ff0000");
  assert.deepEqual(Array.from(data.slice(0, 4)), [255, 0, 0, 255]);
  assert.deepEqual(Array.from(data.slice(2 * 4, 3 * 4)), [0, 0, 0, 255]);
  assert.deepEqual(Array.from(data.slice(4 * 4, 5 * 4)), [255, 255, 255, 255]);
  floodFill(context, 0, 0, "#ff0000"); assert.equal(writes, 1);
  floodFill(context, 5, 5, "#0000ff");
  assert.deepEqual(Array.from(data.slice(24 * 4, 25 * 4)), [0, 0, 255, 255]);
});

test("custom drawing settings and word-entry phase follow shared server state", async () => {
  const h = harness(); await tick();
  h.replies.set("room:create", () => ({ success: true, room: room() }));
  await h.client.create({ name: "settings", maxPlayers: 4 });
  const settings = { rounds: 2, drawSeconds: 90, wordSeconds: 30 };
  h.replies.set("drawing:settings", payload => { h.push("room:update", room({ drawingSettings: payload.settings, readyPlayerIds: [] })); return { success: true }; });
  await h.client.configureDrawing(settings);
  assert.equal(h.client.getSnapshot().room.drawingSettings.drawSeconds, 90);
  const game = { turnId: "word-turn", order: ["host", "guest", "host", "guest"], turn: 0, drawerId: "host", phase: "choosing", endsAt: 99_999, word: "", strokes: [], canvasVersion: 0, guessed: [], scores: { host: 0, guest: 0 }, messages: [], result: "" };
  const started = room({ players: ["host", "guest"], status: "playing", drawingSettings: settings, game });
  assert.equal(types.isGameRoom(started), true);
  assert.equal(types.isGameRoom({ ...started, drawingSettings: { ...settings, wordSeconds: 0 } }), false);
  h.push("room:update", started);
  h.replies.set("drawing:word", payload => { assert.equal(payload.text, "우주선"); h.push("room:update", { ...started, game: { ...game, phase: "drawing", word: payload.text } }); return { success: true }; });
  await h.client.chooseWord("word-turn", "우주선");
  assert.equal(h.client.getSnapshot().room.game.phase, "drawing");
  h.client.stop(); await tick();
});

test("spectator membership accepts updates and kick clears automatic reconnect intent", async () => {
  const h = harness(); await tick();
  const watching = room({ players: ["guest", "other"], spectatorIds: ["host"], gameType: "gomoku" });
  assert.equal(types.isGameRoom(watching), true);
  assert.equal(types.isGameRoom(room({players:[], spectatorIds:["host"]})), true);
  assert.equal(types.isGameRoom(room({spectatorIds:["host"]})), false);
  assert.equal(types.isGameRoom(room({spectatorIds:["a","a"]})), false);
  h.replies.set("room:join", () => ({success:true,room:watching}));
  await h.client.join("ABC123");
  h.push("room:update", {...watching, hostId:"guest"});
  assert.equal(h.client.getSnapshot().room.hostId,"guest");
  h.push("room:kicked", {roomCode:"ABC123"});
  assert.equal(h.client.getSnapshot().room,null);
  assert.match(h.client.getSnapshot().error,/퇴장/);
  h.socket.disconnect(); h.socket.connect(); await tick();
  assert.equal(h.calls.filter(c=>c.name === "room:join").length,1);
  h.client.stop(); await tick();
});

test("host drag actions send the target member while self role changes remain compatible", async () => {
  const h = harness(); await tick();
  h.replies.set("room:role", () => ({success:true}));
  await h.client.changeRole("spectator","guest");
  assert.equal(h.calls.at(-1).payload.playerId,"guest");
  assert.equal(h.calls.at(-1).payload.role,"spectator");
  await h.client.changeRole("player");
  assert.equal("playerId" in h.calls.at(-1).payload,false);
  h.client.stop(); await tick();
});

test("room chat accepts only current-room events and ignores duplicate messages", async () => {
 const h=harness(); await tick();
 h.replies.set("room:join",()=>({success:true,room:room()}));await h.client.join("ABC123");
 const message={id:"m1",playerId:"host",text:"hello",sentAt:1};
 h.push("room:chat",{roomCode:"OTHER1",message});assert.equal(h.client.getSnapshot().room.chat,undefined);
 h.push("room:chat",{roomCode:"ABC123",message});h.push("room:chat",{roomCode:"ABC123",message});
 assert.equal(h.client.getSnapshot().room.chat.length,1);
 h.push("room:chat",{roomCode:"ABC123",message:{...message,id:"m2",text:42}});
 assert.equal(h.client.getSnapshot().room.chat.length,1);
 h.client.stop();await tick();
});
