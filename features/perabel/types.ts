// Keep the server's spelling and singular maxPlayer field at the boundary.
export interface GameRoom {
  id: string;
  roomCode: string;
  name: string;
  hostId: string;
  maxPlayer: number;
  players: string[];
  status: "watting" | "playing";
}
export type CreateRoomInput = { name: string; maxPlayers: number };
export type ConnectionStatus = "connecting" | "connected" | "reconnecting" | "closed";

export function isGameRoom(value: unknown): value is GameRoom {
  if (!value || typeof value !== "object") {
    return false;
  }

  const room = value as GameRoom;
  return (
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
    room.players.length > 0 &&
    room.players.length <= room.maxPlayer &&
    room.players.every((id) => typeof id === "string" && id.length > 0) &&
    new Set(room.players).size === room.players.length &&
    room.players.includes(room.hostId)
  );
}

export function isRoomList(value: unknown): value is GameRoom[] {
  return Array.isArray(value) && value.every(isGameRoom) && new Set(value.map((room) => room.roomCode)).size === value.length;
}

export function validateRoomInput(input: CreateRoomInput): CreateRoomInput {
  const name = input.name.trim();
  if (!name || name.length > 20) {
    throw new Error("방 이름은 1~20자로 입력해 주세요.");
  }
  if (!Number.isInteger(input.maxPlayers) || input.maxPlayers < 2 || input.maxPlayers > 16) {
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
