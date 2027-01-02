import type { Shows } from "@/features/perabel/games/janggi/janggi-config";
import type { BoardView } from "@/features/perabel/shared/types";

export type Ply = { from?: number; to?: number; pass?: boolean };
export type JanggiEnding = "mate" | "draw" | "resign" | "timeout";
/** What the scene is told. It is plain data: where the pieces really are is always what the server said last. */
export type JanggiState = {
  /** Names one match. Nothing leads from one of them to the next. */
  run: string;
  phase: BoardView["phase"];
  board: string[];
  /** How many moves were played, and the last of them. */
  count: number; trail: Ply[];
  /** 0 for Cho, 1 for Han, null for a spectator. */
  own: 0 | 1 | null;
  turn: 0 | 1 | null;
  canPlace: boolean;
  selected: number | null;
  hints: number[];
  /** An attacked king and who attacks it; for a mate also where it could not go. */
  threat: { side: 0 | 1; king: number; attackers: number[]; mate: boolean; escapes: number[] } | null;
  ending: JanggiEnding | null;
  winner: 0 | 1 | null;
  /** The places that would change if the move was taken back, while that is asked. */
  undo: number[];
  /** Hardly any time is left for this turn. */
  low: boolean;
  words: { check: string; start: string; won: string; draw: string };
  look: { shows: Shows; shake: boolean; fast: boolean; check: boolean; calm: boolean };
};

/** Why a match is over. The server says it in words. */
export function janggiEnding(game: Pick<BoardView, "phase" | "winnerId" | "result">): JanggiEnding | null {
  if (game.phase !== "finished") return null;
  if (!game.winnerId) return "draw";
  return game.result.startsWith("외통") ? "mate" : game.result.includes("시간 초과") ? "timeout" : "resign";
}

export type Step = { from: number; to: number; code: string; taken: string };
/** The moves between two boards, one after the other, with what each of them took. Null when they do not lead from one to the other. */
export function stepsBetween(board: readonly string[], moves: readonly Ply[], end: readonly string[]): Step[] | null {
  const now = [...board], steps: Step[] = [];
  for (const { from, to } of moves) {
    if (from === undefined || to === undefined) continue;
    if (!now[from]) return null;
    steps.push({ from, to, code: now[from], taken: now[to] });
    now[to] = now[from];
    now[from] = "";
  }
  return now.every((code, i) => code === end[i]) ? steps : null;
}

/**
 * What happened between two states: moves that were played, moves that were taken back, or anything else,
 * which is then simply shown as it is.
 */
export function whatHappened(before: Pick<JanggiState, "run" | "board" | "count" | "trail">, next: Pick<JanggiState, "run" | "board" | "count" | "trail">): { kind: "same" } | { kind: "played" | "undone"; steps: Step[] } | { kind: "other" } {
  if (before.run !== next.run) return { kind: "other" };
  const by = next.count - before.count;
  if (!by) return before.board.every((code, i) => code === next.board[i]) ? { kind: "same" } : { kind: "other" };
  // Only what was played just now is shown; whoever comes back after several moves finds the board as it is.
  if (by === 1) {
    const steps = stepsBetween(before.board, next.trail.slice(-1), next.board);
    return steps ? { kind: "played", steps } : { kind: "other" };
  }
  if (by < 0 && -by <= Math.min(2, before.trail.length)) {
    const steps = stepsBetween(next.board, before.trail.slice(by), before.board);
    return steps ? { kind: "undone", steps: steps.reverse() } : { kind: "other" };
  }
  return { kind: "other" };
}

/** The way a piece really takes: a horse and an elephant go straight first and then along a diagonal. */
export function wayOf(code: string, from: number, to: number, width = 9): [x: number, y: number][] {
  const x = from % width, y = Math.floor(from / width), a = to % width, b = Math.floor(to / width), dx = a - x, dy = b - y, kind = code.toLowerCase();
  if (kind !== "n" && kind !== "e") return [[x, y], [a, b]];
  const straight: [number, number] = Math.abs(dx) > Math.abs(dy) ? [x + Math.sign(dx), y] : [x, y + Math.sign(dy)];
  return [[x, y], straight, [a, b]];
}
/** The piece a cannon jumps over, or null for anything else. */
export function screenOf(board: readonly string[], code: string, from: number, to: number, width = 9): number | null {
  if (code.toLowerCase() !== "c") return null;
  const x = from % width, y = Math.floor(from / width), dx = to % width - x, dy = Math.floor(to / width) - y, n = Math.max(Math.abs(dx), Math.abs(dy));
  for (let k = 1; k < n; k++) { const i = (y + dy / n * k) * width + x + dx / n * k; if (board[i]) return i; }
  return null;
}
