import Link from "next/link";
import {
  ArrowRight,
  Eye,
  Spade,
  Users,
  Grid3X3,
  LockKeyhole,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { GameRoom, GameType } from "../shared/types";

const gameDetails = {
  gomoku: { label: "오목", icon: Grid3X3, tone: "green", playerLimit: 2 },
  poker: { label: "7홀덤", icon: Spade, tone: "amber", playerLimit: 7 },
} satisfies Record<
  GameType,
  { label: string; icon: typeof Spade; tone: string; playerLimit: number }
>;

export function getLobbyRoom(room: GameRoom) {
  const game = gameDetails[room.gameType ?? "poker"];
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
}: {
  rooms: ReturnType<typeof getLobbyRoom>[];
  canEnter: boolean;
  currentRoomCode?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <ul className="pb-lobby-list" role="list">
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
            const canOpen =
              current || (canEnter && !currentRoomCode && !full && !playing);
            const label = current
              ? "돌아가기"
              : spectate
                ? "관전하기"
                : "참가하기";
            const state = playing
              ? "게임 중"
              : full
                ? "인원 마감"
                : spectate
                  ? "관전 가능"
                  : "참가 가능";
            const GameIcon = game.icon;

            return (
              <motion.li
                key={room.roomCode}
                className="pb-lobby-row"
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                whileHover={reduced ? undefined : { x: 4 }}
              >
                <span className="pb-lobby-game-icon" data-tone={game.tone}>
                  <GameIcon size={21} aria-hidden="true" />
                </span>
                <div className="pb-lobby-room-details">
                  <h3>
                    {room.hasPassword && (
                      <LockKeyhole size={13} aria-label="비밀번호 방" />
                    )}
                    {room.name}
                  </h3>
                  <div className="pb-lobby-room-meta">
                    <span>{game.label}</span>
                    <span
                      className="pb-lobby-room-state"
                      data-state={playing ? "live" : full ? "full" : "open"}
                    >
                      {state}
                    </span>
                  </div>
                </div>
                <div className="pb-lobby-occupancy">
                  <span>
                    <Users size={15} aria-hidden="true" />
                    <span>
                      <span className="sr-only">참가 인원 </span>
                      {players} / {playerLimit}명
                    </span>
                  </span>
                  <span>
                    <Eye size={15} aria-hidden="true" />
                    관전 {spectators}명
                  </span>
                </div>
                {canOpen ? (
                  <Link
                    className="pb-lobby-enter"
                    href={`/rooms/${encodeURIComponent(room.roomCode)}`}
                    aria-label={`${room.name} · ${label}`}
                  >
                    {label} <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="pb-lobby-unavailable">
                    {playing
                      ? "게임 중 · 입장 불가"
                      : full
                        ? "입장 마감"
                        : currentRoomCode
                          ? "다른 방 참여 중"
                          : "입장 대기"}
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
