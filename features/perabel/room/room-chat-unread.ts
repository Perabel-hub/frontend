import type { RoomMessage } from "@/features/perabel/shared/types";

export function createRoomChatUnread() {
  let roomCode: string | null = null;
  let count = 0;
  const seen = new Set<string>();
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => count,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    update(code: string | null, messages: readonly RoomMessage[], viewerId: string, reading: boolean) {
      const previous = count;
      if (code !== roomCode) {
        roomCode = code;
        seen.clear();
        count = 0;
        // Existing history is the baseline when entering a room.
        messages.forEach((message) => seen.add(message.id));
      }
      for (const message of messages) {
        if (!seen.has(message.id) && message.playerId !== viewerId && !reading) count = Math.min(99, count + 1);
        seen.add(message.id);
      }
      if (reading) count = 0;
      if (count !== previous) listeners.forEach((listener) => listener());
    },
  };
}
