import { useEffect, useState } from "react";
import { clock } from "@/features/perabel/shared/effects/clock";
import { othelloMove, passedOver, type OthelloPicture } from "@/features/perabel/games/othello/othello-events";
import { endTiming, moveLength, passTiming } from "@/features/perabel/games/othello/othello-timing";
import type { Ending } from "@/features/perabel/shared/game-result-dialog";
import type { BoardView } from "@/features/perabel/shared/types";

/** How a match of Reversi came to its end. Only a match that was played out has a score. */
export function othelloEnding(g: Pick<BoardView, "phase" | "score" | "winnerId" | "result">): Ending | undefined {
  if (g.phase !== "finished") return undefined;
  if (g.score) return g.winnerId ? "count" : "draw";
  return g.result.includes("시간") ? "timeout" : "resign";
}
/** What is told beside the board, and for how long. Nothing of it says what may be played. */
type Told = {
  picture: OthelloPicture; game: BoardView;
  /** The match as it stood before the move that ended it, until the last disc lies still. */
  before: BoardView | null;
  /** How many discs away the last one that was turned over by the final move lies. */
  ring: number;
  /** 0 while the discs still come down, 1 while the final count is looked at, 2 afterwards. */
  end: 0 | 1 | 2;
  passed: { side: 0 | 1; moves: number } | null;
};

/** Follows the states of the server and finds out what has just happened. What was missed or was there before is not told again. */
export function useOthelloShows(g: BoardView, link: number, still: boolean) {
  const picture: OthelloPicture = { run: String(g.startedAt), link, board: g.board, moves: g.moves.length, last: g.moves.at(-1)?.to };
  const [told, setTold] = useState<Told>({ picture, game: g, before: null, ring: 0, end: 2, passed: null });
  let now = told;
  if (told.game !== g || told.picture.link !== link) {
    const was = told.picture, same = was.run === picture.run && was.link === link, move = othelloMove(was, picture, g.width), side = move && passedOver(g);
    const ended = same && g.phase === "finished" && told.game.phase !== "finished";
    now = {
      picture, game: g,
      passed: side !== null ? { side, moves: picture.moves } : same && g.phase === "playing" && was.moves === picture.moves ? told.passed : null,
      ...(ended ? { before: move ? told.game : null, ring: move?.flips.at(-1)?.ring ?? 0, end: move && !still ? 0 as const : 1 as const }
        : same && g.phase === "finished" ? { before: told.before, ring: told.ring, end: told.end } : { before: null, ring: 0, end: 2 as const }),
    };
    setTold(now);
  }
  const { end, ring, passed } = now, moves = passed?.moves, scored = !!g.score;
  useEffect(() => {
    if (end === 2) return;
    return clock.after(end ? scored ? endTiming.told : endTiming.resigned : moveLength(ring), () => setTold((one) => (one.end === end ? { ...one, end: end ? 2 : 1 } : one)));
  }, [end, ring, scored]);
  useEffect(() => {
    if (moves === undefined) return;
    return clock.after(passTiming, () => setTold((one) => (one.passed?.moves === moves ? { ...one, passed: null } : one)));
  }, [moves]);
  return { passed, waiting: end !== 2, /** The match as it is told beside the board. */ overview: end === 0 && now.before ? now.before : g, settled: end !== 0 };
}
