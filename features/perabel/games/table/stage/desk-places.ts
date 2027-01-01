export type Spot = { x: number; z: number; w: number; d: number };
export type DeskPlaces = {
  /** The blackboard with the name of the room. */
  sign: Spot;
  /** The card with the players. A tall one shows them below each other. */
  card: (Spot & { tall: boolean }) | null;
  /** Whose turn it is and how long they still have. A game with a clock on its own table has none. */
  timer: Spot | null;
  clock: Spot;
  counter: Spot | null;
  note: Spot | null;
  /** Whose turn it is, below the clock. */
  whose: Spot | null;
};
/** What a game itself keeps behind and in front of its frame, such as bowls or captured pieces. */
export type Aside = {
  /** How far it reaches beyond the edge. */
  reach: number;
  /** Behind the game nothing stands to the right of this; without it the whole width is taken. */
  clear?: number;
  /** On a narrow picture the blackboard stands behind the round and the clock, which then have half the width each. */
  stacked?: boolean;
};
/** Whether a picture of these proportions has room to the left and right of the game. */
export const isWide = (aspect: number) => aspect > 1.2;
const GAP = 0.75, ROOM = 0.2, TIGHT = 0.16;

/** Puts things next to each other from the left edge on, with the same room between them. */
function row(from: number, z: number, d: number, widths: number[]): Spot[] {
  return widths.map((w) => {
    const spot = { x: from + w / 2, z, w, d };
    from += w + ROOM;
    return spot;
  });
}

/** Buttons next to each other in this space, all of the same width. */
function keys(from: number, to: number, z: number, d: number, count: number, widest = Infinity): Spot[] {
  const w = Math.min(widest, (to - from - (count - 1) * TIGHT) / count), start = (from + to - count * w - (count - 1) * TIGHT) / 2;
  return Array.from({ length: count }, (_, i) => ({ x: start + w / 2 + i * (w + TIGHT), z, w, d }));
}

/**
 * Where the buttons of a match lie, always within reach of the player and never on the game. The large one for
 * playing a move comes first. A wide picture has them at its sides, a narrow one in front of the game.
 */
export function deskButtons(across: number, deep: number, aspect: number, { reach, clear }: Aside, count: number, main: boolean): Spot[] {
  const front = deep / 2, edge = across / 2 + GAP, few = count - Number(main);
  if (isWide(aspect)) {
    const from = -front + 4.55, to = front + 0.7, d = Math.min(1.1, (to - from - (few - 1) * TIGHT) / Math.max(1, few));
    const column = Array.from({ length: few }, (_, i) => ({ x: -edge - 1.6, z: to - d / 2 - (few - 1 - i) * (d + TIGHT), w: 3.2, d }));
    return main ? [{ x: edge + 2.35, z: front - 0.05, w: 4.7, d: 1.5 }, ...column] : column;
  }
  const half = 5, free = clear === undefined ? 0 : half - clear - ROOM, start = front + 0.4, beyond = front + reach + 0.4;
  // Beside one bowl there is room for all of them.
  if (free > 6) {
    if (!main) return keys(-half, free - half, start + 1.1, 1.6, few, 2.6);
    return [{ x: free / 2 - half, z: start + 1.2 + TIGHT + 0.75, w: free, d: 1.5 }, ...keys(-half, free - half, start + 0.6, 1.2, few)];
  }
  // Beside a bowl and its lid they stand in two rows, and the large one lies in front.
  if (free > 4) {
    const first = Math.ceil(few / 2), d = 1.2;
    const rows = [...keys(-half, free - half, start + d / 2, d, first), ...keys(-half, free - half, start + d * 1.5 + TIGHT, d, few - first)];
    return main ? [{ x: 0, z: beyond + 0.65, w: half * 2, d: 1.3 }, ...rows] : rows;
  }
  return keys(-half, half, beyond + 0.6, 1.2, count, 2.6);
}

/** The name of the room, the clock and below it the sign if it is `named` and the timer if it is `timed` are all that lies beside a game that shows its players itself. */
function barePlaces(across: number, deep: number, aspect: number, { reach, stacked }: Aside, named: boolean, timed: boolean): DeskPlaces {
  const none = { card: null, counter: null, note: null, whose: null };
  if (isWide(aspect)) {
    const edge = across / 2 + GAP, top = -deep / 2 + 0.6;
    const column = { x: -edge - 1.6, w: 3.2 }, last = { ...column, z: top + 4.55, d: 1.5 };
    return {
      ...none, sign: { ...column, z: top + 0.95, d: 1.9 }, clock: { ...column, z: top + 2.9, d: 1.4 },
      whose: !named ? null : timed ? { ...column, z: top + 4.4, d: 1.2 } : last, timer: !timed ? null : named ? { ...last, z: top + 5.95 } : last,
    };
  }
  const back = -deep / 2 - reach - 0.45;
  if (named && !timed) {
    if (stacked) {
      const [whose, clock] = row(-5, back - 0.65, 1.3, [4.9, 4.9]);
      return { ...none, sign: { x: 0, z: back - 1.3 - ROOM - 0.6, w: 10, d: 1.2 }, clock, timer: null, whose };
    }
    // The cards that the player opposite holds reach over the edge, so there is some room before these three.
    const [sign, whose, clock] = row(-5, back - 0.55 - 0.85, 1.7, [3.7, 2.9, 3]);
    return { ...none, sign, clock, timer: null, whose };
  }
  if (named) {
    const [sign, clock] = row(-5, back - 1.8 - ROOM - 0.55, 1.1, [5.8, 4]);
    const [timer, whose] = row(-5, back - 0.9, 1.8, [5.8, 4]);
    return { ...none, sign, clock, timer, whose: { ...whose, z: back - 1.2, d: 1.2 } };
  }
  // The clock lies right below the name of the room, and the timer is as high as the two together.
  const [first, timer] = row(-5, back - 1, 2, [5, 4.8]), each = (first.d - 0.16) / 2;
  return { ...none, timer, whose: null, sign: { ...first, z: first.z - (each + 0.16) / 2, d: each }, clock: { ...first, z: first.z + (each + 0.16) / 2, d: each } };
}

/**
 * Where everything lies around a game of this size. A wide picture has room to the left and right of the
 * game; a narrow one, such as a phone held upright, only behind it. Without a counter the rest gets its room.
 * `seated` is false for a game that shows its players itself: it has no card and no notebook.
 * `named` is true for a game without a counter that has a small sign below the clock instead of a notebook.
 * `timed` is false for a game that shows its players itself and has the clock for the turn on its own table.
 */
export function deskPlaces(across: number, deep: number, aspect: number, { reach, clear = Infinity, stacked }: Aside, counted = true, seated = true, named = false, timed = true): DeskPlaces {
  if (!seated) return barePlaces(across, deep, aspect, { reach, stacked }, named, timed);
  if (isWide(aspect)) {
    const right = 4.7, edge = across / 2 + GAP, top = -deep / 2 + 0.6, middle = edge + right / 2, left = -edge - 1.6;
    const high = counted ? 3.2 : 3.9, low = top + 2 + ROOM + high + ROOM;
    return {
      sign: { x: left, z: top + 0.95, w: 3.2, d: 1.9 },
      clock: { x: left, z: top + 2.9, w: 3.2, d: 1.4 },
      timer: { x: middle, z: top + 1, w: right, d: 2 },
      card: { x: middle, z: top + 2 + ROOM + high / 2, w: right, d: high, tall: true },
      counter: counted ? { x: edge + 1.15, z: low + 1.3, w: 2.3, d: 2.6 } : null,
      note: counted ? { x: edge + 3.6, z: low + 1.35, w: 2.2, d: 2.7 } : named ? null : { x: middle, z: low + 1, w: right, d: 2 },
      whose: named ? { x: left, z: top + 4.45, w: 3.2, d: 1.3 } : null,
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
    return { timer: { x, z: back - 2.12, w: free, d: 1.36 }, card: { x, z: back - 0.62, w: free, d: 1.24, tall: false }, ...pair(first), counter, note, whose: null };
  }
  // Beside a bowl and its lid only the timer fits.
  if (free > 4) {
    const [card, counter, note] = row(-half, behind - 1.05, 2.1, [5, 2.2, 2.4]), [sign, clock] = row(-half, behind - 2.1 - 0.3 - 0.5, 1, [6.5, 3.3]);
    return { timer: { x: left + free / 2, z: back - 1.15, w: free, d: 2 }, card: { ...card, tall: false }, sign, clock, counter, note, whose: null };
  }
  if (named) {
    const [sign, middle, timer] = row(-half, behind - 2.2 - 0.45 - 1, 2, [2.3, 3.4, 3.9]), { sign: clock, clock: whose } = pair(middle);
    return { card: { x: 0, z: behind - 1.1, w: half * 2 - 0.2, d: 2.2, tall: false }, sign, clock, whose, timer, counter: null, note: null };
  }
  if (!counted) {
    const [first, timer, note] = row(-half, behind - 2.2 - 0.45 - 1, 2, [3.1, 3.9, 2.6]);
    return { card: { x: 0, z: behind - 1.1, w: half * 2 - 0.2, d: 2.2, tall: false }, ...pair(first), timer, counter: null, note, whose: null };
  }
  const [card, timer] = row(-half, behind - 1.05, 2.1, [5.6, 4.2]), [first, counter, note] = row(-half, behind - 2.1 - 0.45 - 1, 2, [3.7, 2.2, 3.7]);
  return { card: { ...card, tall: false }, timer, ...pair(first), counter, note, whose: null };
}
