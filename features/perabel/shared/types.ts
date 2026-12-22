// Keep the server's spelling and singular maxPlayer field at the boundary.
export type GameType = "poker" | "gomoku" | "chess" | "janggi" | "go" | "othello";
export function isGameType(value: unknown): value is GameType {
  return typeof value === 'string' && ['poker','gomoku','chess','janggi','go','othello'].includes(value);
}
export interface BoardMove { from?: number; to?: number; pass?: boolean; promotion?: string }
export interface BoardView {
  id: string;
  type: 'chess' | 'janggi' | 'go' | 'othello';
  phase: 'playing' | 'scoring' | 'finished';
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
  return typeof g.id === 'string' && !!g.id && ['playing','scoring','finished'].includes(g.phase) && (g.phase !== 'scoring' || g.type === 'go') &&
    g.board.length === g.width*g.height && g.board.every(p => typeof p === 'string' && symbols.test(p)) &&
    Array.isArray(g.moves) && g.moves.every(validMove) && Array.isArray(g.legalMoves) && g.legalMoves.every(validMove) &&
    typeof g.turnId === 'string' && (g.phase === 'finished' ? g.turnId === '' : g.players.includes(g.turnId)) &&
    (g.winnerId === null || g.players.includes(g.winnerId)) && typeof g.result === 'string' && Number.isFinite(g.startedAt) &&
    (g.finishedAt === null || Number.isFinite(g.finishedAt)) && Number.isInteger(g.passes) && g.passes >= 0 &&
    Array.isArray(g.captures) && g.captures.length === 2 && g.captures.every(n => Number.isInteger(n) && n >= 0) &&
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
export function memberName(
  room: GameRoom,
  id: string,
  viewerId?: string,
  ownName?: string,
) {
  return (
    (id === viewerId && ownName) ||
    room.memberProfiles?.[id]?.name ||
    `플레이어 ${roomMembers(room).indexOf(id) + 1}`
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
export interface PokerPot {
  amount: number;
  eligibleIds: string[];
  winnerIds: string[];
  awards: Record<string, number>;
  refund: boolean;
}
export interface PokerView {
  id: string;
  round: number;
  phase: "betting" | "reveal" | "finished";
  players: string[];
  gold: Record<string, number>;
  hands: Record<string, (number | null)[]>;
  community: number[];
  folded: string[];
  contributed: Record<string, number>;
  bets: Record<string, number>;
  turnId: string;
  street: number;
  currentBet: number;
  raises: number;
  minRaise?: number;
  canRaise?: boolean;
  pots?: PokerPot[];
  endsAt: number;
  result: string;
  winners: string[];
}

export function isPokerView(value: unknown): value is PokerView {
  if (!value || typeof value !== "object") return false;
  const p = value as PokerView;
  const ids = (items: unknown): items is string[] =>
    Array.isArray(items) &&
    items.every((id) => typeof id === "string" && id.length > 0) &&
    new Set(items).size === items.length;
  const amount = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
  const card = (n: unknown) =>
    Number.isInteger(n) && Number(n) >= 0 && Number(n) < 52;
  const balances = (map: unknown): map is Record<string, number> =>
    !!map &&
    typeof map === "object" &&
    !Array.isArray(map) &&
    Object.entries(map).every(([id, n]) => p.players.includes(id) && amount(n));
  if (!(
    typeof p.id === "string" &&
    p.id.length > 0 &&
    Number.isInteger(p.round) &&
    p.round >= 1 &&
    p.round <= 10 &&
    ["betting", "reveal", "finished"].includes(p.phase) &&
    ids(p.players) &&
    p.players.length >= 2 &&
    p.players.length <= 7 &&
    ids(p.folded) &&
    p.folded.every((id) => p.players.includes(id)) &&
    ids(p.winners) &&
    p.winners.every((id) => p.players.includes(id)) &&
    Number.isInteger(p.street) &&
    p.street >= 0 &&
    p.street <= 3 &&
    Array.isArray(p.community) &&
    p.community.length === [0, 3, 4, 5][p.street] &&
    p.community.every(card) &&
    balances(p.gold) &&
    p.players.every((id) => amount(p.gold[id])) &&
    balances(p.bets) &&
    balances(p.contributed) &&
    amount(p.currentBet) &&
    Number.isInteger(p.raises) &&
    p.raises >= 0 &&
    (p.minRaise === undefined ||
      (Number.isSafeInteger(p.minRaise) && p.minRaise > 0)) &&
    (p.canRaise === undefined || typeof p.canRaise === "boolean") &&
    (p.pots === undefined ||
      (Array.isArray(p.pots) &&
        p.pots.every(
          (pot) =>
            pot &&
            amount(pot.amount) &&
            pot.amount > 0 &&
            ids(pot.eligibleIds) &&
            pot.eligibleIds.every((id) => p.players.includes(id)) &&
            ids(pot.winnerIds) &&
            pot.winnerIds.every((id) => pot.eligibleIds.includes(id)) &&
            balances(pot.awards) &&
            typeof pot.refund === "boolean",
        ))) &&
    Number.isFinite(p.endsAt) &&
    p.endsAt >= 0 &&
    typeof p.result === "string" &&
    typeof p.turnId === "string" &&
    (p.phase !== "betting" || p.players.includes(p.turnId)) &&
    p.hands &&
    typeof p.hands === "object" &&
    !Array.isArray(p.hands) &&
    Object.entries(p.hands).every(
      ([id, cards]) =>
        p.players.includes(id) &&
        Array.isArray(cards) &&
        cards.length === 2 &&
        cards.every((c) => c === null || card(c)),
    ) &&
    !("deck" in p) &&
    !("pending" in p) &&
    !("actedAtBet" in p)
  ))
    return false;
  const visible = [
    ...p.community,
    ...Object.values(p.hands)
      .flat()
      .filter((c): c is number => c !== null),
  ];
  return new Set(visible).size === visible.length;
}
export interface GomokuView {
  /** Server time when this snapshot was sent; used to correct device clock differences. */
  serverNow?: number;
  forbidDoubleThree?: boolean;
  startedAt?: number;
  finishedAt?: number | null;
  pausedDurationMs?: number;
  /** Server timestamp at which the turn clock was paused. */
  pausedAt?: number | null;
  allowUndo?: boolean;
  undoRequest?: { playerId: string; moveNumber: number } | null;
  drawRequest?: { id: string; playerId: string; moveNumber: number } | null;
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
  boardSeats?: [string | null, string | null];
  gomokuSeats?: [string | null, string | null];
  returnedIds?: string[];
  gomokuTurnSeconds?: number;
  gomokuAllowUndo?: boolean;
  boardSize?: number;
  hasPassword?: boolean;
  disconnected?: Record<string, number>;
  poker?: PokerView | null;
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
  gomokuForbidDoubleThree?: boolean;
  name: string;
  maxPlayers: number;
  password?: string;
  boardSize?: number;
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
            [...room.players, ...(room.spectatorIds ?? [])].includes(id) &&
            isMemberProfile(profile),
        ))) &&
    (room.gomokuForbidDoubleThree === undefined || typeof room.gomokuForbidDoubleThree === "boolean") &&
    (room.gomokuAllowUndo === undefined ||
      typeof room.gomokuAllowUndo === "boolean") &&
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
    room.players.length <= (room.gameType === "poker" || room.gameType === undefined ? 7 : 2) &&
    room.players.every((id) => typeof id === "string" && id.length > 0) &&
    new Set(room.players).size === room.players.length &&
    (room.gomokuSeats === undefined ||
      (room.gameType === "gomoku" &&
        Array.isArray(room.gomokuSeats) &&
        room.gomokuSeats.length === 2 &&
        room.gomokuSeats.every(
          (id) =>
            id === null ||
            (typeof id === "string" && room.players.includes(id)),
        ) &&
        JSON.stringify(room.gomokuSeats.filter((id) => id !== null)) ===
          JSON.stringify(room.players))) &&
    (room.boardSeats === undefined ||
      (isDuelGame(room.gameType) && room.gameType !== "gomoku" &&
        Array.isArray(room.boardSeats) && room.boardSeats.length === 2 &&
        room.boardSeats.every(id => id === null || typeof id === "string") &&
        JSON.stringify(room.boardSeats.filter(id => id !== null)) === JSON.stringify(room.players))) &&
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
    (room.gameType === undefined || isGameType(room.gameType)) &&
    (room.boardGame == null || (isBoardView(room.boardGame) && room.boardGame.type === room.gameType)) &&
    (room.poker == null || isPokerView(room.poker)) &&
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
  return {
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

export function gomokuSeats(room: GameRoom): [string | null, string | null] {
  return room.gomokuSeats ?? [room.players[0] ?? null, room.players[1] ?? null];
}

export function isDuelGame(type: GameRoom["gameType"]) {
  return type !== undefined && type !== "poker";
}

export function duelSeatKey(room: GameRoom) {
  return room.gameType === "gomoku" ? "gomokuSeats" : "boardSeats";
}

export function duelSeats(room: GameRoom): [string | null, string | null] {
  return room[duelSeatKey(room)] ?? [room.players[0] ?? null, room.players[1] ?? null];
}

/** The seat order is the actual engine side order (white first in chess, Cho first in janggi). */
export function duelSide(type: GameRoom["gameType"], index: number) {
  if (type === "janggi")
    return index === 0 ? { label: "초", tone: "cho", symbol: "楚" } : { label: "한", tone: "han", symbol: "漢" };
  const white = type === "chess" ? index === 0 : index === 1;
  return { label: white ? "백" : "흑", tone: white ? "white" : "black", symbol: "" };
}
