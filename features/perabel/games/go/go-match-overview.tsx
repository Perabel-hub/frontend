"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { Target } from "lucide-react";
import { useEffect, useState } from "react";
import type { Desk } from "@/features/perabel/games/table/desk";
import { chessEnding } from "@/features/perabel/games/chess/chess-config";
import { timeTone } from "@/features/perabel/games/gomoku/gomoku-desk";
import { formatGomokuClock } from "@/features/perabel/games/gomoku/gomoku-format";
import { matchTurn, MatchPlayers, playerTally } from "@/features/perabel/shared/match-players";
import { matchPaused, memberName, type BoardView, type GameRoom } from "@/features/perabel/shared/types";
import { useRoomProfile } from "@/features/perabel/room/room-profile";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { formatGomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-clock";

const tones: Record<BoardView["type"], [string, string]> = { go: ["b", "w"], othello: ["b", "w"], chess: ["w", "b"], janggi: ["#267247", "#ae473d"] };
/** How the piece that moved is written in the notebook. Janggi has its own letters under "j". */
const noteLetters: Record<string, string> = {
  K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟", k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
  jK: "楚", jA: "士", jE: "象", jN: "馬", jR: "車", jC: "包", jP: "卒", jk: "漢", ja: "士", je: "象", jn: "馬", jr: "車", jc: "砲", jp: "兵",
};
type Props = { game: BoardView; room: GameRoom; viewerId: string; connected: boolean; labels: string[]; flipped: boolean; desk: Desk; /** Stands for a moment where the turn is told, above whose turn it is. */ turnNote?: string };

/** The players and the last move of a board game, in the page and on the 3D table. */
export function GoMatchOverview(props: Props) {
  return <GoOverviewClock key={`${props.game.serverNow ?? 0}:${props.game.pausedAt ?? 0}`} {...props} />;
}
function GoOverviewClock({ game: g, room, viewerId, connected, labels, flipped, desk, turnNote }: Props) {
  const t = useTranslation();
  const { profile } = useRoomProfile(), ownName = profile.name;
  const paused = matchPaused(room);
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
  const turn = matchTurn({ game: g, room, viewerId, connected }), running = playing && connected && !paused;
  const spot = (i: number): [number, number] => { const at = flipped ? g.board.length - 1 - i : i; return [at % g.width, Math.floor(at / g.width)]; };
  const mover = last?.to === undefined ? "" : g.board[last.to];
  useEffect(() => {
    desk.put({
      title: room.name,
      players: g.players.map((id, i) => ({
        name: memberName(room, id, viewerId, ownName),
        photo: (id === viewerId ? profile.photo : room.memberProfiles?.[id]?.photo) ?? "",
        tone: tones[g.type][i], side: [t(labels[i]), playerTally(g, i, t)].filter(Boolean).join(" · "),
        value: "", active: running && g.turnId === id,
      })),
      turn: {
        text: turnNote ?? t(turn.text),
        time: turnNote ? t(turn.text) : playing ? seconds ? formatGomokuClock(remaining) : "∞" : "",
        left: playing && seconds ? remaining / seconds : 1,
        mine: running && g.turnId === viewerId, urgent: running && seconds > 0 && remaining <= 10,
        // Chess lets the colour of the time change little by little, and its ring goes out when the time has decided the match.
        ...(g.type === "chess" && seconds ? { tone: timeTone(playing ? remaining : Infinity), ...(chessEnding(g) === "timeout" ? { left: 0, spent: true } : {}) } : {}),
      },
      clock: { label: t("플레이 시간"), text: took },
      counter: { label: t("진행 수"), text: String(g.moves.length) },
      note: {
        label: t("마지막 착수"), text: lastText, lines: [],
        board: {
          width: g.width, height: g.height, squares: g.type === "chess" || g.type === "othello",
          ...(g.type === "go" ? {} : { look: g.type }), ...(mover && (g.type === "chess" || g.type === "janggi") ? { piece: noteLetters[g.type === "janggi" ? `j${mover}` : mover] } : {}),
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
