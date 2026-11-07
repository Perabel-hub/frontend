"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createGameClient, type GameClient } from "./room-socket";

const GameContext = createContext<GameClient | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => createGameClient());
  useEffect(() => {
    client.start();
    window.addEventListener("pagehide", client.pageLeave);
    return () => {
      window.removeEventListener("pagehide", client.pageLeave);
      client.stop();
    };
  }, [client]);
  return <GameContext.Provider value={client}>{children}</GameContext.Provider>;
}

export function useGameClient() {
  const client = useContext(GameContext);
  if (!client) {
    throw new Error("useGameClient requires GameProvider");
  }

  const state = useSyncExternalStore(client.subscribe, client.getSnapshot, client.getServerSnapshot);
  return { ...state, client };
}

export function RoomEntry({ roomCode, children }: { roomCode: string; children: ReactNode }) {
  const { client, status, viewerId, room, pending } = useGameClient();
  const attempted = useRef("");
  useEffect(() => {
    const key = `${viewerId}:${roomCode}`;
    if (status !== "connected" || pending) return;
    if (room?.roomCode === roomCode) {
      attempted.current = key;
      return;
    }
    if (attempted.current === key) return;
    attempted.current = key;
    void client.join(roomCode).catch(() => {});
  }, [client, status, viewerId, roomCode, room?.roomCode, pending]);
  return children;
}
