export type Spot = { x: number; z: number; w: number; d: number };
export type DeskPlaces = {
  /** The blackboard with the name of the room. */
  sign: Spot;
  /** The card with the players. A tall one shows them below each other. */
  card: Spot & { tall: boolean };
  /** Whose turn it is and how long they still have. */
  timer: Spot;
  clock: Spot;
  counter: Spot | null;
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

/** Puts things next to each other from the left edge on, with the same room between them. */
function row(from: number, z: number, d: number, widths: number[]): Spot[] {
  return widths.map((w) => {
    const spot = { x: from + w / 2, z, w, d };
    from += w + ROOM;
    return spot;
  });
}

/**
 * Where everything lies around a game of this size. A wide picture has room to the left and right of the
 * game; a narrow one, such as a phone held upright, only behind it. Without a counter the rest gets its room.
 */
export function deskPlaces(across: number, deep: number, aspect: number, { reach, clear = Infinity }: Aside, counted = true): DeskPlaces {
  if (aspect > 1.2) {
    const right = 4.7, edge = across / 2 + GAP, top = -deep / 2 + 0.6, middle = edge + right / 2, left = -edge - 1.6;
    const high = counted ? 3.2 : 3.9, low = top + 2 + ROOM + high + ROOM;
    return {
      sign: { x: left, z: top + 0.95, w: 3.2, d: 1.9 },
      clock: { x: left, z: top + 2.9, w: 3.2, d: 1.4 },
      timer: { x: middle, z: top + 1, w: right, d: 2 },
      card: { x: middle, z: top + 2 + ROOM + high / 2, w: right, d: high, tall: true },
      counter: counted ? { x: edge + 1.15, z: low + 1.3, w: 2.3, d: 2.6 } : null,
      note: counted ? { x: edge + 3.6, z: low + 1.35, w: 2.2, d: 2.7 } : { x: middle, z: low + 1, w: right, d: 2 },
    };
  }
  // Boards are at most this wide; a narrower one leaves the same room beside it.
  const half = 5, back = -deep / 2 - 0.5, left = clear + ROOM, free = half - left, behind = -deep / 2 - reach - 0.25;
  /** The blackboard lies behind the clock, and the two take as much room as one other thing. */
  const pair = ({ x, z, w, d }: Spot): Pick<DeskPlaces, "sign" | "clock"> => {
    const each = (d - 0.16) / 2;
    return { sign: { x, z: z - (each + 0.16) / 2, w, d: each }, clock: { x, z: z + (each + 0.16) / 2, w, d: each } };
  };
  // Beside one bowl there is room for the timer and the card.
  if (free > 6.5) {
    const x = left + free / 2, [first, counter, note] = row(-half, back - 2.8 - 0.45 - 1, 2, [3.7, 2.2, 3.7]);
    return { timer: { x, z: back - 2.12, w: free, d: 1.36 }, card: { x, z: back - 0.62, w: free, d: 1.24, tall: false }, ...pair(first), counter, note };
  }
  // Beside a bowl and its lid only the timer fits.
  if (free > 4) {
    const [card, counter, note] = row(-half, behind - 1.05, 2.1, [5, 2.2, 2.4]), [sign, clock] = row(-half, behind - 2.1 - 0.3 - 0.5, 1, [6.5, 3.3]);
    return { timer: { x: left + free / 2, z: back - 1.15, w: free, d: 2 }, card: { ...card, tall: false }, sign, clock, counter, note };
  }
  if (!counted) {
    const [first, timer, note] = row(-half, behind - 2.2 - 0.45 - 1, 2, [3.1, 3.9, 2.6]);
    return { card: { x: 0, z: behind - 1.1, w: half * 2 - 0.2, d: 2.2, tall: false }, ...pair(first), timer, counter: null, note };
  }
  const [card, timer] = row(-half, behind - 1.05, 2.1, [5.6, 4.2]), [first, counter, note] = row(-half, behind - 2.1 - 0.45 - 1, 2, [3.7, 2.2, 3.7]);
  return { card: { ...card, tall: false }, timer, ...pair(first), counter, note };
}
