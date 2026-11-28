"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { GameClient } from "@/features/perabel/shared/room-socket";
import { createRoomChatUnread } from "@/features/perabel/room/room-chat-unread";

export function useRoomChatUnread(client: GameClient, chatOpen: boolean) {
  const [unread] = useState(createRoomChatUnread);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 901px)");
    const sync = () => {
      const { room, viewerId } = client.getSnapshot();
      const reading = document.visibilityState === "visible" && (desktop.matches || chatOpen);
      unread.update(room?.roomCode ?? null, room?.chat ?? [], viewerId, reading);
    };
    const unsubscribe = client.subscribe(sync);
    desktop.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      unsubscribe();
      desktop.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [client, chatOpen, unread]);
  return useSyncExternalStore(unread.subscribe, unread.getSnapshot, () => 0);
}
