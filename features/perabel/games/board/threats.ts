import { chessAfter, chessReach } from "@/features/perabel/games/chess/chess-moves";
import { janggiReach } from "@/features/perabel/games/janggi/janggi-moves";
import type { BoardView } from "@/features/perabel/shared/types";

/** An attacked king and, when nothing can save it, why. */
export type Threat = {
  /** The player whose king is attacked. */
  side: number;
  king: number;
  /** The places of the pieces that attack it. */
  attackers: number[];
  mate: boolean;
  /** Where the king could step to, and who would take it there. Only filled for a mate. */
  escapes: { at: number; by: number[] }[];
};

const sideOf = (piece: string) => (piece === piece.toUpperCase() ? 0 : 1);

/** Whose king is attacked now, or null. A finished match counts only when the attack itself decided it. */
export function findThreat(g: Pick<BoardView, "type" | "phase" | "board" | "players" | "turnId" | "winnerId" | "legalMoves">): Threat | null {
  if (g.type !== "chess" && g.type !== "janggi") return null;
  const finished = g.phase === "finished", janggi = g.type === "janggi";
  if (!finished && g.phase !== "playing") return null;
  // Chess is played until a king is taken, so its end is never a mate.
  if (finished && (!janggi || !g.winnerId)) return null;
  const side = finished ? 1 - g.players.indexOf(g.winnerId!) : g.players.indexOf(g.turnId);
  const { board } = g, reach = janggi ? janggiReach : chessReach;
  const find = (on: string[]) => on.indexOf(side ? "k" : "K"), king = find(board);
  if (king < 0) return null;
  const attackers = (on: string[], at: number) => on.flatMap((piece, i) => (piece && sideOf(piece) !== side && reach(on, i).includes(at) ? [i] : []));
  const now = attackers(board, king);
  if (!now.length) return null;
  const after = (from: number, to: number) => {
    if (!janggi) return chessAfter(board, from, to);
    const next = [...board];
    next[to] = next[from];
    next[from] = "";
    return next;
  };
  const moves = janggi
    ? board.flatMap((piece, from) => (piece && sideOf(piece) === side ? reach(board, from).map(to => ({ from, to })) : []))
    : g.legalMoves.flatMap(({ from, to }) => (from === undefined || to === undefined ? [] : [{ from, to }]));
  // Taking the other king ends a chess match at once, so it is an answer as well.
  const saved = moves.some(({ from, to }) => {
    if (board[to].toLowerCase() === "k") return !janggi;
    const next = after(from, to);
    return !attackers(next, find(next)).length;
  });
  const mate = !saved && (janggi || moves.length > 0);
  if (finished && !mate) return null;
  const escapes = mate ? reach(board, king).map(at => ({ at, by: attackers(after(king, at), at) })) : [];
  return { side, king, attackers: now, mate, escapes };
}
