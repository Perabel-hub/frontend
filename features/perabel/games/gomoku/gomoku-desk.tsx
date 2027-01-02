"use client";
import { memo, useEffect, useState } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Desk } from "@/features/perabel/games/table/desk";
import { formatGomokuElapsed, gomokuClockOffset, gomokuElapsedMs, gomokuRemainingSeconds } from "@/features/perabel/games/gomoku/gomoku-clock";
import { formatGomokuClock, gomokuCoordinate } from "@/features/perabel/games/gomoku/gomoku-format";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import type { GomokuSound } from "@/features/perabel/games/gomoku/gomoku-sound";
import { gomokuEnding } from "@/features/perabel/games/gomoku/gomoku-timing";
import { matchTurn } from "@/features/perabel/shared/match-players";
import type { RoomProfile } from "@/features/perabel/room/room-profile";
import { matchPaused, memberName, type GameRoom, type GomokuView } from "@/features/perabel/shared/types";

type Props = { desk: Desk; room: GameRoom; game: GomokuView; viewerId: string; profile: RoomProfile; sound: GomokuSound; connected: boolean };

/** The time that is left: warm gold, then orange and at last a calm red. */
const TONES = [[20, 0xe0a23a], [10, 0xdd7f2b], [0, 0xb83a22]] as const;
export function timeTone(left: number) {
  const k = TONES.findIndex(([from]) => left >= from), [low, tone] = TONES[k < 0 ? 2 : k], [high, before] = TONES[Math.max(0, k - 1)], u = high > low ? Math.min(1, (left - low) / (high - low)) : 1;
  const mixed = [16, 8, 0].map((shift) => Math.round((tone >> shift & 255) * (1 - u) + (before >> shift & 255) * u));
  return `#${mixed.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

/** Writes the room, the players and the last move of a match onto the 3D table. It shows nothing in the page itself. */
export const GomokuDesk = memo(function GomokuDesk({ desk, room, game, viewerId, profile, sound, connected }: Props) {
  const t = useTranslation();
  const paused = !connected || matchPaused(room);
  const playing = game.phase === "playing", seconds = game.turnSeconds ?? room.gomokuTurnSeconds ?? 60;
  const now = useGomokuNow(playing && !paused && game.pausedAt == null);
  const [received, setReceived] = useState({ at: game.serverNow, offset: gomokuClockOffset(game, now) });
  if (received.at !== game.serverNow) setReceived({ at: game.serverNow, offset: gomokuClockOffset(game, Date.now()) });
  const remaining = gomokuRemainingSeconds(game, seconds, now), elapsed = gomokuElapsedMs(game, now + received.offset);
  const last = game.moves.at(-1), size = game.size ?? 15, stones = [t("흑"), t("백")];
  const turn = matchTurn({ game, room, viewerId, connected }), running = playing && !paused, over = gomokuEnding(game);
  const ticking = running && game.turnId === viewerId && seconds > 0 && remaining > 0 && remaining <= 5 ? remaining : 0;
  // Each of the last seconds is heard once, just when the server's clock shows it.
  useEffect(() => { if (ticking) sound.tick(ticking); }, [ticking, sound]);
  useEffect(() => {
    desk.put({
      title: room.name,
      players: game.players.map((id, i) => ({
        name: memberName(room, id, viewerId, profile.name),
        photo: (id === viewerId ? profile.photo : room.memberProfiles?.[id]?.photo) ?? "",
        tone: "bw"[i], side: stones[i], value: "", active: running && game.turnId === id,
      })),
      turn: {
        // The winner reads that they won, the other one that they lost, and a guest which colour did.
        text: game.winnerId ? t(game.winnerId === viewerId ? "승리" : game.players.includes(viewerId) ? "패배" : game.winnerId === game.players[0] ? "흑 승리" : "백 승리") : t(turn.text),
        time: playing ? seconds ? formatGomokuClock(remaining) : "∞" : "",
        left: playing && seconds ? remaining / seconds : over === "timeout" ? 0 : 1,
        mine: running && game.turnId === viewerId, urgent: running && seconds > 0 && remaining <= 10,
        tone: playing && seconds ? timeTone(remaining) : timeTone(Infinity), spent: over === "timeout",
      },
      clock: { label: t("플레이 시간"), text: elapsed === null ? "–" : formatGomokuElapsed(elapsed) },
      counter: { label: t("진행 수"), text: String(game.moves.length) },
      note: {
        label: t("마지막 착수"), lines: [],
        text: last ? `${stones[last.stone - 1]} ${gomokuCoordinate(last.x, last.y, size)}` : t("아직 없음"),
        board: { width: size, height: size, squares: false, tone: last ? "bw"[last.stone - 1] : "", at: last ? [last.x, last.y] : null, from: null },
      },
    });
  });
  return null;
});
