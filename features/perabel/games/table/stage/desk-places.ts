export type Spot = { x: number; z: number; w: number; d: number };
export type DeskPlaces = {
  /** The card with the players. A tall one shows them below each other. */
  card: Spot & { tall: boolean };
  clock: Spot;
  counter: Spot;
  note: Spot;
};
/** What a game itself keeps behind and in front of its frame, such as bowls or captured pieces. */
export type Aside = {
  /** How far it reaches beyond the edge. */
  reach: number;
  /** Behind the game nothing stands to the right of this; without it the whole width is taken. */
  clear?: number;
};
const GAP = 0.75, ROOM = 0.2;

/**
 * Where everything lies around a game of this size. A wide picture has room to the left and right of the
 * game; a narrow one, such as a phone held upright, only behind it.
 */
export function deskPlaces(across: number, deep: number, aspect: number, { reach, clear = Infinity }: Aside): DeskPlaces {
  if (aspect > 1.2) {
    const right = 4.7, edge = across / 2 + GAP, top = -deep / 2;
    return {
      clock: { x: -across / 2 - GAP - 1.6, z: top + 1.75, w: 3.2, d: 3.2 },
      card: { x: edge + right / 2, z: top + 3.2, w: right, d: 5.2, tall: true },
      counter: { x: edge + 1.15, z: top + 7.4, w: 2.3, d: 2.6 },
      note: { x: edge + 3.6, z: top + 7.45, w: 2.2, d: 2.9 },
    };
  }
  // Boards are at most this wide; a narrower one leaves the same room beside it.
  const half = 5, back = -deep / 2 - 0.5, left = clear + ROOM, free = half - left;
  const line = (z: number): Pick<DeskPlaces, "clock" | "counter" | "note"> => ({
    clock: { x: -half + 1.15, z, w: 1.9, d: 1.9 },
    counter: { x: -half + 3.9, z, w: 2.8, d: 1.8 },
    note: { x: half - 1.95, z, w: 3.7, d: 1.8 },
  });
  // Beside one bowl there is room for the card.
  if (free > 6.5) return { card: { x: left + free / 2, z: back - 1.4, w: free, d: 2.8, tall: false }, ...line(back - 2.8 - 0.35 - 0.95) };
  const behind = -deep / 2 - reach - 0.25;
  // Beside a bowl and its lid only the two small things fit, and the notebook moves beside the card.
  if (free > 4) return {
    clock: { x: left + 0.95, z: back - 1.15, w: 1.9, d: 1.9 },
    counter: { x: half - 1.2, z: back - 1.15, w: 2.4, d: 1.8 },
    card: { x: -half + 3.55, z: behind - 1.3, w: 7.1, d: 2.6, tall: false },
    note: { x: half - 1.25, z: behind - 1.3, w: 2.3, d: 2.6 },
  };
  return { card: { x: 0, z: behind - 1.25, w: half * 2 - 0.2, d: 2.5, tall: false }, ...line(behind - 2.5 - 0.6 - 0.95) };
}
