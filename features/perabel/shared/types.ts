export interface Stroke {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  tool?: "pen" | "brush" | "eraser" | "fill";
}
export interface DrawingGame {
  turnId: string;
  order: string[];
  turn: number;
  drawerId: string;
  phase: "choosing" | "drawing" | "reveal" | "finished";
  endsAt: number;
  word: string | null;
  strokes: Stroke[];
  canvasVersion: number;
  guessed: string[];
  scores: Record<string, number>;
  messages: { playerId: string; text: string; correct: boolean }[];
  result: string;
}

export function isStroke(value: unknown): value is Stroke {
  if (!value || typeof value !== "object") return false;
  const s = value as Stroke;
  return (
    [s.x1, s.y1, s.x2, s.y2, s.width].every(Number.isFinite) &&
    s.x1 >= 0 &&
    s.x1 <= 1000 &&
    s.x2 >= 0 &&
    s.x2 <= 1000 &&
    s.y1 >= 0 &&
    s.y1 <= 650 &&
    s.y2 >= 0 &&
    s.y2 <= 650 &&
    s.width >= 1 &&
    s.width <= 40 &&
    typeof s.color === "string" &&
    /^#[0-9a-f]{6}$/i.test(s.color) &&
    (s.tool === undefined ||
      ["pen", "brush", "eraser", "fill"].includes(s.tool))
  );
}

function isDrawingGame(value: unknown): value is DrawingGame {
  if (!value || typeof value !== "object") return false;
  const g = value as DrawingGame;
  return (
    typeof g.turnId === "string" &&
    typeof g.drawerId === "string" &&
    ["choosing", "drawing", "reveal", "finished"].includes(g.phase) &&
    Number.isFinite(g.endsAt) &&
    Number.isInteger(g.turn) &&
    g.turn >= 0 &&
    Number.isInteger(g.canvasVersion) &&
    g.canvasVersion >= 0 &&
    (g.word === null || typeof g.word === "string") &&
    typeof g.result === "string" &&
    Array.isArray(g.order) &&
    g.order.every((id) => typeof id === "string") &&
    Array.isArray(g.guessed) &&
    g.guessed.every((id) => typeof id === "string") &&
    Array.isArray(g.strokes) &&
    g.strokes.length <= 12000 &&
    g.strokes.every(isStroke) &&
    !!g.scores &&
    typeof g.scores === "object" &&
    Object.values(g.scores).every(
      (score) => Number.isFinite(score) && score >= 0,
    ) &&
    Array.isArray(g.messages) &&
    g.messages.every(
      (m) =>
        m &&
        typeof m.playerId === "string" &&
        typeof m.text === "string" &&
        typeof m.correct === "boolean",
    )
  );
}

// Keep the server's spelling and singular maxPlayer field at the boundary.
export type GameType = "drawing" | "gomoku" | "poker";
export interface GomokuState {
  matchId: string;
  players: string[];
  board: number[];
  turn: number;
  phase: "playing" | "finished";
  winnerId: string | null;
  lastMove: number | null;
  result: string;
}
function isGomoku(value: unknown): value is GomokuState {
  if (!value || typeof value !== "object") return false;
  const g = value as GomokuState;
  return (
    typeof g.matchId === "string" &&
    Array.isArray(g.players) &&
    g.players.length === 2 &&
    g.players.every((id) => typeof id === "string") &&
    new Set(g.players).size === 2 &&
    Array.isArray(g.board) &&
    g.board.length === 225 &&
    g.board.every((n) => n === 0 || n === 1 || n === 2) &&
    (g.turn === 0 || g.turn === 1) &&
    ["playing", "finished"].includes(g.phase) &&
    (g.winnerId === null || g.players.includes(g.winnerId)) &&
    typeof g.result === "string" &&
    (g.lastMove === null ||
      (Number.isInteger(g.lastMove) && g.lastMove >= 0 && g.lastMove < 225))
  );
}
export interface DrawingSettings {
  rounds: number;
  drawSeconds: number;
  wordSeconds: number;
}
export const defaultDrawingSettings: DrawingSettings = {
  rounds: 3,
  drawSeconds: 60,
  wordSeconds: 20,
};
function isDrawingSettings(value: unknown): value is DrawingSettings {
  if (!value || typeof value !== "object") return false;
  const s = value as DrawingSettings;
  return (
    Number.isInteger(s.rounds) &&
    s.rounds >= 1 &&
    s.rounds <= 10 &&
    Number.isInteger(s.drawSeconds) &&
    s.drawSeconds >= 15 &&
    s.drawSeconds <= 180 &&
    Number.isInteger(s.wordSeconds) &&
    s.wordSeconds >= 5 &&
    s.wordSeconds <= 60
  );
}
export interface RoomMessage {
  id: string;
  playerId: string;
  text: string;
  sentAt: number;
}
export function isRoomMessage(value: unknown): value is RoomMessage {
  if (!value || typeof value !== "object") return false;
  const m = value as RoomMessage;
  return (
    typeof m.id === "string" &&
    typeof m.playerId === "string" &&
    typeof m.text === "string" &&
    m.text.length <= 200 &&
    Number.isFinite(m.sentAt)
  );
}
export interface PokerView {
  id: string;
  round: number;
  phase: "betting" | "reveal" | "finished";
  players: string[];
  gold: Record<string, number>;
  hands: Record<string, (number | null)[]>;
  folded: string[];
  contributed: Record<string, number>;
  bets: Record<string, number>;
  turnId: string;
  street: number;
  currentBet: number;
  raises: number;
  endsAt: number;
  result: string;
  winners: string[];
}
export interface GameRoom {
  poker?: PokerView | null;
  chat?: RoomMessage[];
  spectatorIds?: string[];
  drawingSettings?: DrawingSettings;
  gameType?: GameType;
  gomoku?: GomokuState | null;
  id: string;
  roomCode: string;
  name: string;
  hostId: string;
  maxPlayer: number;
  players: string[];
  status: "watting" | "playing";
  readyPlayerIds?: string[];
  game?: DrawingGame | null;
}
export type CreateRoomInput = { name: string; maxPlayers: number };
export type ConnectionStatus =
  "connecting" | "connected" | "reconnecting" | "closed";

export function isGameRoom(value: unknown): value is GameRoom {
  if (!value || typeof value !== "object") {
    return false;
  }

  const room = value as GameRoom;
  return (
    (room.chat === undefined ||
      (Array.isArray(room.chat) &&
        room.chat.length <= 100 &&
        room.chat.every(isRoomMessage))) &&
    typeof room.id === "string" &&
    room.id.length > 0 &&
    typeof room.roomCode === "string" &&
    /^[A-Z0-9]{6}$/.test(room.roomCode) &&
    typeof room.name === "string" &&
    room.name.trim().length > 0 &&
    typeof room.hostId === "string" &&
    room.hostId.length > 0 &&
    Number.isInteger(room.maxPlayer) &&
    room.maxPlayer >= 2 &&
    room.maxPlayer <= 16 &&
    (room.status === "watting" || room.status === "playing") &&
    Array.isArray(room.players) &&
    room.players.length <= 16 &&
    room.players.every((id) => typeof id === "string" && id.length > 0) &&
    new Set(room.players).size === room.players.length &&
    (room.spectatorIds === undefined ||
      (Array.isArray(room.spectatorIds) &&
        room.spectatorIds.every(
          (id) => typeof id === "string" && id.length > 0,
        ))) &&
    roomMembers(room).length <= 32 &&
    new Set(roomMembers(room)).size === roomMembers(room).length &&
    roomMembers(room).includes(room.hostId) &&
    (room.gameType !== "gomoku" || room.players.length <= 2) &&
    (room.readyPlayerIds === undefined ||
      (Array.isArray(room.readyPlayerIds) &&
        room.readyPlayerIds.every((id) => room.players.includes(id)) &&
        new Set(room.readyPlayerIds).size === room.readyPlayerIds.length)) &&
    (room.drawingSettings === undefined ||
      isDrawingSettings(room.drawingSettings)) &&
    (room.gameType === undefined ||
      room.gameType === "drawing" ||
      room.gameType === "gomoku" ||
      room.gameType === "poker") &&
    (room.gomoku == null || isGomoku(room.gomoku)) &&
    (room.game == null || isDrawingGame(room.game))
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
  return { name, maxPlayers: input.maxPlayers };
}

export function normalizeRoomCode(value: string): string {
  const roomCode = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
    throw new Error("방 코드는 영문·숫자 6자리로 입력해 주세요.");
  }
  return roomCode;
}

export function roomMembers(room: GameRoom) {
  return [...room.players, ...(room.spectatorIds ?? [])];
}
