"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { Target } from "lucide-react";
import { useEffect, useState } from "react";
import type { Desk } from "@/features/perabel/games/table/desk";
import { formatGomokuClock } from "@/features/perabel/games/gomoku/gomoku-format";
import { matchStatus, MatchPlayers, playerTally } from "@/features/perabel/shared/match-players";
import { memberName, type BoardView, type GameRoom } from "@/features/perabel/shared/types";
import { useRoomProfile } from "@/features/perabel/room/room-profile";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { formatGomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-clock";

const tones: Record<BoardView["type"], [string, string]> = { go: ["b", "w"], othello: ["b", "w"], chess: ["w", "b"], janggi: ["#267247", "#ae473d"] };
type Props = { game: BoardView; room: GameRoom; viewerId: string; connected: boolean; labels: string[]; flipped: boolean; desk: Desk };

/** The players and the last move of a board game, in the page and on the 3D table. */
export function GoMatchOverview(props: Props) {
  return <GoOverviewClock key={`${props.game.serverNow ?? 0}:${props.game.pausedAt ?? 0}`} {...props} />;
}
function GoOverviewClock({ game: g, room, viewerId, connected, labels, flipped, desk }: Props) {
  const t = useTranslation();
  const { profile } = useRoomProfile(), ownName = profile.name;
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
  const playing = g.phase === "playing", took = formatGomokuElapsed(g.phase === "setup" ? 0 : elapsed);
  const spot = (i: number): [number, number] => { const at = flipped ? g.board.length - 1 - i : i; return [at % g.width, Math.floor(at / g.width)]; };
  const mover = last?.to === undefined ? "" : g.board[last.to];
  useEffect(() => {
    desk.put({
      title: room.name,
      players: g.players.map((id, i) => {
        const turn = g.turnId === id, active = playing && connected && !paused && turn, time = turn ? remaining : seconds, tally = playerTally(g, i, t);
        return {
          name: memberName(room, id, viewerId, ownName),
          photo: (id === viewerId ? profile.photo : room.memberProfiles?.[id]?.photo) ?? "",
          tone: tones[g.type][i], side: [t(labels[i]), tally].filter(Boolean).join(" · "),
          status: t(matchStatus({ game: g, room, viewerId, connected }, id)),
          value: playing ? seconds ? formatGomokuClock(time) : "∞" : "",
          left: playing && seconds ? time / seconds : null,
          active, urgent: active && seconds > 0 && time <= 10,
        };
      }),
      clock: { label: t("플레이 시간"), text: took, seconds: g.phase === "setup" ? 0 : Math.floor(elapsed / 1000) },
      counter: { label: t("진행 수"), text: String(g.moves.length), flips: true },
      note: {
        label: t("마지막 착수"), text: lastText, lines: [],
        board: {
          width: g.width, height: g.height, squares: g.type === "chess" || g.type === "othello",
          tone: tones[g.type][g.type === "go" || g.type === "othello" ? Number(mover === "w") : Number(mover !== mover.toUpperCase())],
          at: last?.to === undefined ? null : spot(last.to), from: last?.from === undefined ? null : spot(last.from),
        },
      },
    });
  });
  return <>
    <MatchPlayers game={g} {...{ room, viewerId, ownName, connected, labels, seconds, remaining }} />
    <div className="gm-board-footer">
      <div className="gm-move-count"><span>{t("진행 수")}</span><strong>{g.moves.length}<small>{t("수")}</small></strong></div>
      <div className="gm-last-move"><span><Target size={14} /> {t("마지막 착수")}</span><div className="gm-last-move-value"><strong aria-live="polite">{lastText}</strong></div></div>
      <div className="gm-elapsed"><span>{t("플레이 시간")}</span><time aria-label={t("플레이 시간")}>{took}</time></div>
    </div>
  </>;
}
