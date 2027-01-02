import { useMemo, useState } from "react";
import { tallyGo } from "@/features/perabel/games/go/go-count";
import { countStep, countWaits, endWaits } from "@/features/perabel/games/go/go-timing";
import { useFinale } from "@/features/perabel/games/table-game/use-finale";
import type { BoardView } from "@/features/perabel/shared/types";

/** How a match of Go came to its end. */
export type GoEnding = "count" | "resign" | "timeout" | "draw";
/** The server tells the end in words. */
export function goEnding(g: Pick<BoardView, "phase" | "score" | "scoringApproved" | "winnerId" | "result">): GoEnding | null {
  if (g.phase !== "finished") return null;
  if (g.score && g.scoringApproved?.length === 2) return "count";
  return g.result.includes("시간") ? "timeout" : g.winnerId ? "resign" : "draw";
}
/** Names one match, also after a move was taken back, which gives the match another id. */
export const runOf = (g: Pick<BoardView, "startedAt">) => String(g.startedAt);

/** The show at the end of a match. Without a count the board is only left alone for a moment before the result. */
export function useGoCount(g: BoardView) {
  const ending = goEnding(g), counted = ending === "count", run = runOf(g), waits = counted ? countWaits : endWaits;
  const [skipped, setSkipped] = useState("");
  const reached = useFinale({ id: run, phase: g.phase }, waits);
  const tally = useMemo(() => (counted || g.phase === "scoring" ? tallyGo(g) : null), [g, counted]);
  const step = !ending ? -1 : skipped === run ? waits.length : reached, showing = !!ending && step < waits.length;
  return {
    tally, step, showing, ending,
    skip: () => setSkipped(run),
    /** What the board looks like while it is counted. Until both players agree it shows whose land is whose. */
    scene: !tally ? { step: -1, winner: null } : counted
      ? { board: tally.board, dead: [], territory: tally.land, step, winner: step >= countStep.told && g.winnerId ? g.players.indexOf(g.winnerId) as 0 | 1 : null,
        captures: g.captures.map((taken, side) => taken + (g.deadStones ?? []).filter((i) => g.board[i] === (side ? "b" : "w")).length) as [number, number] }
      : { territory: tally.land, step: -1, winner: null },
  };
}
export type GoCount = ReturnType<typeof useGoCount>;
