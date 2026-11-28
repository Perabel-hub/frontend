import type { GameRoom } from "@/features/perabel/shared/types";

// Room membership from the server is the source of truth after reconnecting.
export function roomDestination(room: GameRoom, viewerId: string) {
  const path = `/rooms/${encodeURIComponent(room.roomCode)}`;
  const returned = room.returnedIds?.includes(viewerId) ?? false;
  return room.status === "playing" && !returned ? `${path}/game` : path;
}
