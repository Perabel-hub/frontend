import { COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";

/** How deep the board lies behind the front. */
export const DEPTH = 1.35;
/** A window in the front of the cabinet, by its middle and size. One unit is one cell of the board. */
export type Pane = { x: number; y: number; w: number; h: number };
export type Layout = {
  /** The whole front around the screen. */
  w: number;
  h: number;
  board: Pane;
  hold: Pane;
  next: Pane;
  score: Pane;
  /** Size of the waiting blocks against those on the board. */
  small: number;
  /** The score stands in one row instead of a column. */
  row: boolean;
  /** Free parts of the front, where the machine has its loudspeakers. */
  spare: Pane[];
};
const pane = (left: number, right: number, bottom: number, top: number): Pane =>
  ({ x: (left + right) / 2, y: (bottom + top) / 2, w: right - left, h: top - bottom });

/** On a wide screen the board lies between two columns. */
export const wide: Layout = {
  w: 23, h: 23.6, small: .88, row: false,
  board: pane(-COLUMNS / 2, COLUMNS / 2, -ROWS / 2, ROWS / 2),
  hold: pane(-10.7, -5.9, 6.5, 11),
  score: pane(-10.7, -5.9, -3.5, 5.6),
  next: pane(5.9, 10.7, -.7, 11),
  spare: [pane(-10.7, -5.9, -11, -4.4), pane(5.9, 10.7, -11, -1.6)],
};
/** On an upright phone the board is as large as it can be, with everything else beside and above it. */
export const tall: Layout = {
  w: 14.6, h: 25.6, small: .68, row: true,
  board: pane(-6.9, 3.1, -12.4, 9.6),
  hold: pane(3.9, 6.9, 6.4, 9.6),
  next: pane(3.9, 6.9, -3.3, 5.6),
  score: pane(-6.9, 6.9, 10.4, 12.4),
  spare: [pane(3.9, 6.9, -12.4, -4.2)],
};
export const layoutFor = (width: number, height: number) => (width <= height ? tall : wide);

/** Where the waiting block with this number is drawn: its middle, counted down from the top of its window, and its size. */
export const waitingAt = ({ next, small }: Layout, at: number) => ({ down: 1 + (next.h - 1) / 5 * (at + .5), scale: small * (at ? .84 : 1) });

/** The flat page and the picture of the machine from straight ahead lie exactly over each other: both make a cell as large as the
 *  front allows, with this much room at its sides and without the rim above and below the board. */
const BESIDE = .2, RIM = .8;
export const flatCell = ({ w, h }: Layout, width: number, height: number) => Math.min(width / (w + BESIDE), height / (h - RIM));
/** The same for a style sheet, against the box around the game. */
export const flatSize = ({ w, h }: Layout) => `min(100cqw / ${(w + BESIDE).toFixed(1)}, 100cqh / ${(h - RIM).toFixed(1)})`;

/** The middle of a cell on the front of the cabinet. Rows count from the top. */
export const cellAt = ({ x, y }: Pane, column: number, row: number): [x: number, y: number] =>
  [x - COLUMNS / 2 + column + .5, y + ROWS / 2 - row - .5];

/** How many rows under its place (above 0) or over it (below 0) every row was before the last block landed. */
export function rowTravel(cleared: readonly number[], risen: number): number[] {
  const kept = Array.from({ length: ROWS }, (_, y) => y).filter(y => !cleared.includes(y));
  const gone = cleared.length - risen;
  return Array.from({ length: ROWS }, (_, y) => {
    const old = y - gone;
    if (old < 0) return 0;
    return (old < kept.length ? kept[old] : y + risen) - y;
  });
}
