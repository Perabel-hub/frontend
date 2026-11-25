"use client";

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createGameClient, type GameClient } from "./room-socket";

const GameContext = createContext<GameClient | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => createGameClient());
  useEffect(() => {
    client.start();
    window.addEventListener("pagehide", client.pageLeave);
    window.addEventListener("pageshow", client.pageResume);
    return () => {
      window.removeEventListener("pagehide", client.pageLeave);
      window.removeEventListener("pageshow", client.pageResume);
      client.stop();
    };
  }, [client]);
  return (
    <GameContext.Provider value={client}>
      <GameConnection>{children}</GameConnection>
    </GameContext.Provider>
  );
}

function GameConnection({ children }: { children: ReactNode }) {
  const { replaced, client } = useGameClient();
  if (replaced) {
    return (
      <main className="pb-connection-ended">
        <div role="alert">
          <span>PERABEL / CONNECTION</span>
          <h1>다른 기기에서 접속했어요</h1>
          <p>
            계정당 한 곳에서만 플레이할 수 있어 이 기기의 연결을 종료했습니다.
          </p>
          <button className="primary-button" onClick={client.reconnect}>
            이 기기에서 다시 접속
          </button>
          <small>다시 접속하면 다른 기기의 연결이 종료됩니다.</small>
        </div>
      </main>
    );
  }
  return children;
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
