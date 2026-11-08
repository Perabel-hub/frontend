// Keep the server's spelling and singular maxPlayer field at the boundary.
export type GameType = "poker";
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
    (p.minRaise === undefined || (Number.isSafeInteger(p.minRaise) && p.minRaise > 0)) &&
    (p.canRaise === undefined || typeof p.canRaise === "boolean") &&
    (p.pots === undefined || (Array.isArray(p.pots) && p.pots.every((pot) =>
      pot && amount(pot.amount) && pot.amount > 0 && ids(pot.eligibleIds) &&
      pot.eligibleIds.every((id) => p.players.includes(id)) && ids(pot.winnerIds) &&
      pot.winnerIds.every((id) => pot.eligibleIds.includes(id)) && balances(pot.awards) &&
      typeof pot.refund === "boolean"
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
export interface GameRoom {
  poker?: PokerView | null;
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
    room.players.length <= 7 &&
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
    (room.readyPlayerIds === undefined ||
      (Array.isArray(room.readyPlayerIds) &&
        room.readyPlayerIds.every((id) => room.players.includes(id)) &&
        new Set(room.readyPlayerIds).size === room.readyPlayerIds.length)) &&
    (room.gameType === undefined || room.gameType === "poker") &&
    (room.poker == null || isPokerView(room.poker))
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
