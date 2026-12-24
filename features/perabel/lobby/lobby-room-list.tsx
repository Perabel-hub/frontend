import { useTranslation } from "@/features/i18n/language-provider";
import Image from "next/image";
import { useClickGuard } from "@/features/perabel/shared/use-click-guard";
import Link from "next/link";
import { GAME_DETAILS } from "@/features/perabel/shared/game-catalog";
import {
  ArrowRight,
  Eye,
  Users,
  LockKeyhole,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { GameRoom } from "@/features/perabel/shared/types";

const gameDetails = GAME_DETAILS;

export function getLobbyRoom(room: GameRoom) {
  const game = gameDetails[room.gameType ?? "gomoku"];
  const players = room.players.length;
  const spectators = room.spectatorIds?.length ?? 0;
  const playerLimit = Math.min(game.playerLimit, room.maxPlayer);
  const full = players + spectators >= room.maxPlayer;
  const playing = room.status === "playing";
  const spectate = playing || players >= playerLimit;

  return {
    room,
    game,
    players,
    playerLimit,
    spectators,
    full,
    playing,
    spectate,
  };
}

export function LobbyRoomList({
  rooms,
  canEnter,
  currentRoomCode,
  authenticated = true,
}: {
  rooms: ReturnType<typeof getLobbyRoom>[];
  canEnter: boolean;
  currentRoomCode?: string;
  authenticated?: boolean;
}) {
  const t = useTranslation();
  const guard = useClickGuard();
  const reduced = useReducedMotion();

  return (
    <ul {...guard} className="pb-lobby-list" role="list">
      <AnimatePresence initial={false}>
        {rooms.map(
          ({
            room,
            game,
            players,
            playerLimit,
            spectators,
            full,
            playing,
            spectate,
          }) => {
            const current = currentRoomCode === room.roomCode;
            const canOpen = current || (canEnter && !currentRoomCode && !full);
            const label = current
              ? t("돌아가기")
              : spectate
                ? t("관전하기")
                : t("참가하기");
            const state = playing
              ? t("게임 중")
              : full
                ? t("인원 마감")
                : spectate
                  ? t("관전 가능")
                  : t("참가 가능");
            const type = room.gameType ?? "gomoku";

            return (
              <motion.li
                key={room.roomCode}
                className="pb-lobby-row"
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                data-current={current} data-spectate={spectate}
              >
                <span className="pb-lobby-game-icon" data-game={type} aria-hidden="true">
                  <Image src={`/textures/game-previews/${type}.webp`} alt="" width={64} height={64} unoptimized />
                </span>
                <div className="pb-lobby-room-details">
                  <h3 title={room.name}>
                    {room.hasPassword && (
                      <LockKeyhole size={13} aria-label={t("비밀번호 방")} />
                    )}
                    {room.name}
                  </h3>
                  <div className="pb-lobby-room-meta">
                    <span>{t(game.label)}</span>
                    <span className="pb-room-code">{room.roomCode}</span>
                    <span
                      className="pb-lobby-room-state"
                      data-state={playing ? "live" : full ? "full" : "open"}
                    >
                      {t(state)}
                    </span>
                  </div>
                </div>
                <div className="pb-lobby-occupancy">
                  <span>
                    <Users size={15} aria-hidden="true" />
                    <span>
                      <span className="sr-only">{t("참가 인원")} </span>
                      {players} / {playerLimit}{t("명")}
                    </span>
                  </span>
                  <span>
                    <Eye size={15} aria-hidden="true" />{t("관전")} {spectators}{t("명")}
                  </span>
                </div>
                {canOpen ? (
                  <Link
                    draggable={false}
                    className="pb-lobby-enter"
                    href={authenticated ? `/rooms/${encodeURIComponent(room.roomCode)}` : `/login?next=${encodeURIComponent(`/rooms/${room.roomCode}`)}`}
                    aria-label={`${room.name} · ${t(label)}`}
                  >
                    {t(label)} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="pb-lobby-unavailable">
                    {full
                      ? t("입장 마감")
                      : currentRoomCode
                        ? t("다른 방 참여 중")
                        : t("입장 대기")}
                  </span>
                )}
              </motion.li>
            );
          },
        )}
      </AnimatePresence>
    </ul>
  );
}
