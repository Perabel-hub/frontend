import { LanguageProvider } from "@/features/i18n/language-provider";
import { SiteFooter } from "@/features/legal/site-footer";
import { PolicyPage } from "@/features/legal/policy-page";
import { memo, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { GameConnection, GameContext, useGameClient, useGameSelector } from "@/features/perabel/shared/room-provider";
import { GomokuGame } from "@/features/perabel/games/gomoku/gomoku-game";
import { ChessGame } from "@/features/perabel/games/chess/chess-game";
import { JanggiGame } from "@/features/perabel/games/janggi/janggi-game";
import { GoGame } from "@/features/perabel/games/go/go-game";
import { OthelloGame } from "@/features/perabel/games/othello/othello-game";
import { NicknameSetup } from '@/features/auth/nickname-setup';
import { AdminDashboard } from '@/features/admin/admin-dashboard';
import { setTestSession } from '@/tests/browser/environment';
import { RoomLounge } from "@/features/perabel/room/room-lounge";
import { GoogleLoginButton } from "@/features/auth/google-login-button";
import { useState } from "react";
import { CreateRoomForm } from "@/features/perabel/lobby/create-room-form";
import { LobbyShell } from "@/features/perabel/lobby/lobby-shell";
import { PerabelLobby } from "@/features/perabel/lobby/perabel-lobby";
import { RoomOptions } from "@/features/perabel/room/room-options";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/room/room-lounge.css";
import "@/styles/shared.css";
import "@/features/perabel/styles/wood-theme.css";
import "@/components/layout/main-layout.css";
import "@/features/perabel/styles/perabel.css";
import "@/features/perabel/room/room-arena.css";
import "@/features/perabel/styles/game-theme.css";
import "@/features/perabel/styles/table-theme.css";
import type { GameClient, GameSnapshot } from "@/features/perabel/shared/room-socket";
import type { BoardView, GameRoom, GameType, GomokuView } from "@/features/perabel/shared/types";

const now = Date.now();
const game: GomokuView = {
  id: "fixture", size: 15, allowUndo: true, phase: "playing", players: ["a", "b"],
  board: Array(225).fill(0), moves: [], turnId: "a", winnerId: null, winningCells: [], result: "",
  turnSeconds: 180, endsAt: now + 180000, startedAt: now - 90000, pausedAt: null, pausedDurationMs: 0,
};
const room: GameRoom = {
  id: "fixture", roomCode: "TEST01", name: "달빛 아래 오목 한 판", hostId: "a", maxPlayer: 2,
  status: "playing", gameType: "gomoku", players: ["a", "b"], spectatorIds: [], disconnected: {},
  memberProfiles: { a: { name: "나", photo: "" }, b: { name: "상대", photo: "" } }, gomoku: game,
  chat: Array.from({ length: 30 }, (_, i) => ({ id: `history-${i}`, playerId: "b", text: `이전 대화 ${i + 1}`, sentAt: now - (30 - i) * 1000 })),
};
let snapshot: GameSnapshot = { maintenanceMode: 'normal', maintenanceRedirect: false, goneRoom: null, room, rooms: [], viewerId: "a", status: "connected", loading: false, pending: false, replaced: false, error: "", chatOutbox: [] };
const listeners = new Set<() => void>();
let nextId = 0;
let moves = 0;
let selectorCommits = 0;
let leaves = 0;
let createdRoom: unknown = null;
let mode = 'game';
let adminKey = 0;
let allowed = true;
let fixtureMaintenance: GameSnapshot['maintenanceMode'] = 'normal';
let nicknameSaves = 0;
const originalFetch = window.fetch.bind(window);
window.fetch = async (input, options) => {
  if (String(input) === '/api/auth/profile') { nicknameSaves++; return Response.json({ userId: 'a', nickname: JSON.parse(String(options?.body)).nickname }); }
  if (String(input) === '/api/admin/maintenance') { fixtureMaintenance = JSON.parse(String(options?.body)).locked ? 'draining' : 'normal'; return Response.json({ mode: fixtureMaintenance, updatedAt: Date.now() }); }
  if (String(input) === '/api/admin/overview') return allowed ? Response.json({
    generatedAt: Date.now(), maintenance: { mode: fixtureMaintenance, updatedAt: Date.now() }, metrics: { connections: 12, authenticatedUsers: 8, guestConnections: 4, registeredUsers: 120, rooms: 2, playingRooms: 1, players: 4, spectators: 2, disconnected: 0 },
    games: ['gomoku','go','chess','janggi','othello'].map(gameType => ({ gameType, rooms: gameType === 'gomoku' || gameType === 'chess' ? 1 : 0, players: gameType === 'gomoku' || gameType === 'chess' ? 2 : 0 })),
    rooms: [{ roomCode: 'TEST01', name: '달빛 오목', gameType: 'gomoku', status: 'playing', phase: 'playing', players: 2, spectators: 2, capacity: 16, locked: false, disconnected: 0 }, { roomCode: 'CHESS1', name: '체스 한 판', gameType: 'chess', status: 'watting', phase: null, players: 2, spectators: 0, capacity: 16, locked: true, disconnected: 0 }],
    users: [{ userId: 'a', nickname: '관리자', roomCode: null, connectedAt: Date.now() - 600000 }], system: { uptimeSeconds: 12500, natsConnected: true, memoryMb: 93, heapUsedMb: 36 },
  }) : Response.json({ message: '관리자 권한이 필요합니다.' }, { status: 403 });
  return originalFetch(input, options);
};
function update(change: Partial<GameSnapshot>) {
  if (change.room?.gomoku) change = { ...change, room: { ...change.room, gomoku: { ...change.room.gomoku, serverNow: Date.now() } } };
  snapshot = { ...snapshot, ...change };
  listeners.forEach(listener => listener());
}
const client = {
  recoverLobbyRoom() {},
  getSnapshot: () => snapshot,
  getServerSnapshot: () => snapshot,
  subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); },
  async create(options: unknown) { createdRoom = options; return null; },
  async changeSeat(seat: number, id: string) {
    const current = snapshot.room!;
    const seats = [...(current.gomokuSeats ?? current.players)];
    const from = seats.indexOf(id);
    [seats[from], seats[seat - 1]] = [seats[seat - 1], seats[from]];
    update({ room: { ...current, players: seats.filter((x): x is string => !!x), gomokuSeats: seats as [string | null, string | null] } });
  },
  async changeRole(role: string, id: string, seat?: number) {
    const current = snapshot.room!;
    const players = current.players.filter(player => player !== id);
    const spectatorIds = current.spectatorIds!.filter(player => player !== id);
    if (role === "player") players.splice((seat ?? 2) - 1, 0, id);
    else spectatorIds.push(id);
    const seats = (current.gomokuSeats ?? current.players).map(x => x === id ? null : x) as [string | null, string | null];
    if (role === "player") seats[seat ? seat - 1 : seats.indexOf(null)] = id;
    update({ room: { ...current, players, spectatorIds, gomokuSeats: seats } });
  },
  async transferHost(id: string) { update({ room: { ...snapshot.room!, hostId: id } }); },
  async selectGame(gameType: GameType) { update({ room: { ...snapshot.room!, gameType } }); },
  async configureRoom(settings: Parameters<GameClient["configureRoom"]>[0]) {
    const { maxPlayers, password, ...rest } = settings;
    const current = snapshot.room!;
    update({ room: { ...current, ...rest, maxPlayer: maxPlayers, hasPassword: password === undefined ? current.hasPassword : !!password } });
  },
  sendChat(text: string) {
    const id = `outgoing-${++nextId}`;
    update({ chatOutbox: [...snapshot.chatOutbox, { id, clientMessageId: id, roomCode: room.roomCode, playerId: "a", text, sentAt: Date.now(), delivery: "sending" }] });
    return Promise.resolve();
  },
  gomokuMove() { moves++; return Promise.resolve(); },
  boardMove() { moves++; return Promise.resolve(); },
  boardResign() { return Promise.resolve(); },
  gomokuUndo() { return Promise.resolve(); },
  gomokuDraw(_id: string, moveNumber: number, action: string) {
    const current = snapshot.room!, g = current.gomoku!;
    update({ room: { ...current, gomoku: { ...g, drawRequest: action === "request" ? { id: "draw-offer", playerId: snapshot.viewerId, moveNumber } : null,
      ...(action === "accept" ? { phase: "finished", winnerId: null, turnId: "", endsAt: 0, result: "무승부 · 상호 합의" } as const : {}) } } });
    return Promise.resolve();
  },
  gomokuResign() { return Promise.resolve(); },
  stopGame() { return Promise.resolve(); },
  returnToRoom() { return Promise.resolve(); },
  reconnect() {},
  leave() {
    leaves++;
    update({ room: null, rooms: [
      { ...room, roomCode: "OMOK01", name: "Ivory Gomoku", chat: [] },
      { ...room, roomCode: "CARD01", name: "Ivory Chess", gameType: "chess", gomoku: undefined, chat: [] },
    ] });
    return Promise.resolve();
  },
} as unknown as GameClient;
const SelectorProbe = memo(function SelectorProbe() {
  const status = useGameSelector(state => state.status);
  useEffect(() => { selectorCommits++; });
  return <span hidden>{status}</span>;
});
function LoginProbe() {
  const [pending,setPending] = useState(false);
  return <GoogleLoginButton next="/rooms/TEST01" pending={pending} onStart={() => setPending(true)} />;
}
const boardGames = { chess: ChessGame, janggi: JanggiGame, go: GoGame, othello: OthelloGame };
function Fixture() {
  const { room } = useGameClient();
  const BoardGame = room?.boardGame && boardGames[room.boardGame.type];
  if (mode === 'privacy' || mode === 'terms') return <><PolicyPage kind={mode} /><SiteFooter /></>;
  if (mode === 'locale') return <div data-lobby><LobbyShell><PerabelLobby /></LobbyShell></div>;
  if (mode === 'google') return <LoginProbe />;
  if (room && (room.status === "watting" || room.returnedIds?.includes("a"))) return <main className="pb-page pb-room-page arena-room">
    <RoomLounge room={room} leave={async () => { await client.leave(); }} onCopy={async () => {}} copyStatus="" />
  </main>;
  if (mode === 'admin') return <AdminDashboard key={adminKey} />;
  if (!room) return <div data-lobby><LobbyShell><PerabelLobby /></LobbyShell></div>;
  return <><SelectorProbe /><main className={`pb-page pb-room-page pb-game-page gm-room-page`}>
    <PerabelHeader tucked roomCode={room.roomCode} />
    {BoardGame && room.boardGame ? <BoardGame key={room.boardGame.id} room={room} game={room.boardGame} /> : <GomokuGame key={room.gomoku!.id} room={room} game={room.gomoku!} />}
  </main></>;
}
let modalRoot: ReturnType<typeof createRoot> | null = null;
let modalElement: HTMLDivElement | null = null;
function openModal(children: ReactNode) {
  modalElement = document.createElement("div");
  document.querySelector("main")!.append(modalElement);
  modalRoot = createRoot(modalElement);
  modalRoot.render(<GameContext value={client}>{children}</GameContext>);
}
const fixture = {
  /** A match in which these places have been played in turn, Black first. */
  played(opponent: string, places: [number, number][], rows = false) {
    mode = "game";
    const board = Array(225).fill(0), moves = places.map(([x, y], i) => ({ x, y, stone: (i % 2 + 1) as 1 | 2 })), players = ["a", opponent];
    for (const { x, y, stone } of moves) board[y * 15 + x] = stone;
    update({ viewerId: "a", status: "connected", room: { ...room, players, gameOptions: { rows }, memberProfiles: { ...room.memberProfiles, [opponent]: { name: opponent.startsWith("bot:") ? "중급봇" : "상대", photo: "" } },
      gomoku: { ...game, id: "played", players, board, moves, turnId: players[places.length % 2], endsAt: Date.now() + 180000 } } });
  },
  drawMatch(incoming = false, viewerId = "a") {
    mode = "game";
    update({ viewerId, status: "connected", room: { ...room, gomoku: { ...game, id: `draw-${++nextId}`, endsAt: Date.now() + 180000, drawRequest: incoming ? { id: "opponent-offer", playerId: viewerId === "a" ? "b" : "a", moveNumber: 0 } : null } } });
  },
  localePage(page: "locale" | "privacy" | "terms") { mode = page; update({room:null}); },
  google() { mode = "google"; update({ room: null }); },
  lounge(viewerId = "a", spectatorIds = ["c", "d"], rows = false) {
    mode = "game";
    update({ viewerId, guest:false, room: { ...room, gameOptions: { rows }, spectatorIds, status:"watting", maxPlayer:16, gomoku:null, chat:room.chat?.slice(-3) }, status:"connected" });
  },
  returningLounge(returnedIds = ["a"], finished = false) {
    mode = "game";
    update({ viewerId:"a", guest:false, status:"connected", room: {
      ...room, status: finished ? "watting" : "playing", maxPlayer:16, spectatorIds:["c"], returnedIds:finished ? [] : returnedIds,
      gomoku: finished ? null : {...game, phase:"finished", endsAt:0},
    } });
  },
  roomsPreview() {
    mode = "game";
    const names = ["달빛 아래 오목 한 판","주말 체스 클럽","느긋하게 두는 바둑","초보 장기 연습방","리버스 한 판 어때요?"];
    const games = ["gomoku","chess","go","janggi","othello"] as const;
    update({ guest:false,room:null,rooms:games.map((gameType,i) => ({
      ...room,gameType,roomCode:"TEST0"+i,name:names[i],status:i===1||i===4?"playing":"watting",
      maxPlayer:16,players:i===1||i===4?["a","b"]:["a"],spectatorIds:i===1?["c","d"]:[],
      hasPassword:i===3,gomoku:null,chat:[]
    })) });
  },
  guestLobby(status: GameSnapshot['status'] = 'connected') { mode = 'game'; setTestSession({ authenticated: false, userId: null, nickname: null }); update({ guest: true, room: null, rooms: [{ ...room, status: 'watting', maxPlayer: 16, gomoku: null }], status }); },
  nicknameSetup() { setTestSession({ authenticated: true, userId: 'a', nickname: null }); openModal(<NicknameSetup />); },
  maintenanceLobby(value: GameSnapshot['maintenanceMode']) { mode = 'locale'; setTestSession({ authenticated: true, userId: 'a', nickname: '관리자' }); update({ maintenanceMode: value, guest: false, room: null, rooms: value === 'draining' ? [room] : [], status: 'connected' }); },
  maintenanceAdmin(value: GameSnapshot['maintenanceMode']) { fixtureMaintenance = value; mode = 'admin'; adminKey++; allowed = true; setTestSession({ authenticated: true, userId: 'a', nickname: '관리자', isAdmin: true }); update({ guest: false, room: null, status: 'connected' }); },
  showAdmin(authorized = true) { mode = 'admin'; adminKey++; allowed = authorized; setTestSession({ authenticated: true, userId: 'a', nickname: '관리자', isAdmin: authorized }); update({ guest: false, room: null, status: 'connected' }); },
  nicknameSaves: () => nicknameSaves,
  setTurn(id: string) { update({ room: { ...snapshot.room!, ...(snapshot.room!.gomoku ? { gomoku: { ...snapshot.room!.gomoku, turnId: id } } : {}), ...(snapshot.room!.boardGame ? { boardGame: { ...snapshot.room!.boardGame, turnId: id } } : {}) } }); },
  offline() { update({ status: 'reconnecting' }); },
  online() { update({ status: 'connected' }); },
  setBoard(type: BoardView['type']) {
    const width = type === 'janggi' ? 9 : type === 'go' ? 19 : 8;
    const height = type === 'janggi' ? 10 : width;
    const board = Array(width * height).fill('');
    if (type === 'chess') {
      [...'rnbqkbnr'].forEach((p, i) => { board[i] = p; board[56 + i] = p.toUpperCase(); board[8 + i] = 'p'; board[48 + i] = 'P'; });
    } else if (type === 'janggi') {
      [...'rnea1aenr'].forEach((p, i) => { if (p !== '1') { board[i] = p; board[81 + i] = p.toUpperCase(); } });
      board[13] = 'k'; board[76] = 'K';
      for (const i of [19,25]) { board[i] = 'c'; board[89 - i] = 'C'; }
      for (const i of [27,29,31,33,35]) { board[i] = 'p'; board[89 - i] = 'P'; }
    } else if (type === 'othello') { board[27] = 'w'; board[28] = 'b'; board[35] = 'b'; board[36] = 'w'; }
    else { for (const [i, p] of [[180,'b'],[181,'w'],[162,'b'],[200,'w'],[163,'b']] as const) board[i] = p; }
    const g: BoardView = { id: `fixture-${type}-${++nextId}`, type, phase: 'playing', players: ['a','b'], width, height, board, moves: type === 'go' ? [180,181,162,200,163].map(to => ({to})) : [], turnSeconds:60, endsAt:Date.now()+45000, ...(type === 'go' ? {canUndo:true, komi:6.5} : {}), legalMoves: type === 'chess' ? [{from:52,to:36},{from:52,to:44}]
      : type === 'go' ? [{to:179},{to:178},{pass:true}]
      : type === 'othello' ? [19,26,37,44].map(to => ({to})) : [{from:54,to:45},{pass:true}], turnId: 'b', winnerId: null, result: '', startedAt: Date.now(), finishedAt: null, passes: 0, captures: [0,0] };
    update({ viewerId: 'a', status: 'connected', room: { ...room, name: type === 'chess' ? '체스 한 판' : type === 'go' ? '바둑 한 판' : type === 'janggi' ? '장기 한 판' : '리버스 한 판', gameType: type, gomoku: undefined, boardGame: g } });
  },
  setupJanggi(ready: string[] = []) {
    const g = snapshot.room!.boardGame!;
    update({ room: { ...snapshot.room!, boardGame: { ...g, phase: 'setup', setupReady: ready, legalMoves: [], serverNow: Date.now(), endsAt: Date.now() + 42_000 } } });
  },
  scoreGo() {
    const g = snapshot.room!.boardGame!;
    update({ room: { ...snapshot.room!, boardGame: { ...g, phase: 'scoring', legalMoves: [], score: [3,8.5], deadStones: [181] } } });
  },
  playBoardMove() {
    const game = snapshot.room!.boardGame!;
    const board = [...game.board];
    const move = game.type === 'chess' ? { from: 52, to: 36 }
      : game.type === 'janggi' ? { from: 54, to: 45 } : { to: 19 };
    if (move.from !== undefined) {
      board[move.to] = board[move.from];
      board[move.from] = '';
    } else {
      board[19] = board[27] = 'b';
    }
    update({ room: { ...snapshot.room!, boardGame: { ...game, board, moves: [move] } } });
  },
  patchBoard(change: Partial<BoardView>) { update({ room: { ...snapshot.room!, boardGame: { ...snapshot.room!.boardGame!, ...change } } }); },
  finishBoard(winnerId: string | null) { update({ room: { ...snapshot.room!, boardGame: { ...snapshot.room!.boardGame!, phase: 'finished', turnId: '', winnerId, result: winnerId ? '대국이 종료됐어요.' : '무승부입니다.' } } }); },
  openRules() { openModal(<RoomOptions room={{ ...snapshot.room!, status: "watting" }} mode="game" open hideTrigger />); },
  createdRoom() { return createdRoom; },
  openCreate() { openModal(<CreateRoomForm onClose={() => {}} onCreated={() => {}} />); },
  closeModal() { modalRoot?.unmount(); modalElement?.remove(); modalRoot = null; modalElement = null; },
  forbiddenMatch(enabled = true) {
    mode = "game";
    const board = game.board.slice();
    const moves = [[6,7],[3,3],[8,7],[4,3],[7,6],[5,4],[7,8],[4,5]].map(([x,y], i) => {
      const stone = (i % 2 ? 2 : 1) as 1 | 2;
      board[y*15+x] = stone;
      return {x,y,stone};
    });
    update({viewerId:"a",status:"connected",room:{...room,chat:[],gomoku:{...game,id:"forbidden",endsAt:Date.now()+180000,board,moves,forbidDoubleThree:enabled}}});
  },
  showMatch() {
    const board = game.board.slice();
    const moves = [[7,7],[8,7],[7,8],[7,6],[6,8],[8,6],[9,6],[8,8],
      [8,9],[6,7],[6,6],[5,5],[5,8],[4,8],[7,9],[7,10],[9,7],[9,8],
      [10,9],[6,9],[5,10],[5,7],[4,7],[6,5],[8,5],[10,5],[9,4],[10,6],
      [10,7],[11,7],[11,8],[9,9]].map(([x,y], i) => {
      const stone = i % 2 ? 2 : 1;
      board[y * 15 + x] = stone;
      return { x, y, stone: stone as 1 | 2 };
    });
    update({room: {...room, chat: [], gomoku: {...game, moves, board}}});
  },
  setSize(size: number) { update({ room: { ...snapshot.room!, boardSize: size, gomoku: { ...snapshot.room!.gomoku!, size, board: Array(size * size).fill(0), moves: [] } } }); },
  send: (text: string) => client.sendChat(text),
  acknowledge() {
    const pending = snapshot.chatOutbox;
    update({ chatOutbox: [], room: { ...snapshot.room!, chat: [...snapshot.room!.chat!, ...pending.map(message => ({ id: `server-${message.id}`, clientMessageId: message.clientMessageId, playerId: message.playerId, text: message.text, sentAt: Date.now() }))] } });
  },
  pause() { update({ room: { ...snapshot.room!, disconnected: { b: Date.now() + 20000 }, gomoku: { ...snapshot.room!.gomoku!, pausedAt: Date.now() } } }); },
  resume() {
    const game = snapshot.room!.gomoku!;
    const paused = Date.now() - game.pausedAt!;
    update({ room: { ...snapshot.room!, disconnected: {}, gomoku: { ...game, pausedAt: null, pausedDurationMs: (game.pausedDurationMs ?? 0) + paused, endsAt: game.endsAt! + paused } } });
  },
  finish() {
    const game = snapshot.room!.gomoku!, size = game.size ?? 15;
    const moves = Array.from({ length: 9 }, (_, i) => ({ x: 3 + Math.floor(i / 2), y: i % 2 ? 8 : 7, stone: (i % 2 ? 2 : 1) as 1 | 2 }));
    const board = Array(size * size).fill(0);
    moves.forEach(move => { board[move.y * size + move.x] = move.stone; });
    update({ room: { ...snapshot.room!, gomoku: { ...game, board, moves, phase: "finished", finishedAt: Date.now(), winnerId: "a", winningCells: moves.filter(move => move.stone === 1).map(move => move.y * size + move.x), result: "흑 승리", endsAt: 0 } } });
  },
  autoDraw() {
    const g = snapshot.room!.gomoku!, size = g.size ?? 15;
    const board = Array.from({ length: size * size }, (_, i) => i === 0 || i === size * size - 1 ? 0 : (i % size + 2 * Math.floor(i / size)) % 4 < 2 ? 1 : 2);
    const moves = board.flatMap((stone, i) => stone ? [{ x: i % size, y: Math.floor(i / size), stone: stone as 1 | 2 }] : []);
    update({ room: { ...snapshot.room!, gomoku: { ...g, board, moves, phase: "finished", winnerId: null, winningCells: [], turnId: "", endsAt: 0, finishedAt: Date.now(), result: "무승부 · 양쪽 모두 오목을 완성할 수 없어요" } } });
  },
  startAgain() { update({ room: { ...snapshot.room!, gomoku: { ...snapshot.room!.gomoku!, id: "next-game", phase: "playing", winnerId: null, winningCells: [], result: "", startedAt: Date.now(), finishedAt: null, pausedDurationMs: 0, endsAt: Date.now() + 180000 } } }); },
  counters: () => ({ moves, selectorCommits, leaves }),
};
Object.assign(window, { fixture });
document.body.classList.add("perabel-wood");
createRoot(document.getElementById("root")!).render(<LanguageProvider initialLocale="ko"><GameContext value={client}><GameConnection><div className="main-shell"><div className="activity-shell"><Fixture /></div></div></GameConnection></GameContext></LanguageProvider>);
