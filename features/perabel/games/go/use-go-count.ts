import { useMemo, useState } from "react";
import { countStep, countWaits } from "@/features/perabel/games/board/show-timing";
import { tallyGo } from "@/features/perabel/games/go/go-count";
import { useFinale } from "@/features/perabel/games/table-game/use-finale";
import type { BoardView } from "@/features/perabel/shared/types";

/** The show that counts a finished match of Go. A match that ended in any other way has none. */
export function useGoCount(g: BoardView) {
  const counted = g.type === "go" && !!g.score && g.scoringApproved?.length === 2;
  const [skipped, setSkipped] = useState("");
  const reached = useFinale({ id: g.id, phase: counted ? g.phase : "playing" }, countWaits);
  const scoring = g.type === "go" && g.phase === "scoring", finished = counted && g.phase === "finished";
  const tally = useMemo(() => (scoring || finished ? tallyGo(g) : null), [g, scoring, finished]);
  const step = finished && skipped === g.id ? countWaits.length : reached, showing = finished && step < countWaits.length;
  return {
    tally, step, showing,
    skip: () => setSkipped(g.id),
    /** What the board looks like while it is counted. Until both players agree it shows whose land is whose. */
    scene: !tally ? {} : finished
      ? { board: tally.board, dead: [], counting: true, territory: step >= countStep.land ? tally.land : undefined, cheer: step >= countStep.winner && showing && g.winnerId ? g.players.indexOf(g.winnerId) : undefined,
        captures: g.captures.map((taken, side) => taken + (g.deadStones ?? []).filter(i => g.board[i] === (side ? "b" : "w")).length) as [number, number] }
      : { territory: tally.land },
  };
}
export type GoCount = ReturnType<typeof useGoCount>;
