"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  RoomIdentity,
  RoomProfileMenu,
  useRoomProfile,
} from "@/features/perabel/room/room-profile";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import "@/features/perabel/room/room-lounge.css";
import "@/features/perabel/shared/perabel-header.css";

export function PerabelHeader({
  roomCode,
  onCopy,
  copyStatus,
  compact = false,
  roomName,
}: {
  compact?: boolean;
  roomName?: string;
  roomCode?: string;
  onCopy?: () => Promise<void>;
  copyStatus?: string;
}) {
  const { viewerId, room, client, status } = useGameClient();
  const router = useRouter();
  const leaving = useRef(false);
  const { profile, save } = useRoomProfile();
  const [notice, setNotice] = useState("");
  const [goingToLobby, setGoingToLobby] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function openLobby(event: MouseEvent<HTMLAnchorElement>) {
    if (!room) return;
    event.preventDefault();
    if (status !== "connected" || leaving.current) return;
    leaving.current = true;
    setGoingToLobby(true);
    try {
      await client.leave();
      router.push("/");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "방을 나가지 못했어요. 다시 시도해 주세요.");
    } finally {
      leaving.current = false;
      setGoingToLobby(false);
    }
  }
  async function copy() {
    if (onCopy) return onCopy();
    try {
      await navigator.clipboard.writeText(
        new URL(
          `/rooms/${encodeURIComponent(roomCode!)}`,
          window.location.origin,
        ).href,
      );
      setNotice("방 링크 복사됨");
    } catch {
      setNotice("복사 실패");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 2200);
  }
  return (
    <RoomIdentity value={{ viewerId, profile, profiles: room?.memberProfiles }}>
      <header
        className={`lounge-header perabel-header${compact ? " perabel-header-compact" : ""}`}
      >
        {compact && (
          <h1 className="perabel-game-title" title={roomName}>
            {roomName}
          </h1>
        )}
        {!compact && (
          <Link href="/" className="lounge-brand" aria-label={goingToLobby ? "방 선택으로 이동 중" : "PERABEL 방 선택"} aria-busy={goingToLobby} onClick={(event) => void openLobby(event)} aria-disabled={room ? goingToLobby || status !== "connected" : undefined}>
            <svg viewBox="0 0 44 46" fill="none" aria-hidden="true">
              <path
                d="M10 6h15c19 0 19 24 1 24H7"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="m10 29-3 12"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                opacity=".65"
              />
            </svg>
            {goingToLobby ? "이동 중" : "PERABEL"}
            {goingToLobby && <LoaderCircle size={15} className="perabel-navigation-spinner" aria-hidden="true" />}
          </Link>
        )}
        {roomCode ? (
          <div className="lounge-code">
            <button
              aria-label={`방 코드 ${roomCode}, 방 링크 복사`}
              onClick={() => void copy()}
            >
              <span>방 코드</span>
              <strong>{roomCode}</strong>
              <Copy size={21} />
            </button>
            <span role="status">{copyStatus ?? notice}</span>
          </div>
        ) : (
          <span className="perabel-header-title">방 찾기</span>
        )}
        <RoomProfileMenu profile={profile} save={save} viewerId={viewerId} />
      </header>
    </RoomIdentity>
  );
}
