"use client";
import { memo, useEffect, useState } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Desk } from "@/features/perabel/games/table/desk";
import { formatGomokuElapsed, gomokuClockOffset, gomokuElapsedMs, gomokuRemainingSeconds } from "@/features/perabel/games/gomoku/gomoku-clock";
import { formatGomokuClock, gomokuCoordinate } from "@/features/perabel/games/gomoku/gomoku-format";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { matchTurn } from "@/features/perabel/shared/match-players";
import type { RoomProfile } from "@/features/perabel/room/room-profile";
import { memberName, type GameRoom, type GomokuView } from "@/features/perabel/shared/types";

type Props = { desk: Desk; room: GameRoom; game: GomokuView; viewerId: string; profile: RoomProfile; connected: boolean };

/** Writes the room, the players and the last move of a match onto the 3D table. It shows nothing in the page itself. */
export const GomokuDesk = memo(function GomokuDesk({ desk, room, game, viewerId, profile, connected }: Props) {
  const t = useTranslation();
  const paused = !connected || Object.keys(room.disconnected ?? {}).length > 0;
  const playing = game.phase === "playing", seconds = game.turnSeconds ?? room.gomokuTurnSeconds ?? 60;
  const now = useGomokuNow(playing && !paused && game.pausedAt == null);
  const [received, setReceived] = useState({ at: game.serverNow, offset: gomokuClockOffset(game, now) });
  if (received.at !== game.serverNow) setReceived({ at: game.serverNow, offset: gomokuClockOffset(game, Date.now()) });
  const remaining = gomokuRemainingSeconds(game, seconds, now), elapsed = gomokuElapsedMs(game, now + received.offset);
  const last = game.moves.at(-1), size = game.size ?? 15, stones = [t("흑"), t("백")];
  const turn = matchTurn({ game, room, viewerId, connected }), running = playing && !paused;
  useEffect(() => {
    desk.put({
      title: room.name,
      players: game.players.map((id, i) => ({
        name: memberName(room, id, viewerId, profile.name),
        photo: (id === viewerId ? profile.photo : room.memberProfiles?.[id]?.photo) ?? "",
        tone: "bw"[i], side: stones[i], value: "", active: running && game.turnId === id,
      })),
      turn: {
        text: t(turn.text), who: turn.id ? memberName(room, turn.id, viewerId, profile.name) : "",
        time: playing ? seconds ? formatGomokuClock(remaining) : "∞" : "",
        left: playing && seconds ? remaining / seconds : 1,
        mine: running && game.turnId === viewerId, urgent: running && seconds > 0 && remaining <= 10,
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
