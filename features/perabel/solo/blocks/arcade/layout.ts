import { COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";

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
};
const pane = (left: number, right: number, bottom: number, top: number): Pane =>
  ({ x: (left + right) / 2, y: (bottom + top) / 2, w: right - left, h: top - bottom });

/** On a wide screen the board lies between two columns. */
export const wide: Layout = {
  w: 23, h: 19.6, small: .88, row: false,
  board: pane(-COLUMNS / 2, COLUMNS / 2, -ROWS / 2, ROWS / 2),
  hold: pane(-10.7, -5.9, 4.5, 9),
  score: pane(-10.7, -5.9, -9, 3.6),
  next: pane(5.9, 10.7, -9, 9),
};
/** On an upright phone the board is as large as it can be, with everything else beside and above it. */
export const tall: Layout = {
  w: 15.4, h: 21.8, small: .72, row: true,
  board: pane(-7.2, 2.8, -10.4, 7.6),
  hold: pane(3.6, 7.2, 4.3, 7.6),
  next: pane(3.6, 7.2, -10.4, 3.5),
  score: pane(-7.2, 7.2, 8.4, 10.4),
};
export const layoutFor = (width: number, height: number) => (width < height ? tall : wide);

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
