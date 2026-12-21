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
}, { "@/features/perabel/shared/types": types, "socket.io-client": { io: () => { throw new Error("Expected injected socket"); } } });
const room = (change = {}) => ({
  id: "internal-id", roomCode: "ABC123", name: "함께 즐겨요", hostId: "host", maxPlayer: 4,
  players: ["host"], status: "watting", ...change,
});
const tick = () => new Promise(resolve => setImmediate(resolve));

function harness(source = clientModule, authenticated = true) {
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
  const client = source.createGameClient(socket, authenticated);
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

test("join, recovery and live updates accept URL-backed account photos", async () => {
  const photo = "https://cdn.perabel.net/profiles/6aee6a1996994dbd5f910a6d/0fe815b3-ab08-47a7-a7da-c823333e3012.webp";
  const value = room({ memberProfiles: { host: { name: "참가자", photo } } });
  assert.equal(types.isGameRoom(value), true);
  for (const bad of ['javascript:alert(1)', 'https://example.com/photo.png', photo + '"', photo.replace('https:', 'http:')]) {
    assert.equal(types.isMemberProfile({ name: '참가자', photo: bad }), false);
  }
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: value }));
  await h.client.join("ABC123");
  h.push("room:update", value);
  assert.equal(h.client.getSnapshot().room.memberProfiles.host.photo, photo);
  assert.equal(h.client.getSnapshot().error, "");
  h.replies.set("room:recover", () => ({ success: true, room: value }));
  h.socket.disconnect(); h.socket.connect(); await tick();
  assert.equal(h.client.getSnapshot().room.memberProfiles.host.photo, photo);
  h.client.stop(); await tick();
});

test('Snowflake room IDs survive validation, navigation and socket entry without precision loss', async () => {
  const id = '253000000000000001';
  assert.equal(types.normalizeRoomCode(` ${id} `), id);
  assert.equal(types.isGameRoom(room({ id, roomCode: id })), true);
  const h = harness(); await tick();
  h.replies.set('room:join', () => ({ success: true, room: room({ id, roomCode: id }) }));
  await h.client.join(id);
  assert.equal(h.calls.find(call => call.name === 'room:join').payload.roomCode, id);
  assert.equal(h.client.getSnapshot().room.roomCode, id);
  h.client.stop(); await tick();
});

test('guest clients list rooms without recovery and cannot send any room or game mutation', async () => {
  const h = harness(clientModule, false); await tick();
  assert.equal(h.client.getSnapshot().guest, true);
  assert.equal(h.client.getSnapshot().viewerId, '');
  assert.equal(h.calls.some(call => call.name === 'room:recover'), false);
  await assert.rejects(h.client.join('ABC123'), /로그인/);
  await assert.rejects(h.client.create({ name: '방', maxPlayers: 2 }), /로그인/);
  await assert.rejects(h.client.boardMove('game', 0, { to: 1 }), /로그인/);
  assert.equal(h.calls.some(call => call.name !== 'room:list'), false);
  h.client.setAuthenticated(true); await tick();
  assert.equal(h.client.getSnapshot().guest, false);
  assert.equal(h.client.getSnapshot().viewerId, 'host');
  h.client.setAuthenticated(false); await tick();
  assert.equal(h.client.getSnapshot().room, null);
  assert.equal(h.client.getSnapshot().viewerId, '');
  h.client.stop(); await tick();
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

test("leaving during a pending game command waits for its acknowledgment and deduplicates exit requests", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room({ status: "playing" }) }));
  await h.client.join("ABC123");
  let resolveMove;
  h.replies.set("gomoku:move", () => new Promise(resolve => { resolveMove = resolve; }));
  h.replies.set("room:leave", () => ({ success: true }));
  const move = h.client.gomokuMove("game", 0, 0, 0);
  const leave = h.client.leave();
  assert.equal(h.client.leave(), leave);
  assert.equal(h.calls.some(call => call.name === "room:leave"), false);
  resolveMove({ success: true });
  await move; await leave;
  assert.equal(h.calls.filter(call => call.name === "room:leave").length, 1);
  assert.equal(h.client.getSnapshot().room, null);
  assert.equal(h.client.getSnapshot().pending, false);
  h.client.stop(); await tick();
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

test("only the latest refresh owns the lobby list, loading and error", async () => {
  const h = harness(); await tick();
  const pending = [];
  h.replies.set("room:list", () => new Promise((resolve, reject) => pending.push({ resolve, reject })));
  const first = h.client.refresh(), second = h.client.refresh(), latest = h.client.refresh();
  pending[1].reject(new Error("obsolete"));
  await second;
  assert.equal(h.client.getSnapshot().loading, true);
  assert.equal(h.client.getSnapshot().error, "");
  pending[2].resolve([room()]);
  await latest;
  pending[0].resolve([]);
  await first;
  assert.equal(h.client.getSnapshot().rooms.length, 1);
  assert.equal(h.client.getSnapshot().loading, false);
  h.client.stop();
});

test("a disconnected command cannot release a new connection's pending action", async () => {
  const h = harness(); await tick();
  const pending = [];
  h.replies.set("room:join", () => new Promise(resolve => pending.push(resolve)));
  const old = assert.rejects(h.client.join("ABC123"));
  h.socket.disconnect();
  h.socket.connect(); await tick();
  const current = h.client.join("ABC123");
  pending[0]({ success: true, room: room() });
  await old;
  assert.equal(h.client.getSnapshot().pending, true);
  assert.equal(h.client.getSnapshot().error, "");
  pending[1]({ success: true, room: room() });
  await current;
  assert.equal(h.client.getSnapshot().pending, false);
  h.client.stop();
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
  assert.equal(h.calls.filter(call => call.name === "room:leave").length, 0);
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
    await assert.rejects(h.client.join(code), /방 ID/);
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

test("slow recovery preserves the board and old identity until the new membership arrives atomically", async () => {
  const h = harness(); await tick();
  const current = room({ status: "playing" });
  h.replies.set("room:join", () => ({ success: true, room: current }));
  await h.client.join("ABC123");
  let resolveRecovery;
  h.replies.set("room:recover", () => new Promise(resolve => { resolveRecovery = resolve; }));
  const seen = [];
  const unsubscribe = h.client.subscribe(() => seen.push(h.client.getSnapshot()));
  h.socket.disconnect(); h.socket.id = "new-host"; h.socket.connect();
  assert.equal(h.client.getSnapshot().room, current);
  assert.equal(h.client.getSnapshot().viewerId, "host");
  assert.equal(h.client.getSnapshot().status, "reconnecting");
  const recovered = room({ hostId: "new-host", players: ["new-host"], status: "playing" });
  resolveRecovery({ success: true, room: recovered }); await tick();
  assert.equal(h.client.getSnapshot().room, recovered);
  assert.equal(h.client.getSnapshot().viewerId, "new-host");
  assert.equal(h.client.getSnapshot().status, "connected");
  assert.equal(seen.some(state => state.room === null), false);
  assert.equal(seen.some(state => state.room === current && state.viewerId === "new-host"), false);
  unsubscribe(); h.client.stop(); await tick();
});

test("failed recovery and re-entry clear stale membership and retain the server's rejection", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  h.replies.set("room:recover", () => ({ success: true, room: null }));
  h.replies.set("room:join", () => ({ success: false, message: "방 비밀번호를 확인해 주세요." }));
  h.socket.disconnect(); h.socket.connect(); await tick();
  assert.equal(h.client.getSnapshot().room, null);
  assert.equal(h.client.getSnapshot().status, "connected");
  assert.match(h.client.getSnapshot().error, /비밀번호/);
  h.client.stop(); await tick();
});

test("spectator membership accepts updates and kick clears automatic reconnect intent", async () => {
  const h = harness(); await tick();
  const watching = room({ players: ["guest", "other"], spectatorIds: ["host"], gameType: "poker" });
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

const holdem = (change = {}) => ({
  id: "hand-1", round: 1, phase: "betting", players: ["host", "guest"],
  gold: { host: 990, guest: 990 }, hands: { host: [0, 12], guest: [null, null] }, community: [],
  folded: [], contributed: { host: 10, guest: 10 }, bets: { host: 0, guest: 0 },
  turnId: "host", street: 0, currentBet: 0, raises: 0, endsAt: 99_999, result: "", winners: [], ...change,
});

test("holdem validates two-card hands and shared boards, rejecting old games and private deck data", () => {
  assert.equal(types.isPokerView(holdem()), true);
  assert.equal(types.isPokerView(holdem({ raises: 8, minRaise: 100, canRaise: false })), true);
  for (const [street, size] of [0, 3, 4, 5].entries()) {
    const board = Array.from({ length: size }, (_, i) => i + 20);
    assert.equal(types.isPokerView(holdem({ street, community: board })), true);
  }
  for (const change of [
    { hands: { host: [0, 1, 2], guest: [null, null] } },
    { community: [1, 2, 3] }, { community: [0, 1, 2], street: 1 },
    { hands: { host: [52, 12] } }, { street: 4 }, { deck: [1, 2] }, { pending: ["host"] },
    { gold: { host: -1, guest: 990 } }, { turnId: "outsider" }, { raises: -1 }, { minRaise: 0 }, { canRaise: "yes" }, { pots: [{ amount: -1 }] },
  ]) assert.equal(types.isPokerView(holdem(change)), false, JSON.stringify(change));
  for (const gameType of ["drawing", "unknown"]) assert.equal(types.isGameRoom(room({ gameType })), false);
  assert.equal(types.isGameRoom(room({ gameType: "poker", poker: holdem() })), true);
  assert.equal(types.isGameRoom(room({ poker: holdem({ street: 4 }) })), false);
});

test("holdem actions use the hand identity and wait for authoritative room broadcasts", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  const playing = room({ status: "playing", players: ["host", "guest"], gameType: "poker", poker: holdem() });
  h.push("room:update", playing);
  h.replies.set("poker:action", () => ({ success: true }));
  await h.client.pokerAction("hand-1", "raise");
  assert.deepEqual({ ...h.calls.at(-1).payload }, { id: "hand-1", action: "raise" });
  await h.client.pokerAction("hand-1", "raise", 247);
  assert.deepEqual({ ...h.calls.at(-1).payload }, { id: "hand-1", action: "raise", amount: 247 });
  assert.equal(h.client.getSnapshot().room.poker.gold.host, 990);
  const updated = { ...playing, poker: holdem({ street: 1, community: [20, 21, 22] }) };
  h.push("room:update", updated);
  assert.deepEqual(h.client.getSnapshot().room.poker.community, [20, 21, 22]);
  h.replies.set("poker:action", () => ({ success: false, message: "현재 내 차례가 아니에요." }));
  await assert.rejects(h.client.pokerAction("old-hand", "call"), /차례/);
  assert.equal(h.client.getSnapshot().pending, false);
  for (const name of ["draw", "move", "guess", "configureDrawing"]) assert.equal(name in h.client, false);
  h.client.stop(); await tick();
});


const gomoku = (change = {}) => ({ id: "match-1", phase: "playing", players: ["host", "guest"], board: Array(225).fill(0), moves: [], turnId: "host", winnerId: null, winningCells: [], result: "", ...change });
test("gomoku validates the board, move sequence, turn and two-player capacity", () => {
  assert.equal(types.isGameRoom(room({ gameType: "gomoku", gomoku: gomoku() })), true);
  for (const change of [{ board: [] }, { turnId: "guest" }, { players: ["host", "host"] }, { moves: [{ x: 15, y: 0, stone: 1 }] }, { moves: [{ x: 0, y: 0, stone: 1 }] }, { winningCells: [225] }]) assert.equal(types.isGomokuView(gomoku(change)), false);
  assert.equal(types.isGameRoom(room({ gameType: "gomoku", players: ["host", "guest", "extra"] })), false);
  const board = Array(225).fill(0); board[112] = 1;
  assert.equal(types.isGomokuView(gomoku({ board, moves: [{ x: 7, y: 7, stone: 1 }], turnId: "guest" })), true);
});
test("gomoku selection and moves use authoritative broadcasts and the move sequence", async () => {
  const h = harness(); await tick();
  h.replies.set("room:create", input => ({ success: true, room: room({ gameType: input.gameType }) }));
  await h.client.create({ name: "오목", maxPlayers: 4, gameType: "gomoku" });
  assert.equal(h.calls.at(-1).payload.gameType, "gomoku");
  h.replies.set("room:game", () => ({ success: true }));
  await h.client.selectGame("gomoku");
  assert.equal(h.calls.at(-1).payload.gameType, "gomoku");
  const playing = room({ gameType: "gomoku", status: "playing", players: ["host", "guest"], gomoku: gomoku() });
  h.push("room:update", playing);
  h.replies.set("gomoku:move", () => ({ success: true }));
  await h.client.gomokuMove("match-1", 7, 7, 0);
  assert.deepEqual({ ...h.calls.at(-1).payload }, { id: "match-1", x: 7, y: 7, moveNumber: 0 });
  assert.equal(h.client.getSnapshot().room.gomoku.moves.length, 0);
  const board = Array(225).fill(0); board[112] = 1;
  h.push("room:update", { ...playing, gomoku: gomoku({ board, moves: [{ x: 7, y: 7, stone: 1 }], turnId: "guest" }) });
  assert.equal(h.client.getSnapshot().room.gomoku.moves.length, 1);
  h.client.stop(); await tick();
});

test("private room settings and passwords travel only in command bodies", async () => {
  const h=harness();await tick();
  h.replies.set("room:create", input=>({success:true,room:room({gameType:"gomoku",hasPassword:!!input.password,boardSize:input.boardSize})}));
  await h.client.create({name:"locked",maxPlayers:4,gameType:"gomoku",password:"secret",boardSize:19});
  assert.equal(h.calls.at(-1).payload.password,"secret");assert.equal(h.calls.at(-1).payload.boardSize,19);
  h.replies.set("room:settings",()=>({success:true}));
  await h.client.configureRoom({name:"renamed",maxPlayers:4,password:"",boardSize:13});
  assert.equal(h.calls.at(-1).payload.settings.password,"");
  h.replies.set("room:leave",()=>({success:true}));await h.client.leave();
  h.replies.set("room:join",()=>({success:true,room:room({hasPassword:true})}));
  await h.client.join("ABC123","secret");assert.equal(h.calls.at(-1).payload.password,"secret");
  h.client.stop();await tick();
});
test("recovery restores a match before automatic entry and never exposes a private password", async () => {
  const h=harness();await tick();h.socket.disconnect();h.socket.id="new";
  const restored=room({hostId:"new",players:["new","guest"],status:"playing",gameType:"gomoku",hasPassword:true,gomoku:gomoku({players:["new","guest"],turnId:"new"})});
  h.replies.set("room:recover",()=>({success:true,room:restored}));
  h.socket.connect();await tick();assert.equal(h.client.getSnapshot().room,restored);
  assert.equal(h.client.getSnapshot().viewerId,"new");assert.equal(h.calls.filter(call=>call.name==="room:join").length,0);
  h.client.pageLeave();assert.equal(h.socket.connected,false);assert.equal(h.calls.filter(call=>call.name==="room:leave").length,0);
  h.client.stop();await tick();
});
test("gomoku snapshots validate configurable dimensions and disconnected participants", () => {
  for(const size of [13,15,19]){
    assert.equal(types.isGomokuView(gomoku({size,board:Array(size*size).fill(0)})),true);
    assert.equal(types.isGomokuView(gomoku({size,board:Array(size*size-1).fill(0)})),false);
  }
  assert.equal(types.isGameRoom(room({boardSize:13,disconnected:{host:123456}})),true);
  assert.equal(types.isGameRoom(room({boardSize:14})),false);
  assert.equal(types.isGameRoom(room({disconnected:{outsider:123456}})),false);
  assert.throws(()=>types.validateRoomInput({name:"room",maxPlayers:4,password:"x".repeat(33)}));
});

test("personal return commands retain the room until the server confirms each member's choice", async () => {
  const h=harness();await tick();
  h.replies.set("room:join",()=>({success:true,room:room()}));await h.client.join("ABC123");
  const finished=room({status:"playing",players:["host","guest"],spectatorIds:["watcher"],gameType:"gomoku",gomoku:gomoku({phase:"finished",turnId:"",winnerId:"host",endsAt:0,turnSeconds:60})});
  h.push("room:update",finished);h.replies.set("game:return",()=>({success:true}));
  await h.client.returnToRoom();assert.equal(h.calls.at(-1).name,"game:return");assert.equal(h.client.getSnapshot().room,finished);
  h.push("room:update",{...finished,returnedIds:["host"]});assert.equal(h.client.getSnapshot().room.returnedIds[0],"host");
  assert.equal(h.client.getSnapshot().room.gomoku.phase,"finished");
  h.client.stop();await tick();
});
test("gomoku clocks and waiting-room settings validate limits and returned member identities",()=>{
  for(const value of [14,181,300,1.5,"60"])assert.equal(types.isGomokuView(gomoku({turnSeconds:value})),false);
  assert.equal(types.isGomokuView(gomoku({turnSeconds:60,endsAt:123456})),true);
  assert.equal(types.isGomokuView(gomoku({endsAt:-1})),false);
  assert.equal(types.isGomokuView(gomoku({turnSeconds:0,endsAt:0})),true);
  assert.equal(types.isGameRoom(room({returnedIds:["host"],gomokuTurnSeconds:30})),true);
  assert.equal(types.isGameRoom(room({returnedIds:["outsider"]})),false);
  assert.equal(types.isGameRoom(room({returnedIds:["host","host"]})),false);
  assert.equal(types.isGameRoom(room({gomokuTurnSeconds:0})),true);
});

test("waiting-room reloads preserve membership and resume from the browser back-forward cache", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  h.replies.set("room:recover", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  h.socket.active = false;
  h.client.pageLeave();
  assert.equal(h.socket.connected, false);
  assert.equal(h.calls.filter(call => call.name === "room:leave").length, 0);
  h.client.pageResume({ persisted: true });
  await tick();
  assert.equal(h.socket.connected, true);
  assert.equal(h.client.getSnapshot().room.roomCode, "ABC123");
  assert.equal(h.calls.filter(call => call.name === "room:join").length, 1);
  h.client.stop(); await tick();
});

test("gomoku seat changes send a numbered destination and wait for authoritative order", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room({ players: ["host", "guest"], gameType: "gomoku" }) }));
  await h.client.join("ABC123");
  h.replies.set("room:seat", () => ({ success: true }));
  await h.client.changeSeat(2, "host");
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls.find(call => call.name === "room:seat").payload)), { seat: 2, playerId: "host" });
  assert.deepEqual(h.client.getSnapshot().room.players, ["host", "guest"]);
  h.push("room:update", room({ hostId: "host", players: ["guest", "host"], gameType: "gomoku" }));
  assert.deepEqual(h.client.getSnapshot().room.players, ["guest", "host"]);
  h.client.stop(); await tick();
});

test("gomoku seat snapshots accept vacancies and reject inconsistent ownership", () => {
  assert.equal(types.isGameRoom(room({ gameType: "gomoku", gomokuSeats: [null, "host"] })), true);
  for (const seats of [["host", "host"], [null, null], ["stranger", null], ["host"], [null, "host", null]])
    assert.equal(types.isGameRoom(room({ gameType: "gomoku", gomokuSeats: seats })), false);
});

test("gomoku takebacks and resignations use the current game identity and validated settings", async () => {
  const h = harness(); await tick();
  h.replies.set("gomoku:undo", () => ({ success: true })); h.replies.set("gomoku:resign", () => ({ success: true }));
  await h.client.gomokuUndo("game", 2, "request"); await h.client.gomokuResign("game");
  assert.deepEqual(JSON.parse(JSON.stringify(h.calls.find(call => call.name === "gomoku:undo").payload)), { id: "game", moveNumber: 2, action: "request" });
  assert.equal(h.calls.find(call => call.name === "gomoku:resign").payload.id, "game");
  assert.equal(types.validateRoomInput({ name: "room", maxPlayers: 4, gomokuAllowUndo: true }).gomokuAllowUndo, true);
  assert.throws(() => types.validateRoomInput({ name: "room", maxPlayers: 4, gomokuAllowUndo: "yes" }));
  const state = gomoku(); assert.equal(types.isGomokuView({ ...state, allowUndo: false, undoRequest: { playerId: state.players[0], moveNumber: 0 } }), false);
  h.client.stop(); await tick();
});

test("profile commands identify only the current member and snapshots publish authoritative names", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  const profile = { name: "대국자", photo: "" };
  h.replies.set("room:profile", () => ({ success: true }));
  await h.client.updateProfile(profile);
  const call = h.calls.find(call => call.name === "room:profile");
  assert.equal(call.payload.profile, profile);
  assert.equal("playerId" in call.payload, false);
  h.push("room:update", room({ memberProfiles: { host: profile } }));
  assert.equal(h.client.getSnapshot().room.memberProfiles.host.name, "대국자");
  h.client.stop(); await tick();
});

test("gomoku players send chat during a match and receive the room broadcast", async () => {
  const h = harness(); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room({ status: "playing", gameType: "gomoku", players: ["host", "guest"], gomoku: gomoku() }) }));
  await h.client.join("ABC123");
  h.replies.set("room:chat", payload => {
    h.push("room:chat", { roomCode: "ABC123", message: { id: "live-chat", playerId: "host", text: payload.text, sentAt: Date.now() } });
    return { success: true };
  });
  await h.client.sendChat("좋은 대국이에요");
  assert.equal(h.calls.at(-1).name, "room:chat");
  assert.equal(h.client.getSnapshot().room.chat[0].text, "좋은 대국이에요");
  assert.equal(h.client.getSnapshot().room.gomoku.turnId, "host");
  h.client.stop(); await tick();
});

async function chatHarness() {
  let clock = 1000;
  const timers = [];
  const source = load("../features/perabel/shared/room-socket.ts", {
    process: { env: {} },
    Date: class extends Date { static now() { return clock; } },
    setTimeout(callback, delay) { const timer = { callback, delay }; timers.push(timer); return timer; },
    clearTimeout() {},
  }, { "@/features/perabel/shared/types": types, "socket.io-client": {} });
  const h = harness(source); await tick();
  h.replies.set("room:join", () => ({ success: true, room: room() }));
  await h.client.join("ABC123");
  return { ...h, timers, advance() { const timer = timers.shift(); assert.ok(timer); clock += timer.delay; timer.callback(); } };
}

test("rapid chat sends wait in order without setting global pending or error state", async () => {
  const h = await chatHarness();
  h.replies.set("room:chat", () => ({ success: true }));
  const first = h.client.sendChat("first"), second = h.client.sendChat("second");
  await first; await tick();
  assert.deepEqual(h.calls.filter(call => call.name === "room:chat").map(call => call.payload.text), ["first"]);
  assert.equal(h.timers[0].delay, 750);
  assert.equal(h.client.getSnapshot().pending, false);
  assert.equal(h.client.getSnapshot().error, "");
  h.advance(); await second;
  assert.deepEqual(h.calls.filter(call => call.name === "room:chat").map(call => call.payload.text), ["first", "second"]);
});

test("explicit chat rate rejections keep waiting without publishing their warning", async () => {
  const h = await chatHarness();
  let attempts = 0;
  h.replies.set("room:chat", () => ++attempts < 3 ? { success: false, message: "잠시 후 다시 보내 주세요." } : { success: true });
  const sent = h.client.sendChat("hello"); await tick();
  assert.equal(attempts, 1);
  assert.equal(h.client.getSnapshot().error, "");
  h.advance(); await tick();
  assert.equal(attempts, 2);
  assert.equal(h.client.getSnapshot().error, "");
  h.advance(); await sent;
  assert.equal(attempts, 3);
});

test("ambiguous chat failures are not retried and queued sends cannot enter another room", async () => {
  const h = await chatHarness();
  h.replies.set("room:chat", () => { throw new Error("operation has timed out"); });
  await assert.rejects(h.client.sendChat("uncertain"));
  assert.equal(h.calls.filter(call => call.name === "room:chat").length, 1);
  assert.equal(h.timers.length, 0);
  h.replies.set("room:chat", () => ({ success: true }));
  await h.client.sendChat("accepted");
  const queued = h.client.sendChat("queued");
  const rejected = assert.rejects(queued, /연결이 변경/);
  await tick();
  h.replies.set("room:leave", () => ({ success: true }));
  await h.client.leave();
  h.replies.set("room:join", () => ({ success: true, room: room({ roomCode: "OTHER1" }) }));
  await h.client.join("OTHER1");
  h.advance(); await rejected;
  assert.equal(h.calls.filter(call => call.name === "room:chat").length, 2);
});

test("multiple identical optimistic messages reconcile once across broadcasts and acknowledgments", async () => {
  const h = await chatHarness();
  let reply;
  h.replies.set("room:chat", payload => new Promise(resolve => { reply = { payload, resolve }; }));
  const first = h.client.sendChat("same"), second = h.client.sendChat("same");
  const [one, two] = h.client.getSnapshot().chatOutbox;
  assert.equal(h.client.getSnapshot().chatOutbox.length, 2);
  assert.notEqual(one.clientMessageId, two.clientMessageId);
  assert.equal(one.delivery, "sending");
  await tick();
  const received = { id: "server-one", clientMessageId: reply.payload.clientMessageId, playerId: "host", text: "same", sentAt: 2000 };
  h.push("room:chat", { roomCode: "ABC123", message: received });
  assert.equal(h.client.getSnapshot().chatOutbox.length, 1);
  reply.resolve({ success: true, roomCode: "ABC123", message: received }); await first; await tick();
  const secondReceived = { id: "server-two", clientMessageId: two.clientMessageId, playerId: "host", text: "same", sentAt: 3000 };
  h.replies.set("room:chat", () => ({ success: true, roomCode: "ABC123", message: secondReceived }));
  h.advance(); await second;
  assert.equal(h.client.getSnapshot().chatOutbox.length, 0);
  assert.equal(h.client.getSnapshot().room.chat.length, 2);
  h.push("room:chat", { roomCode: "ABC123", message: received });
  h.push("room:chat", { roomCode: "ABC123", message: secondReceived });
  assert.equal(h.client.getSnapshot().room.chat.length, 2);
});

test("a failed queued message keeps its text without blocking a later successful message", async () => {
  const h = await chatHarness(); let attempts = 0;
  h.replies.set("room:chat", () => ++attempts === 1 ? { success: false, message: "전송 거절" } : { success: true });
  const failed = h.client.sendChat("first"), next = h.client.sendChat("second");
  await assert.rejects(failed, /전송 거절/); await next;
  const outbox = h.client.getSnapshot().chatOutbox;
  assert.equal(outbox.length, 1);
  assert.equal(outbox[0].text, "first"); assert.equal(outbox[0].delivery, "failed");
  assert.equal(h.client.getSnapshot().room.chat[0].text, "second");
  assert.equal(h.client.getSnapshot().error, "");
});

test("a server broadcast confirms delivery even when its acknowledgment is lost", async () => {
  const h = await chatHarness();
  h.replies.set("room:chat", payload => {
    h.push("room:chat", { roomCode: "ABC123", message: { id: "confirmed", clientMessageId: payload.clientMessageId, playerId: "host", text: payload.text, sentAt: 2000 } });
    throw new Error("operation has timed out");
  });
  await h.client.sendChat("arrived");
  assert.equal(h.client.getSnapshot().chatOutbox.length, 0);
  assert.equal(h.client.getSnapshot().room.chat[0].id, "confirmed");
});

test("the client enforces five pending sends before rendering and frees a slot after confirmation", async () => {
  const h = await chatHarness(); let confirm;
  h.replies.set("room:chat", () => new Promise(resolve => { confirm = resolve; }));
  const accepted = Array.from({ length: 5 }, (_, index) => h.client.sendChat(`message-${index}`));
  await assert.rejects(h.client.sendChat("blocked"), /잠시 기다려/);
  assert.equal(h.client.getSnapshot().chatOutbox.length, 5);
  assert.equal(h.client.getSnapshot().error, "");
  await tick(); confirm({ success: true }); await accepted[0]; await tick();
  assert.equal(h.client.getSnapshot().chatOutbox.length, 4);
  h.replies.set("room:chat", () => ({ success: true }));
  const next = h.client.sendChat("sixth");
  assert.equal(h.client.getSnapshot().chatOutbox.length, 5);
  for (let index = 0; index < 5; index++) { h.advance(); await tick(); }
  await Promise.all([...accepted, next]);
  assert.equal(h.client.getSnapshot().chatOutbox.length, 0);
  assert.equal(h.client.getSnapshot().room.chat.length, 6);
});
