import type { DeskButton } from "@/features/perabel/games/table/desk";

export type Spot = { x: number; z: number; w: number; d: number };
export type DeskPlaces = {
  /** The card with the players. A tall one shows them below each other. */
  card: Spot & { tall: boolean };
  clock: Spot;
  counter: Spot;
  note: Spot;
  buttons: Map<string, Spot>;
};
const GAP = 0.75, STEP = 0.28, HIGH = 1.22;

/**
 * Where everything lies around a game of this size. A wide picture has room to the left and right of the
 * board; a narrow one, such as a phone held upright, only behind and in front of it. The bowls stand
 * behind the board on the left and in front of it on the right.
 */
export function deskPlaces(across: number, deep: number, aspect: number, buttons: DeskButton[], main: DeskButton | null): DeskPlaces {
  const places = new Map<string, Spot>();
  function rows(x: number, z: number, w: number, columns: number) {
    const cell = (w - STEP * (columns - 1)) / columns;
    buttons.forEach((button, i) => places.set(button.id, {
      x: x + (i % columns) * (cell + STEP) + cell / 2, z: z + Math.floor(i / columns) * (HIGH + STEP) + HIGH / 2, w: cell, d: HIGH,
    }));
    const end = z + Math.ceil(buttons.length / columns) * (HIGH + STEP);
    if (main) places.set(main.id, { x: x + w / 2, z: end + 0.75, w, d: 1.5 });
  }
  if (aspect > 1.2) {
    const left = 3.9, right = 4.7, x = -across / 2 - GAP - left, edge = across / 2 + GAP, top = -deep / 2;
    rows(x, top + 3.3, left, 1);
    return {
      clock: { x: x + left / 2, z: top + 1.45, w: 2.7, d: 2.7 },
      card: { x: edge + right / 2, z: top + 3.2, w: right, d: 5.2, tall: true },
      counter: { x: edge + 1.15, z: top + 7.4, w: 2.3, d: 2.6 },
      note: { x: edge + 3.6, z: top + 7.45, w: 2.2, d: 2.9 },
      buttons: places,
    };
  }
  rows(-across / 2, deep / 2 + 0.55, across * 0.66, 3);
  const back = -deep / 2 - 0.5, far = back - 2.8 - 0.35 - 0.95;
  return {
    card: { x: across * 0.15, z: back - 1.4, w: across * 0.7, d: 2.8, tall: false },
    clock: { x: -across / 2 + 1.15, z: far, w: 1.9, d: 1.9 },
    counter: { x: -across / 2 + 3.9, z: far, w: 2.8, d: 1.8 },
    note: { x: across / 2 - 1.95, z: far, w: 3.7, d: 1.8 },
    buttons: places,
  };
}
