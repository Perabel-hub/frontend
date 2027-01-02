"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import Link from "next/link";
import { Brand } from "@/components/brand/brand";
import { useRouter } from "next/navigation";
import { Copy, UserRound } from "lucide-react";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  RoomIdentity,
  RoomProfileMenu,
  useRoomProfile,
} from "@/features/perabel/room/room-profile";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { useTuckedHeader } from "@/features/perabel/shared/use-tucked-header";
import "@/features/perabel/room/room-lounge.css";
import "@/features/perabel/shared/perabel-header.css";

export function PerabelHeader({
  roomCode,
  onCopy,
  copyStatus,
  compact = false,
  tucked = false,
  roomName,
}: {
  compact?: boolean;
  /** Hidden above the window until the mouse comes to its upper edge, for the pages of a game. */
  tucked?: boolean;
  roomName?: string;
  roomCode?: string;
  onCopy?: () => Promise<void>;
  copyStatus?: string;
}) {
  const t = useTranslation();
  const { viewerId, room, client, status } = useGameClient();
  const { authenticated } = useAuthSession();
  const router = useRouter();
  const header = useRef<HTMLElement>(null);
  useTuckedHeader(header, tucked);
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
      setNotice(
        cause instanceof Error
          ? cause.message
          : "방을 나가지 못했어요. 다시 시도해 주세요.",
      );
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
        ref={header}
        data-tucked={tucked || undefined}
        className={`lounge-header perabel-header${compact ? " perabel-header-compact" : ""}`}
      >
        {compact && (
          <h1 className="perabel-game-title" title={roomName}>
            {roomName}
          </h1>
        )}
        {!compact && (
          <Brand
            className="lounge-brand"
            aria-label={t("PERABEL 방목록")}
            onClick={(event) => void openLobby(event)}
            aria-disabled={
              room ? goingToLobby || status !== "connected" : undefined
            }
          />
        )}
        {roomCode && (
          <div className="lounge-code">
            <button
              aria-label={`${t("방 코드")} ${roomCode}, ${t("방 링크 복사")}`}
              onClick={() => void copy()}
            >
              <span>{t("방 코드")}</span>
              <strong>{roomCode}</strong>
              <Copy size={21} />
            </button>
            <span role="status">{copyStatus ?? t(notice)}</span>
          </div>
        )}
        {authenticated ? (
          <RoomProfileMenu profile={profile} save={save} viewerId={viewerId} />
        ) : (
          <Link href="/login?next=%2F" className="perabel-login">
            <UserRound size={18} aria-hidden="true" />{t("유저 로그인")}
          </Link>
        )}
      </header>
    </RoomIdentity>
  );
}
