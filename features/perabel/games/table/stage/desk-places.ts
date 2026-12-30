import type { DeskButton } from "@/features/perabel/games/table/desk";

export type Spot = { x: number; z: number; w: number; d: number };
export type DeskPlaces = {
  card: Spot & { /** How far its back is raised towards the player, in radians. */ lean: number; tall: boolean };
  buttons: Map<string, Spot>;
};
/** Room for the bowls in front of and behind the board. */
const GAP = 0.75, STEP = 0.28, HIGH = 1.22;

/**
 * Where everything lies around a game of this size. A wide picture has room to the left and right of the
 * board; a narrow one, such as a phone held upright, only behind and in front of it.
 */
export function deskPlaces(across: number, deep: number, aspect: number, buttons: DeskButton[], main: DeskButton | null): DeskPlaces {
  const places = new Map<string, Spot>(), beside = aspect > 1.2;
  function rows(x: number, z: number, w: number, columns: number) {
    // Half buttons share a row with the next half button.
    const cell = (w - STEP * (columns - 1)) / columns, halves = columns * 2, small = (w - STEP * (halves - 1)) / halves;
    let at = 0;
    for (const button of buttons) {
      const size = button.half ? 1 : 2;
      if (at % halves + size > halves) at += halves - at % halves;
      const wide = button.half ? small : cell, left = (at % halves) * (small + STEP);
      places.set(button.id, { x: x + left + wide / 2, z: z + Math.floor(at / halves) * (HIGH + STEP) + HIGH / 2, w: wide, d: HIGH });
      at += size;
    }
    return z + Math.ceil(at / halves) * (HIGH + STEP);
  }
  if (beside) {
    const w = 3.9, x = -across / 2 - GAP - w;
    const end = rows(x, -deep * 0.38, w, 1);
    if (main) places.set(main.id, { x: x + w / 2, z: end + 0.75, w, d: 1.5 });
    return { card: { x: across / 2 + GAP + 2.35, z: -deep * 0.04, w: 4.7, d: 7.2, lean: 0.1, tall: true }, buttons: places };
  }
  // The near bowl stands on the right and the far one on the left.
  const w = across * 0.66, front = deep / 2 + 0.75;
  const end = rows(-across / 2, front, w, 3);
  if (main) places.set(main.id, { x: 0, z: Math.max(end, front + 2.1) + 0.75, w: across, d: 1.5 });
  return { card: { x: across * 0.17, z: -deep / 2 - 2.35, w: across * 0.74, d: 5, lean: 0.8, tall: false }, buttons: places };
}
