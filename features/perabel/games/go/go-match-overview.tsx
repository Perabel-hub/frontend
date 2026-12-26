"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { Target } from "lucide-react";
import { useState } from "react";
import { MatchPlayers } from "@/features/perabel/shared/match-players";
import { type BoardView, type GameRoom } from "@/features/perabel/shared/types";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { formatGomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-clock";

export function GoMatchOverview({ game, room, viewerId, ownName, connected, labels }: {game: BoardView; room: GameRoom; viewerId: string; ownName: string; connected: boolean; labels: string[]}) {
  return <GoOverviewClock key={`${game.serverNow ?? 0}:${game.pausedAt ?? 0}`} {...{game, room, viewerId, ownName, connected, labels}} />;
}
function GoOverviewClock({ game: g, room, viewerId, ownName, connected, labels }: {game: BoardView; room: GameRoom; viewerId: string; ownName: string; connected: boolean; labels: string[]}) {
  const t = useTranslation();
  const paused = Object.keys(room.disconnected ?? {}).length > 0;
  const [offset] = useState(() => g.serverNow === undefined ? 0 : g.serverNow - Date.now());
  const now = useGomokuNow(connected && !paused && g.phase !== "finished" && g.phase !== "setup") + offset;
  const seconds = g.turnSeconds ?? 0;
  const remaining = g.drawClock && seconds ? Math.min(seconds, Math.ceil(g.drawClock.remainingMs / 1000)) : g.endsAt ? Math.min(seconds, Math.max(0, Math.ceil((g.endsAt - (g.pausedAt ?? now)) / 1000))) : seconds;
  const last = g.moves.at(-1);
  const coordinate = (i: number) => `${"ABCDEFGHJKLMNOPQRST"[i % g.width]}${g.height - Math.floor(i / g.width)}`;
  const lastText = !last ? t("아직 없음") : last.pass ? t("패스") : last.to === undefined ? "—"
    : last.from !== undefined ? coordinate(last.to)
    : `${g.board[last.to] === "b" ? t("흑") : t("백")} ${coordinate(last.to)}`;
  const elapsed = Math.max(0, (g.finishedAt ?? g.pausedAt ?? now) - g.startedAt - (g.pausedDurationMs ?? 0));
  return <>
    <MatchPlayers game={g} {...{ room, viewerId, ownName, connected, labels, seconds, remaining }} />
    <div className="gm-board-footer">
      <div className="gm-move-count"><span>{t("진행 수")}</span><strong>{g.moves.length}<small>{t("수")}</small></strong></div>
      <div className="gm-last-move"><span><Target size={14} /> {t("마지막 착수")}</span><div className="gm-last-move-value"><strong aria-live="polite">{lastText}</strong></div></div>
      <div className="gm-elapsed"><span>{t("플레이 시간")}</span><time aria-label={t("플레이 시간")}>{formatGomokuElapsed(g.phase === "setup" ? 0 : elapsed)}</time></div>
    </div>
  </>;
}
