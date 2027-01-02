import { COLUMNS, isWon, landing, levelOf, modes, pieceCells, spinOf, type BlockAction, type BlockState, type Piece, type Spin } from "@/features/perabel/solo/blocks/block-engine";
import type { createSound } from "@/features/perabel/solo/blocks/block-sound";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** What a block did when it landed, for everything that is shown about it. */
export type Impact = {
  end: Piece; distance: number; cleared: number[]; hard: boolean; spin: Spin | null; chained: boolean; combo: number; perfect: boolean;
  /** Nothing in a race, where points do not count. */
  points: number;
  /** What lay in every full row, from the left. */
  rows: { row: number; cells: number[] }[];
};

export const ending = (state: BlockState) => (isWon(state) ? "won" : "over");

export function impactOf(before: BlockState, next: BlockState, hard: boolean): Impact {
  const end = landing(before), cells = pieceCells(end);
  const rows = next.cleared.map(row => ({ row, cells: before.board.slice(row * COLUMNS, (row + 1) * COLUMNS).map((cell, column) => (cells.some(([x, y]) => x === column && y === row) ? end.kind : cell)) }));
  return { end, rows, distance: end.y - before.piece.y, cleared: next.cleared, points: modes[next.mode].target ? 0 : next.score - before.score, hard, spin: next.spin, chained: next.chained, combo: next.combo, perfect: next.perfect };
}
/** So many of the highest rows have to be empty, or it gets tight; only when more of them are empty again is the danger over. */
export const isTight = ({ board }: Pick<BlockState, "board">, before = false) => board.slice(0, (before ? 8 : 5) * COLUMNS).some(Boolean);
/** The last tenth of a race, and the last seconds against the clock */
export function isNear({ mode, lines, elapsed, over }: BlockState) {
  const { target, limit } = modes[mode];
  return !over && (target > 0 && target - lines <= Math.max(4, target / 10) || limit > 0 && limit - elapsed <= 10);
}
/** Plays what a move sounds like in this place. */
export function hearMove(sound: ReturnType<typeof createSound>, before: BlockState, next: BlockState, action: BlockAction | "gravity", volume: number, theme: Theme) {
  if (next.landed !== before.landed) {
    const end = landing(before), column = pieceCells(end).reduce((sum, [x], _, cells) => sum + x / cells.length, 0), at = { cleared: next.cleared.length, theme, column, distance: end.y - before.piece.y };
    sound.play(action === "drop" ? "drop" : "land", volume, { ...at, combo: next.combo, perfect: next.perfect });
    if (next.perfect) sound.play("perfect", volume, at);
    else if (next.combo > 1) sound.play("combo", volume, { ...at, combo: next.combo });
    if (next.spin) sound.play("spin", volume, at);
    if (!next.over) {
      if (levelOf(next) > levelOf(before)) sound.play("level", volume, at);
      if (next.risen) sound.play("rise", volume, at);
      else if (!next.cleared.length && isTight(next) && !isTight(before)) sound.play("danger", volume, at);
    }
  } else if (next.twist && next.piece.turn !== before.piece.turn && spinOf(next)) sound.play("twist", volume, { theme, column: next.piece.x + 1 });
  else if (action !== "gravity") sound.play(action, volume, { theme, column: next.piece.x + 1 });
  if (next.over) sound.play(ending(next), volume, { theme });
}
