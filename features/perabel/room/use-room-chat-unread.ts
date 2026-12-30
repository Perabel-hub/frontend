"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { GameClient } from "@/features/perabel/shared/room-socket";
import { createRoomChatUnread } from "@/features/perabel/room/room-chat-unread";

/** On a computer the chat is always on the page, unless it is one that can be closed there too. */
export function useRoomChatUnread(client: GameClient, chatOpen: boolean, closable = false) {
  const [unread] = useState(createRoomChatUnread);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 901px)");
    const sync = () => {
      const { room, viewerId } = client.getSnapshot();
      const reading = document.visibilityState === "visible" && (chatOpen || (!closable && desktop.matches));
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
  }, [client, chatOpen, closable, unread]);
  return useSyncExternalStore(unread.subscribe, unread.getSnapshot, () => 0);
}
