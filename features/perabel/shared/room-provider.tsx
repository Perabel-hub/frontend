"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { roomDestination } from "@/features/perabel/shared/room-destination";
import { useRoomProfile, compactProfilePhoto } from "@/features/perabel/room/room-profile";
import { createGameClient, type GameClient, type GameSnapshot } from "@/features/perabel/shared/room-socket";

export const GameContext = createContext<GameClient | null>(null);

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
      <RoomProfileSync />
      <GameConnection>{children}</GameConnection>
    </GameContext.Provider>
  );
}

function RoomProfileSync() {
  const { room, viewerId, status, client } = useGameClient();
  const { profile } = useRoomProfile();
  const roomCode = room?.roomCode;
  useEffect(() => {
    if (!roomCode || !viewerId || status !== "connected") return;
    let cancelled = false;
    void compactProfilePhoto(profile.photo)
      .then((photo) => {
        if (!cancelled) return client.updateProfile({ name: profile.name, photo });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [roomCode, viewerId, status, client, profile.name, profile.photo]);
  return null;
}

export function GameConnection({ children }: { children: ReactNode }) {
  const { replaced, client, room, viewerId, status } = useGameClient();
  const pathname = usePathname();
  const router = useRouter();
  const destination = room ? roomDestination(room, viewerId) : null;
  useEffect(() => {
    if (!replaced && status === "connected" && destination && pathname !== destination) router.replace(destination);
  }, [replaced, status, destination, pathname, router]);
  if (replaced) {
    return (
      <main className="pb-connection-ended">
        <div role="alert">
          <span>PERABEL / CONNECTION</span>
          <h1>다른 기기에서 접속했어요</h1>
          <p>계정당 한 곳에서만 플레이할 수 있어 이 기기의 연결을 종료했습니다.</p>
          <button className="primary-button" onClick={client.reconnect}>
            이 기기에서 다시 접속
          </button>
          <small>다시 접속하면 다른 기기의 연결이 종료됩니다.</small>
        </div>
      </main>
    );
  }
  const reconnectingGomoku = room?.status === "playing" && room.gomoku?.phase === "playing" && destination === pathname;
  if ((status !== "connected" && !reconnectingGomoku) || (destination && pathname !== destination)) {
    return (
      <main className="pb-page">
        <div className="pb-panel pb-empty" role="status">
          <p>{status === "closed" ? "서버 연결이 끊어졌어요." : "참여 중인 방을 확인하고 있어요."}</p>
          {status === "closed" && (
            <button className="primary-button" onClick={client.reconnect}>
              다시 연결
            </button>
          )}
        </div>
      </main>
    );
  }
  return children;
}

/** Commands do not need a subscription to the changing room snapshot. */
export function useGameActions() {
  const client = useContext(GameContext);
  if (!client) {
    throw new Error("useGameClient requires GameProvider");
  }

  return client;
}

/** Select a primitive or an existing snapshot reference, rather than a new object. */
export function useGameSelector<T>(select: (snapshot: GameSnapshot) => T): T {
  const client = useGameActions();
  const getSnapshot = useCallback(() => select(client.getSnapshot()), [client, select]);
  const getServerSnapshot = useCallback(() => select(client.getServerSnapshot()), [client, select]);
  return useSyncExternalStore(client.subscribe, getSnapshot, getServerSnapshot);
}

export function useGameClient() {
  const client = useGameActions();
  const state = useSyncExternalStore(client.subscribe, client.getSnapshot, client.getServerSnapshot);
  return { ...state, client };
}

export function RoomEntry({ roomCode, children }: { roomCode: string; children: ReactNode }) {
  const { client, status, viewerId, room, pending } = useGameClient();
  const attempted = useRef("");
  useEffect(() => {
    const key = `${viewerId}:${roomCode}`;
    if (status !== "connected" || pending) return;
    if (room?.roomCode && room.roomCode !== roomCode) return;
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
