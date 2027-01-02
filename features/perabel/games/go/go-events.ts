import type { BoardView } from "@/features/perabel/shared/types";

/** What decides whether something has just happened, or only looks different. */
export type GoPicture = {
  /** One match. Nothing leads from one of them to the next. */
  run: string;
  /** Whose turn it is, or was when the match stopped. */
  turn: 0 | 1;
  /** Grows whenever the connection has come back. What was missed meanwhile is not played again. */
  link: number;
  board: string[]; moves: number; passed: boolean; last?: number;
  phase: "playing" | "scoring" | "finished";
  dead?: number[];
};
export type GoEvent =
  | { kind: "place"; at: number; code: "b" | "w"; taken: number[] }
  | { kind: "pass"; side: 0 | 1 }
  /** Both have stopped, and the board is about to be counted. */
  | { kind: "close" }
  | { kind: "undo"; gone: number[]; back: number[] }
  | { kind: "dead"; on: number[]; off: number[] };

/** What has happened between two pictures of a match, or null if the second one is only to be shown as it is. */
export function goEvent(before: GoPicture, next: GoPicture): GoEvent | null {
  if (before.run !== next.run || before.link !== next.link || before.board.length !== next.board.length) return null;
  if (before.phase === "playing" && next.phase === "scoring") return { kind: "close" };
  if (next.moves < before.moves) {
    return { kind: "undo", gone: before.board.flatMap((code, i) => (code && !next.board[i] ? [i] : [])), back: next.board.flatMap((code, i) => (code && !before.board[i] ? [i] : [])) };
  }
  if (next.moves === before.moves + 1) {
    if (next.passed) return { kind: "pass", side: before.turn };
    const at = next.last;
    if (at === undefined || before.board[at] || !next.board[at]) return null;
    return { kind: "place", at, code: next.board[at] as "b" | "w", taken: before.board.flatMap((code, i) => (code && !next.board[i] ? [i] : [])) };
  }
  if (next.moves !== before.moves || before.phase !== "scoring" || next.phase !== "scoring") return null;
  const was = new Set(before.dead), now = new Set(next.dead), on = [...now].filter((i) => !was.has(i)), off = [...was].filter((i) => !now.has(i));
  return on.length || off.length ? { kind: "dead", on, off } : null;
}

const beside = (i: number, width: number, height: number) => [i % width ? i - 1 : -1, i % width < width - 1 ? i + 1 : -1, i - width, i + width].filter((n) => n >= 0 && n < width * height);
/** Whether a stone could stand here if nothing were ever repeated: it has room, or it takes something. */
function stands(board: string[], at: number, own: string, width: number, height: number) {
  const free = (from: number, code: string) => {
    const group = [from], seen = new Set(group);
    for (const i of group) for (const n of beside(i, width, height)) {
      if (!board[n] && n !== at) return true;
      if (board[n] === code && !seen.has(n)) { seen.add(n); group.push(n); }
    }
    return false;
  };
  return beside(at, width, height).some((n) => !board[n] || (board[n] === own ? free(n, own) : !free(n, board[n])));
}
/**
 * The points that only the rule of ko forbids now. The server alone decides where a stone may go; what it leaves out
 * although a stone could stand there is forbidden because the board would repeat itself. Other forbidden points are not told.
 */
export function koPoints({ board, legalMoves, players, turnId, phase, width, height }: Pick<BoardView, "board" | "legalMoves" | "players" | "turnId" | "phase" | "width" | "height">): number[] {
  if (phase !== "playing" || !legalMoves.length) return [];
  const legal = new Set(legalMoves.map(({ to }) => to)), own = players.indexOf(turnId) ? "w" : "b";
  return board.flatMap((code, i) => (!code && !legal.has(i) && stands(board, i, own, width, height) ? [i] : []));
}
