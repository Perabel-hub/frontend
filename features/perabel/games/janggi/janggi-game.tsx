"use client";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { findThreat } from "@/features/perabel/games/board/threats";
import { useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { usePieceMoves } from "@/features/perabel/games/board/use-piece-moves";
import { calmTiming, FAST, mateTiming } from "@/features/perabel/games/janggi/janggi-config";
import { useCalm, useJanggiSettings } from "@/features/perabel/games/janggi/janggi-settings";
import { JanggiSetup } from "@/features/perabel/games/janggi/janggi-setup";
import { janggiEnding, type JanggiEnding, type JanggiState } from "@/features/perabel/games/janggi/janggi-state";
import { JanggiTable } from "@/features/perabel/games/janggi/janggi-table";
import { useJanggiSound } from "@/features/perabel/games/janggi/sound/use-janggi-sound";
import { useJanggiLow } from "@/features/perabel/games/janggi/use-janggi-low";
import { BottomBar } from "@/features/perabel/shared/bottom-bar";

const janggiNames: Record<string, string> = {
  k: "왕",
  a: "사",
  e: "상",
  n: "마",
  r: "차",
  c: "포",
  p: "졸",
};
/** When the result comes, from the last move on. The move itself is shown first. */
const resultAfter: Record<JanggiEnding, number> = { mate: mateTiming.result + 900, resign: calmTiming.resign, timeout: calmTiming.timeout, draw: calmTiming.draw };

export function JanggiGame(props: BoardGameProps) {
  const t = useTranslation(), match = useBoardMatch(props), settings = useJanggiSettings(), calm = useCalm(), sound = useJanggiSound();
  const { game: g, viewerId } = match;
  const { flipped, selected, destinations, click } = usePieceMoves(match);
  const ending = janggiEnding(g), threat = useMemo(() => findThreat(g), [g]);
  // A match that was over when it was opened shows its result at once; only an end that is seen is told.
  const [revealed, setRevealed] = useState<string | null>(() => (g.phase === "finished" ? g.id : null));
  const waiting = !!ending && !calm && revealed !== g.id;
  useEffect(() => {
    if (!waiting || !ending) return;
    const timer = setTimeout(() => setRevealed(g.id), resultAfter[ending] * (settings.fast && ending !== "mate" ? FAST : 1));
    return () => clearTimeout(timer);
  }, [waiting, ending, g.id, settings.fast]);
  const running = match.status === "connected" && !match.paused, low = useJanggiLow(g, running);
  const own = match.ownSide === 0 || match.ownSide === 1 ? match.ownSide : null, last = g.moves.at(-1), seat = (id: string | null) => { const at = g.players.indexOf(id ?? ""); return at === 0 || at === 1 ? at : null; };
  const winner = seat(g.winnerId);
  // Whoever lost reads who won, never a bare win of their own.
  const words = { check: t("장군"), start: t("시작"), won: winner === null || winner === own ? t("승리") : t("{name} 승리").replace("{name}", t(winner ? "한" : "초")), draw: t("무승부") };
  const attackers = threat ? [...new Set(threat.attackers.map((i) => t(janggiNames[g.board[i].toLowerCase()])))].join(", ") : "";
  const told = g.phase === "playing" && threat ? t("장군!") : waiting && ending === "mate" ? t("외통수!") : "";
  return (
    <BoardMatch
      match={match}
      labels={["초", "한"]}
      pieceNames={janggiNames}
      flipped={flipped}
      selected={selected}
      destinations={destinations}
      click={click}
      dialog={g.phase === "setup" && <JanggiSetup key={g.id} match={match} />}
      own={{
        calls: true, passes: true, waiting, ending: ending === "mate" ? "five" : ending ?? undefined,
        note: ending === "mate" && threat && <small className="game-result-note">{t("왕을 공격하는 기물")}: {attackers}. {t(threat.escapes.length ? "갈 수 있는 칸마다 상대 기물이 지키고 있어요." : "주변이 자기 기물이나 판 끝으로 막혀 있어요.")}</small>,
        shows: <>
          <span className="sr-only" role="status">{told}</span>
          {waiting && <BottomBar className="after-match"><button type="button" className="gm-place-button" onClick={() => setRevealed(g.id)}>{t("결과 보기")}</button></BottomBar>}
        </>,
        table(scene, view3d) {
          const { state } = scene, next: JanggiState = {
            run: g.id, phase: g.phase, board: g.board, count: g.moves.length, trail: g.moves.slice(-4).map(({ from, to, pass }) => ({ from, to, pass })),
            own, turn: g.phase === "playing" ? seat(g.turnId) : null, canPlace: state.canPlace, selected, hints: state.hints ?? [],
            threat: threat && { side: threat.side as 0 | 1, king: threat.king, attackers: threat.attackers, mate: threat.mate, escapes: threat.escapes.map(({ at }) => at) },
            ending, winner, undo: g.undoRequest && last?.from !== undefined && last.to !== undefined ? [last.from, last.to] : [], low: low && g.turnId === viewerId,
            words, look: { shows: settings.shows, shake: settings.shake, fast: settings.fast, check: settings.check, calm },
          };
          return <JanggiTable view3d={view3d} scene={{ flipped, columns: scene.columns, label: scene.label, state: next, describe: scene.describe, desk: scene.desk, sound, onPick: scene.onPick }} />;
        },
      }}
    />
  );
}
