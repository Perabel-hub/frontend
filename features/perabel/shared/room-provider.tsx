"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { roomDestination } from "@/features/perabel/shared/room-destination";
import { useRoomProfile } from "@/features/perabel/room/room-profile";
import { localizeRoom } from "@/features/perabel/shared/localize-room";
import { createGameClient, type GameClient, type GameSnapshot } from "@/features/perabel/shared/room-socket";
import { useAuthSession } from '@/features/auth/use-auth-session';
import { EntranceContext, RoomEntrance, useRoomEntrance } from "@/features/perabel/room/room-entrance";
import { WarningDialog } from "@/features/perabel/shared/game-dialog";

export const GameContext = createContext<GameClient | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const { authenticated, ready } = useAuthSession();
  const [client] = useState(() => createGameClient(undefined, false));
  useEffect(() => {
    if (!ready) return;
    client.setAuthenticated(authenticated);
    client.start();
    window.addEventListener("pagehide", client.pageLeave);
    window.addEventListener("pageshow", client.pageResume);
    return () => {
      window.removeEventListener("pagehide", client.pageLeave);
      window.removeEventListener("pageshow", client.pageResume);
      client.stop();
    };
  }, [client, ready, authenticated]);
  return (
    <GameContext.Provider value={client}>
      <RoomProfileSync />
      <GameConnection>{children}</GameConnection>
      <GameWarnings />
    </GameContext.Provider>
  );
}

/** Pages that work without the game server, so its connection never interrupts them. */
const standalonePage = (pathname: string) => pathname === "/admin" || /^\/(?:solo|simulation)(?:\/|$)/.test(pathname);

function GameWarnings() {
  const { error, errorVersion } = useGameClient();
  const pathname = usePathname();
  if (!error || standalonePage(pathname)) return null;
  return <WarningDialog key={errorVersion ?? error} message={error} />;
}

function RoomProfileSync() {
  const { room, viewerId, status, client } = useGameClient();
  const { profile: { name, photo } } = useRoomProfile();
  const roomCode = room?.roomCode;
  useEffect(() => {
    if (!roomCode || !viewerId || status !== "connected") return;
    void client.updateProfile({ name, photo }).catch(() => {});
  }, [roomCode, viewerId, status, client, name, photo]);
  return null;
}

export function GameConnection({ children }: { children: ReactNode }) {
  const t = useTranslation();
  const { replaced, client, room, viewerId, status, guest, maintenanceMode, maintenanceRedirect, goneRoom } = useGameClient();
  const pathname = usePathname();
  const router = useRouter();
  const destination = room ? roomDestination(room, viewerId) : null;
  const standalone = standalonePage(pathname);
  const roomPath = /^\/(?:perabel\/)?rooms\//.test(pathname) || /^\/perabel\/[A-Z0-9]{6}$/i.test(pathname);
  const roomGone = !!goneRoom && pathname.toUpperCase().split("/").includes(goneRoom);
  const sendToLobby = roomPath && !room && (roomGone || maintenanceRedirect || maintenanceMode === 'maintenance' || (maintenanceMode === 'draining' && status === 'connected'));
  const entrance = useRoomEntrance(!room || !destination || !roomPath ? "none" : destination.endsWith("/game") ? "game" : "lounge", useReducedMotion() ?? false,
    // While someone is away, the page itself says so.
    !!room?.loading && !Object.keys(room.disconnected ?? {}).length);
  const gameId = room?.gomoku?.id ?? room?.boardGame?.id ?? room?.tableGame?.id;
  const reports = entrance.loaded && status === "connected" && !!room?.loading?.playerIds.includes(viewerId);
  useEffect(() => {
    // Without an answer the match starts by itself after a while.
    if (reports && gameId) void client.gameLoaded(gameId).catch(() => {});
  }, [reports, gameId, client]);
  const closing = entrance.phase === "closing";
  useEffect(() => {
    // The doors close over the waiting room first; its page is replaced behind them.
    if (closing && destination) router.prefetch(destination);
    else if (sendToLobby) router.replace('/perabel/lobby', { scroll: false });
    else if (!standalone && !replaced && status === "connected" && destination && pathname !== destination) router.replace(destination, { scroll: false });
  }, [replaced, status, destination, pathname, router, standalone, sendToLobby, closing]);
  if (standalone || guest) return children;
  if (replaced) {
    return (
      <main className="pb-connection-ended">
        <div role="alert">
          <span>PERABEL / CONNECTION</span>
          <h1>{t("다른 기기에서 접속했어요")}</h1>
          <p>{t("계정당 한 곳에서만 플레이할 수 있어 이 기기의 연결을 종료했습니다.")}</p>
          <button className="primary-button" onClick={client.reconnect}>
            {t("이 기기에서 다시 접속")}
          </button>
          <small>{t("다시 접속하면 다른 기기의 연결이 종료됩니다.")}</small>
        </div>
      </main>
    );
  }
  const preservingRoom = !!room && destination === pathname;
  // Keep the current page mounted while membership is checked or navigation
  // is pending. The effect above redirects only after a room is recovered.
  if (status === "closed" && !preservingRoom) {
    return (
      <main className="pb-page">
        <div className="pb-panel pb-empty" role="status">
          <p>{status === "closed" ? t("서버 연결이 끊어졌어요.") : t("참여 중인 방을 확인하고 있어요.")}</p>
          {status === "closed" && (
            <button className="primary-button" onClick={client.reconnect}>{t("다시 연결")}
            </button>
          )}
        </div>
      </main>
    );
  }
  return (
    <EntranceContext value={entrance}>
      {children}
      {room && entrance.phase && <RoomEntrance room={room} viewerId={viewerId} phase={entrance.phase} />}
    </EntranceContext>
  );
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
  const t = useTranslation();
  return { ...state, room: state.room && localizeRoom(state.room, t), client };
}

export function RoomEntry({ roomCode, children }: { roomCode: string; children: ReactNode }) {
  const { client, status, viewerId, room, pending, guest, maintenanceMode, goneRoom } = useGameClient();
  const attempted = useRef("");
  useEffect(() => {
    // Activity preserves refs when a route is hidden, but restarts its effects
    // on return. A new visit must be allowed to send room:join again.
    attempted.current = "";
  }, [client, roomCode]);
  useEffect(() => {
    const key = `${viewerId}:${roomCode}`;
    // Read the live pending flag too: Strict Mode can replay this effect with
    // the render snapshot captured before the first join started.
    if (guest || status !== "connected" || pending || client.getSnapshot().pending || maintenanceMode === "draining" || maintenanceMode === "maintenance") return;
    if (goneRoom === roomCode || (room?.roomCode && room.roomCode !== roomCode)) return;
    if (room?.roomCode === roomCode) {
      attempted.current = key;
      return;
    }
    if (attempted.current === key) return;
    attempted.current = key;
    void client.join(roomCode).catch(() => {});
  }, [client, status, viewerId, roomCode, room?.roomCode, pending, guest, maintenanceMode, goneRoom]);
  return children;
}
