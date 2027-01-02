// Keep the server's spelling and singular maxPlayer field at the boundary.
// BEGIN GENERATED GAME CATALOG
export const PLAYER_COUNTS = {
  "gomoku": [
    2
  ],
  "go": [
    2
  ],
  "janggi": [
    2
  ],
  "chess": [
    2
  ],
  "othello": [
    2
  ],
  "yacht": [
    1,
    2,
    3,
    4,
    5,
    6
  ],
  "skullking": [
    3,
    4,
    5,
    6,
    7,
    8
  ],
  "tichu": [
    4
  ],
  "mahjong": [
    4
  ],
  "yutnori": [
    2,
    3,
    4
  ],
  "mighty": [
    5
  ],
  "quoridor": [
    2,
    4
  ]
} as const;
// END GENERATED GAME CATALOG
export type GameType = keyof typeof PLAYER_COUNTS;
export function isGameType(value: unknown): value is GameType {
  return typeof value === 'string' && Object.hasOwn(PLAYER_COUNTS, value);
}
export const playerCounts = (type: GameType = "gomoku"): readonly number[] => PLAYER_COUNTS[type];
/** The smallest room for a game. A game for one is still played in a room for two. */
export const minPlayers = (type?: GameType) => Math.max(2, Math.min(...playerCounts(type)));
export const maxPlayers = (type?: GameType) => Math.max(...playerCounts(type));
/** Seats of a room; everyone else watches. */
export const seatLimit = (room: Pick<GameRoom, "gameType" | "maxPlayer">) => Math.min(maxPlayers(room.gameType), room.maxPlayer);

export type OptionValue = number | string | boolean;
export type GameOptions = Record<string, OptionValue>;
export interface TableEvent { n: number; kind: string; seat?: number; [key: string]: unknown }
/** A game on the shared table frame. Each game describes its own `view` and `hand`. */
export interface TableGameView<View = unknown, Hand = unknown> {
  id: string;
  type: GameType;
  phase: "playing" | "finished";
  players: string[];
  teams?: number[];
  stage: string;
  /** Sent back with an action, so that the server recognises a late one. */
  step: number;
  turnIds: string[];
  turnSeconds: number;
  endsAt?: number;
  startedAt: number;
  finishedAt: number | null;
  pausedAt?: number | null;
  pausedDurationMs?: number;
  serverNow?: number;
  /** Players who left or resigned; the server plays for them. */
  absent: string[];
  scores: number[];
  winnerIds: string[];
  result: string;
  log: TableEvent[];
  options: GameOptions;
  view: View;
  /** The viewer's own cards; null for spectators. */
  hand: Hand | null;
  /** Every hand by seat, only for spectators of a room that opened them. */
  hands?: Hand[];
}
export function isTableGameView(value: unknown): value is TableGameView {
  if (!value || typeof value !== "object") return false;
  const g = value as TableGameView;
  const ids = (list: unknown) => Array.isArray(list) && list.every((id) => g.players.includes(id));
  return typeof g.id === "string" && !!g.id && isGameType(g.type) && ["playing", "finished"].includes(g.phase) &&
    Array.isArray(g.players) && g.players.every((id) => typeof id === "string" && !!id) &&
    new Set(g.players).size === g.players.length && playerCounts(g.type).includes(g.players.length) &&
    typeof g.stage === "string" && Number.isInteger(g.step) && ids(g.turnIds) && ids(g.absent) && ids(g.winnerIds) &&
    Array.isArray(g.scores) && g.scores.length === g.players.length && g.scores.every(Number.isFinite) &&
    (g.teams === undefined || (Array.isArray(g.teams) && g.teams.length === g.players.length)) &&
    Number.isInteger(g.turnSeconds) && (g.endsAt === undefined || Number.isFinite(g.endsAt)) &&
    Number.isFinite(g.startedAt) && (g.finishedAt === null || Number.isFinite(g.finishedAt)) &&
    typeof g.result === "string" && Array.isArray(g.log) && g.log.every((e) => !!e && typeof e.kind === "string" && Number.isInteger(e.n)) &&
    !!g.options && typeof g.options === "object" && !!g.view && typeof g.view === "object" &&
    (g.hand === null || typeof g.hand === "object") &&
    (g.hands === undefined || (Array.isArray(g.hands) && g.hands.length === g.players.length && g.hands.every((hand) => !!hand && typeof hand === "object")));
}
export interface BoardMove { from?: number; to?: number; pass?: boolean; promotion?: string }
export interface BoardView {
  id: string;
  type: 'chess' | 'janggi' | 'go' | 'othello';
  phase: 'setup' | 'playing' | 'scoring' | 'finished';
  players: string[];
  width: number;
  height: number;
  board: string[];
  moves: BoardMove[];
  legalMoves: BoardMove[];
  turnId: string;
  winnerId: string | null;
  result: string;
  startedAt: number;
  finishedAt: number | null;
  check?: boolean;
  passes: number;
  captures: [number, number];
  score?: [number, number];
  komi?: number;
  handicap?: number;
  turnSeconds?: number;
  endsAt?: number;
  serverNow?: number;
  pausedAt?: number | null;
  drawClock?: { remainingMs: number; expiresAt: number };
  pausedDurationMs?: number;
  canUndo?: boolean;
  undoRequest?: { playerId: string; moveNumber: number; requestId?: string } | null;
  setupReady?: string[];
  /** Players who must take another turn before offering a draw again. */
  drawLocked?: string[];
  /** An offer the opponent has to answer: a draw, or in Go to stop here and count. */
  drawRequest?: { playerId: string; moveNumber: number; requestId: string; kind?: 'score' } | null;
  deadStones?: number[];
  scoringApproved?: string[];
}
export function isBoardView(value: unknown): value is BoardView {
  if (!value || typeof value !== 'object') return false;
  const g = value as BoardView;
  if (!['chess','janggi','go','othello'].includes(g.type)) return false;
  const dimensions = g.type === 'janggi' ? g.width === 9 && g.height === 10 :
    g.type === 'go' ? [9,13,19].includes(g.width) && g.height === g.width : g.width === 8 && g.height === 8;
  if (!dimensions || !Array.isArray(g.board) || !Array.isArray(g.players) || g.players.length !== 2 || new Set(g.players).size !== 2 || !g.players.every(id => typeof id === 'string' && id.length > 0)) return false;
  const validMove = (m: BoardMove) => !!m && typeof m === 'object' && (m.pass === true || (Number.isInteger(m.to) && m.to! >= 0 && m.to! < g.board.length)) && (m.from === undefined || (Number.isInteger(m.from) && m.from >= 0 && m.from < g.board.length)) && (m.promotion === undefined || ['q','r','b','n'].includes(m.promotion));
  const symbols = g.type === 'chess' ? /^[KQRBNPkqrbnp]?$/ : g.type === 'janggi' ? /^[KARENPCkarenpc]?$/ : /^[bw]?$/;
  return typeof g.id === 'string' && !!g.id && ['setup','playing','scoring','finished'].includes(g.phase) && (g.phase !== 'setup' || g.type === 'janggi') && (g.phase !== 'scoring' || g.type === 'go') &&
    g.board.length === g.width*g.height && g.board.every(p => typeof p === 'string' && symbols.test(p)) &&
    Array.isArray(g.moves) && g.moves.every(validMove) && Array.isArray(g.legalMoves) && g.legalMoves.every(validMove) &&
    typeof g.turnId === 'string' && (g.phase === 'finished' ? g.turnId === '' : g.players.includes(g.turnId)) &&
    (g.winnerId === null || g.players.includes(g.winnerId)) && typeof g.result === 'string' && Number.isFinite(g.startedAt) &&
    (g.finishedAt === null || Number.isFinite(g.finishedAt)) && Number.isInteger(g.passes) && g.passes >= 0 &&
    Array.isArray(g.captures) && g.captures.length === 2 && g.captures.every(n => Number.isInteger(n) && n >= 0) &&
    (g.undoRequest == null || (g.phase === 'playing' && g.players.includes(g.undoRequest.playerId) && g.undoRequest.moveNumber === g.moves.length)) &&
    (g.setupReady === undefined || (g.type === 'janggi' && Array.isArray(g.setupReady) && new Set(g.setupReady).size === g.setupReady.length && g.setupReady.every(id => g.players.includes(id)))) &&
    (g.drawRequest == null || (g.phase === 'playing' && g.players.includes(g.drawRequest.playerId) && g.drawRequest.moveNumber === g.moves.length && typeof g.drawRequest.requestId === 'string' && (g.drawRequest.kind === undefined || (g.drawRequest.kind === 'score' && g.type === 'go')))) &&
    (g.drawLocked === undefined || (Array.isArray(g.drawLocked) && g.drawLocked.every(id => g.players.includes(id)))) &&
    (g.canUndo === undefined || typeof g.canUndo === 'boolean') &&
    (g.turnSeconds === undefined || (Number.isInteger(g.turnSeconds) && (g.turnSeconds === 0 || (g.turnSeconds >= 15 && g.turnSeconds <= 180)))) &&
    (g.endsAt === undefined || Number.isFinite(g.endsAt)) &&
    (g.score === undefined || (Array.isArray(g.score) && g.score.length === 2 && g.score.every(Number.isFinite))) &&
    (g.deadStones === undefined || (Array.isArray(g.deadStones) && g.deadStones.every(i => Number.isInteger(i) && i >= 0 && i < g.board.length))) &&
    (g.scoringApproved === undefined || (Array.isArray(g.scoringApproved) && g.scoringApproved.every(id => g.players.includes(id))));
}
export interface MemberProfile {
  name: string;
  photo: string;
}
export function isMemberProfile(value: unknown): value is MemberProfile {
  if (!value || typeof value !== "object") return false;
  const p = value as MemberProfile;
  return (
    typeof p.name === "string" &&
    p.name.trim().length > 0 &&
    p.name.length <= 16 &&
    ![...p.name].some(
      (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
    ) &&
    typeof p.photo === "string" &&
    p.photo.length <= 120_000 &&
    (p.photo === "" ||
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(p.photo) ||
      // Account photos are now served by GCS via the configured profile URL.
      /^(?:https:\/\/[a-z0-9.-]+(?::\d+)?|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)(?:\/[a-zA-Z0-9._-]+)*\/profiles\/(?:[1-9]\d{0,18}|[a-f\d]{24})\/[a-f\d-]{36}\.webp$/.test(p.photo))
  );
}
export const BOT_LEVELS = ["easy", "medium", "hard"] as const;
export type BotLevel = typeof BOT_LEVELS[number];
/** Bots carry this prefix instead of the id of a connection. */
export const isBot = (id: string) => id.startsWith("bot:");

export function memberName(
  room: GameRoom,
  id: string,
  viewerId?: string,
  ownName?: string,
) {
  return (
    (id === viewerId && ownName) ||
    room.memberProfiles?.[id]?.name ||
    `플레이어 ${((room.tableGame?.players.includes(id) ? room.tableGame.players : roomMembers(room)).indexOf(id)) + 1}`
  );
}
export const ROOM_CHAT_PENDING_LIMIT = 5;

export interface RoomMessage {
  id: string;
  playerId: string;
  text: string;
  sentAt: number;
  clientMessageId?: string;
}
export function isRoomMessage(value: unknown): value is RoomMessage {
  if (!value || typeof value !== "object") return false;
  const m = value as RoomMessage;
  return (
    typeof m.id === "string" &&
    typeof m.playerId === "string" &&
    typeof m.text === "string" &&
    m.text.length <= 200 &&
    Number.isFinite(m.sentAt) &&
    (m.clientMessageId === undefined ||
      (typeof m.clientMessageId === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(m.clientMessageId)))
  );
}
export interface GomokuView {
  /** Set only by the shows an administrator plays: whether threes, fours and blocks are pointed out, and a forbidden place that was chosen. A server never sends it, so no real match gives such hints. */
  preview?: { tactics?: boolean; refused?: number };
  /** Server time when this snapshot was sent; used to correct device clock differences. */
  serverNow?: number;
  forbidDoubleThree?: boolean;
  startedAt?: number;
  finishedAt?: number | null;
  pausedDurationMs?: number;
  /** Server timestamp at which the turn clock was paused. */
  pausedAt?: number | null;
  drawClock?: { remainingMs: number; expiresAt: number };
  allowUndo?: boolean;
  undoRequest?: { playerId: string; moveNumber: number; requestId?: string } | null;
  /** Players who must take another turn before offering a draw again. */
  drawLocked?: string[];
  drawRequest?: { id: string; playerId: string; moveNumber: number; requestId?: string } | null;
  turnSeconds?: number;
  endsAt?: number;
  size?: number;
  id: string;
  phase: "playing" | "finished";
  players: string[];
  board: number[];
  moves: { x: number; y: number; stone: 1 | 2 }[];
  turnId: string;
  winnerId: string | null;
  winningCells: number[];
  result: string;
}
export function isGomokuView(value: unknown): value is GomokuView {
  if (!value || typeof value !== "object") return false;
  const g = value as GomokuView;
  const size = g.size ?? 15;
  if (![9, 13, 15, 19].includes(size)) return false;
  if (!(
    (g.serverNow === undefined || (Number.isFinite(g.serverNow) && g.serverNow >= 0)) &&
    (g.forbidDoubleThree === undefined || typeof g.forbidDoubleThree === "boolean") &&
    (g.startedAt === undefined || (Number.isFinite(g.startedAt) && g.startedAt >= 0)) &&
    (g.finishedAt == null || (Number.isFinite(g.finishedAt) && g.finishedAt >= 0)) &&
    (g.pausedDurationMs === undefined || (Number.isFinite(g.pausedDurationMs) && g.pausedDurationMs >= 0)) &&
    (g.pausedAt == null || (Number.isFinite(g.pausedAt) && g.pausedAt >= 0)) &&
    (g.allowUndo === undefined || typeof g.allowUndo === "boolean") &&
    (g.undoRequest == null ||
      (g.allowUndo === true &&
        g.phase === "playing" &&
        Array.isArray(g.players) &&
        g.players.includes(g.undoRequest.playerId) &&
        Array.isArray(g.moves) &&
        g.undoRequest.moveNumber === g.moves.length &&
        Number.isInteger(g.undoRequest.moveNumber))) &&
    (g.drawRequest == null || (g.phase === "playing" && !g.undoRequest &&
      typeof g.drawRequest.id === "string" && !!g.drawRequest.id && Array.isArray(g.players) &&
      g.players.includes(g.drawRequest.playerId) && Array.isArray(g.moves) &&
      g.drawRequest.moveNumber === g.moves.length)) &&
    (g.drawLocked === undefined || (Array.isArray(g.drawLocked) && Array.isArray(g.players) &&
      g.drawLocked.every((id) => g.players.includes(id)))) &&
    (g.turnSeconds === undefined ||
      (Number.isInteger(g.turnSeconds) &&
        (g.turnSeconds === 0 ||
          (g.turnSeconds >= 15 && g.turnSeconds <= 180)))) &&
    (g.endsAt === undefined || (Number.isFinite(g.endsAt) && g.endsAt >= 0)) &&
    typeof g.id === "string" &&
    g.id.length > 0 &&
    ["playing", "finished"].includes(g.phase) &&
    Array.isArray(g.players) &&
    g.players.length === 2 &&
    g.players.every((id) => typeof id === "string" && id.length > 0) &&
    g.players[0] !== g.players[1] &&
    Array.isArray(g.board) &&
    g.board.length === size * size &&
    g.board.every((v) => v === 0 || v === 1 || v === 2) &&
    Array.isArray(g.moves) &&
    g.moves.length <= size * size &&
    g.moves.every(
      (m, i) =>
        m &&
        Number.isInteger(m.x) &&
        m.x >= 0 &&
        m.x < size &&
        Number.isInteger(m.y) &&
        m.y >= 0 &&
        m.y < size &&
        m.stone === (i % 2 === 0 ? 1 : 2),
    ) &&
    new Set(g.moves.map((m) => m.y * size + m.x)).size === g.moves.length &&
    Array.isArray(g.winningCells) &&
    g.winningCells.every(
      (i) => Number.isInteger(i) && i >= 0 && i < size * size,
    ) &&
    typeof g.result === "string" &&
    typeof g.turnId === "string" &&
    (g.winnerId === null || g.players.includes(g.winnerId)) &&
    (g.phase === "playing"
      ? g.turnId === g.players[g.moves.length % 2] && g.winnerId === null
      : g.turnId === "")
  ))
    return false;
  const board = Array<number>(size * size).fill(0);
  for (const move of g.moves) board[move.y * size + move.x] = move.stone;
  return board.every((stone, i) => stone === g.board[i]);
}
export interface GameRoom {
  boardGame?: BoardView | null;
  gomokuForbidDoubleThree?: boolean;
  memberProfiles?: Record<string, MemberProfile>;
  gomokuSeats?: (string | null)[];
  gameOptions?: GameOptions;
  tableGame?: TableGameView | null;
  returnedIds?: string[];
  gomokuTurnSeconds?: number;
  gomokuAllowUndo?: boolean;
  boardSize?: number;
  goHandicap?: number;
  goKomi?: number;
  goTurnSeconds?: number;
  boardTurnSeconds?: number;
  hasPassword?: boolean;
  disconnected?: Record<string, number>;
  /** Players whose table is not on their screen yet, and until when the match waits for them. */
  loading?: { playerIds: string[]; until: number };
  gomoku?: GomokuView | null;
  chat?: RoomMessage[];
  spectatorIds?: string[];
  gameType?: GameType;
  id: string;
  roomCode: string;
  name: string;
  hostId: string;
  maxPlayer: number;
  players: string[];
  status: "watting" | "playing";
  readyPlayerIds?: string[];
}
export type RoomSettingsInput = {
  gameOptions?: GameOptions;
  gomokuForbidDoubleThree?: boolean;
  name: string;
  maxPlayers: number;
  password?: string;
  boardSize?: number;
  goHandicap?: number;
  goKomi?: number;
  goTurnSeconds?: number;
  boardTurnSeconds?: number;
  gomokuTurnSeconds?: number;
  gomokuAllowUndo?: boolean;
};
export type CreateRoomInput = RoomSettingsInput & {
  name: string;
  maxPlayers: number;
  gameType?: GameType;
};
export type ConnectionStatus =
  "connecting" | "connected" | "reconnecting" | "closed";

/** Nobody can play and no clock runs: someone is away, or their table is still loading. */
export const matchPaused = (room: Pick<GameRoom, "disconnected" | "loading">) => !!room.loading || Object.keys(room.disconnected ?? {}).length > 0;

export function isGameRoom(value: unknown): value is GameRoom {
  if (!value || typeof value !== "object") {
    return false;
  }

  const room = value as GameRoom;
  return (
    (room.memberProfiles === undefined ||
      (!!room.memberProfiles &&
        typeof room.memberProfiles === "object" &&
        !Array.isArray(room.memberProfiles) &&
        Object.entries(room.memberProfiles).every(
          ([id, profile]) =>
            Array.isArray(room.players) &&
            Array.isArray(room.spectatorIds ?? []) &&
            // The table keeps the name of a player who left it.
            [...room.players, ...(room.spectatorIds ?? []), ...(room.tableGame?.players ?? [])].includes(id) &&
            isMemberProfile(profile),
        ))) &&
    (room.gomokuForbidDoubleThree === undefined || typeof room.gomokuForbidDoubleThree === "boolean") &&
    (room.gomokuAllowUndo === undefined ||
      typeof room.gomokuAllowUndo === "boolean") &&
    (room.goHandicap === undefined || [0,2,3,4,5,6,7,8,9].includes(room.goHandicap)) &&
    (room.goKomi === undefined || (Number.isInteger(room.goKomi * 2) && room.goKomi >= 0 && room.goKomi <= 15)) &&
    (room.boardTurnSeconds === undefined || (Number.isInteger(room.boardTurnSeconds) && (room.boardTurnSeconds === 0 || (room.boardTurnSeconds >= 15 && room.boardTurnSeconds <= 180)))) &&
    (room.goTurnSeconds === undefined || (Number.isInteger(room.goTurnSeconds) && (room.goTurnSeconds === 0 || (room.goTurnSeconds >= 15 && room.goTurnSeconds <= 180)))) &&
    (room.gomokuTurnSeconds === undefined ||
      (Number.isInteger(room.gomokuTurnSeconds) &&
        (room.gomokuTurnSeconds === 0 ||
          (room.gomokuTurnSeconds >= 15 && room.gomokuTurnSeconds <= 180)))) &&
    (room.returnedIds === undefined ||
      (Array.isArray(room.returnedIds) &&
        new Set(room.returnedIds).size === room.returnedIds.length &&
        room.returnedIds.every(
          (id) =>
            typeof id === "string" &&
            ((Array.isArray(room.players) && room.players.includes(id)) ||
              (Array.isArray(room.spectatorIds) &&
                room.spectatorIds.includes(id))),
        ))) &&
    (room.hasPassword === undefined || typeof room.hasPassword === "boolean") &&
    (room.boardSize === undefined || [9, 13, 15, 19].includes(room.boardSize)) &&
    (room.disconnected === undefined ||
      (!!room.disconnected &&
        typeof room.disconnected === "object" &&
        !Array.isArray(room.disconnected) &&
        Object.entries(room.disconnected).every(
          ([id, deadline]) =>
            Array.isArray(room.players) &&
            (room.players.includes(id) ||
              (Array.isArray(room.spectatorIds) &&
                room.spectatorIds.includes(id))) &&
            Number.isFinite(deadline),
        ))) &&
    (room.loading === undefined ||
      (Array.isArray(room.loading?.playerIds) && room.loading.playerIds.every((id) => typeof id === "string") && Number.isFinite(room.loading.until))) &&
    (room.chat === undefined ||
      (Array.isArray(room.chat) &&
        room.chat.length <= 100 &&
        room.chat.every(isRoomMessage))) &&
    typeof room.id === "string" &&
    room.id.length > 0 &&
    typeof room.roomCode === "string" &&
    /^(?:[1-9]\d{0,18}|[A-Z0-9]{6})$/.test(room.roomCode) &&
    typeof room.name === "string" &&
    room.name.trim().length > 0 &&
    typeof room.hostId === "string" &&
    room.hostId.length > 0 &&
    Number.isInteger(room.maxPlayer) &&
    room.maxPlayer >= 2 &&
    room.maxPlayer <= 16 &&
    (room.status === "watting" || room.status === "playing") &&
    Array.isArray(room.players) &&
    (room.gameType === undefined || isGameType(room.gameType)) &&
    room.players.length <= seatLimit(room) &&
    room.players.every((id) => typeof id === "string" && id.length > 0) &&
    new Set(room.players).size === room.players.length &&
    (room.gomokuSeats === undefined ||
      (Array.isArray(room.gomokuSeats) &&
        room.gomokuSeats.length === seatLimit(room) &&
        room.gomokuSeats.every(
          (id) =>
            id === null ||
            (typeof id === "string" && room.players.includes(id)),
        ) &&
        JSON.stringify(room.gomokuSeats.filter((id) => id !== null)) ===
          JSON.stringify(room.players))) &&
    (room.spectatorIds === undefined ||
      (Array.isArray(room.spectatorIds) &&
        room.spectatorIds.every(
          (id) => typeof id === "string" && id.length > 0,
        ))) &&
    roomMembers(room).length <= 32 &&
    new Set(roomMembers(room)).size === roomMembers(room).length &&
    roomMembers(room).includes(room.hostId) &&
    (room.readyPlayerIds === undefined ||
      (Array.isArray(room.readyPlayerIds) &&
        room.readyPlayerIds.every((id) => room.players.includes(id)) &&
        new Set(room.readyPlayerIds).size === room.readyPlayerIds.length)) &&
    (room.gameOptions === undefined || (!!room.gameOptions && typeof room.gameOptions === "object" &&
      Object.values(room.gameOptions).every((value) => ["number", "string", "boolean"].includes(typeof value)))) &&
    (room.tableGame == null || (isTableGameView(room.tableGame) && room.tableGame.type === room.gameType)) &&
    (room.boardGame == null || (isBoardView(room.boardGame) && room.boardGame.type === room.gameType)) &&
    (room.gomoku == null || isGomokuView(room.gomoku))
  );
}

export function isRoomList(value: unknown): value is GameRoom[] {
  return (
    Array.isArray(value) &&
    value.every(isGameRoom) &&
    new Set(value.map((room) => room.roomCode)).size === value.length
  );
}

export function validateRoomInput(input: CreateRoomInput): CreateRoomInput {
  const name = input.name.trim();
  if (!name || name.length > 20) {
    throw new Error("방 이름은 1~20자로 입력해 주세요.");
  }
  if (
    !Number.isInteger(input.maxPlayers) ||
    input.maxPlayers < 2 ||
    input.maxPlayers > 16
  ) {
    throw new Error("최대 인원은 2~16명으로 선택해 주세요.");
  }
  if (
    input.gameType !== undefined && !isGameType(input.gameType)
  )
    throw new Error("지원하지 않는 게임이에요.");
  if (input.maxPlayers < minPlayers(input.gameType))
    throw new Error(`이 게임은 정원이 ${minPlayers(input.gameType)}명 이상이어야 해요.`);
  if (
    input.password !== undefined &&
    (typeof input.password !== "string" || input.password.length > 32)
  )
    throw new Error("비밀번호는 최대 32자로 입력해 주세요.");
  if (input.boardSize !== undefined && ![9, 13, 15, 19].includes(input.boardSize))
    throw new Error("판 크기를 확인해 주세요.");
  if (
    input.gomokuTurnSeconds !== undefined &&
    (!Number.isInteger(input.gomokuTurnSeconds) ||
      (input.gomokuTurnSeconds !== 0 &&
        (input.gomokuTurnSeconds < 15 || input.gomokuTurnSeconds > 180)))
  )
    throw new Error("착수 시간은 15~180초 또는 무제한으로 설정해 주세요.");
  if (
    input.gomokuAllowUndo !== undefined &&
    typeof input.gomokuAllowUndo !== "boolean"
  )
    throw new Error("무르기 허용 여부를 확인해 주세요.");
  if (input.gomokuForbidDoubleThree !== undefined && typeof input.gomokuForbidDoubleThree !== "boolean")
    throw new Error("3·3 금수 설정을 확인해 주세요.");
  if (input.goHandicap !== undefined && ![0,2,3,4,5,6,7,8,9].includes(input.goHandicap)) throw new Error("접바둑 설정을 확인해 주세요.");
  if (input.goKomi !== undefined && (!Number.isInteger(input.goKomi * 2) || input.goKomi < 0 || input.goKomi > 15)) throw new Error("덤은 0~15집, 0.5집 단위로 설정해 주세요.");
  if (input.boardTurnSeconds !== undefined && (!Number.isInteger(input.boardTurnSeconds) || (input.boardTurnSeconds !== 0 && (input.boardTurnSeconds < 15 || input.boardTurnSeconds > 180)))) throw new Error("제한시간을 확인해 주세요.");
  if (input.goTurnSeconds !== undefined && (!Number.isInteger(input.goTurnSeconds) || (input.goTurnSeconds !== 0 && (input.goTurnSeconds < 15 || input.goTurnSeconds > 180)))) throw new Error("착수 시간을 확인해 주세요.");
  return {
    ...(input.gameOptions ? { gameOptions: input.gameOptions } : {}),
    ...(input.goHandicap !== undefined ? {goHandicap: input.goHandicap} : {}),
    ...(input.goKomi !== undefined ? {goKomi: input.goKomi} : {}),
    ...(input.boardTurnSeconds !== undefined ? {boardTurnSeconds: input.boardTurnSeconds} : {}),
    ...(input.goTurnSeconds !== undefined ? {goTurnSeconds: input.goTurnSeconds} : {}),
    ...(input.gomokuForbidDoubleThree !== undefined ? { gomokuForbidDoubleThree: input.gomokuForbidDoubleThree } : {}),
    ...(input.gomokuAllowUndo !== undefined
      ? { gomokuAllowUndo: input.gomokuAllowUndo }
      : {}),
    ...(input.gomokuTurnSeconds !== undefined
      ? { gomokuTurnSeconds: input.gomokuTurnSeconds }
      : {}),
    ...(input.password !== undefined ? { password: input.password } : {}),
    ...(input.boardSize !== undefined ? { boardSize: input.boardSize } : {}),
    name,
    maxPlayers: input.maxPlayers,
    ...(input.gameType ? { gameType: input.gameType } : {}),
  };
}

export function normalizeRoomCode(value: string): string {
  const roomCode = value.trim().toUpperCase();
  if (!/^(?:[1-9]\d{0,18}|[A-Z0-9]{6})$/.test(roomCode)) {
    throw new Error("올바른 방 ID를 입력해 주세요.");
  }
  return roomCode;
}

export function roomMembers(room: GameRoom) {
  return [...room.players, ...(room.spectatorIds ?? [])];
}

export function gomokuSeats(room: GameRoom): (string | null)[] {
  return room.gomokuSeats ?? Array.from({ length: seatLimit(room) }, (_, i) => room.players[i] ?? null);
}
