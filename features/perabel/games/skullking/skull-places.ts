import { around, CARD_TABLE, seatPlace, takenPlace, type Seat, type TableShape } from "@/features/perabel/games/table-game/things";

/** The colours of the arrow: who starts the round, and whose turn it is. */
export const START = "#e0382a", TURN = "#ffb52e";
/** On a phone the name of the room, the round and the play time stand right behind the table. It is seen almost from above, ten degrees off. */
export const SKULL_TABLE = { ...CARD_TABLE, over: 0.1, tilt: Math.PI / 18, theatre: () => import("@/features/perabel/games/skullking/effects/stage") } satisfies TableShape;
/** The plates have two rows, so they end a little above the edge of the table. */
const LAST = CARD_TABLE.deep / 2 - 0.61;
/** The clock stands between the cards of the trick, a little nearer than the middle because the far plates need room. */
export const dialAt = { x: 0, z: 0.37, size: 1.3, reach: 1.38 };

export type SkullSeat = Seat & { /** How far its tricks lie apart, and how far below the middle of its plate. */ step: number; below: number };
export function skullSeat(count: number, rel: number): SkullSeat {
  const seat = seatPlace(count, rel);
  // Beside the viewer the hand is held between its own plate and the one behind it.
  const at: Seat["at"] = count > 6 && seat.at[1] > 2 ? [seat.at[0], seat.at[1] + 0.12] : seat.at;
  return { ...seat, at, step: count > 4 ? 0.05 : 0.13, below: count === 5 && seat.name[1] < 0 ? -0.24 : 0.24, name: [seat.name[0], rel ? Math.min(LAST, seat.name[1]) : LAST] };
}
/** Where a seat plays its card and how wide it is: around the clock, and clear of the plates. */
export function skullTrick(count: number, rel: number): { at: [x: number, z: number]; w: number } {
  // Of five players two sit close to each other at the far edge, and their plates leave less room.
  const [w, rx, rz] = count > 6 ? [0.9, 1.85, 1.62] : count === 5 ? [1.05, 1.5, 1.62] : count === 6 ? [1.15, 1.75, 1.62] : [1.3, 1.75, 1.58];
  return { at: around(count, rel, rx, rz, dialAt.z), w };
}
/** The tricks a seat has taken lie beside the lower row of its plate, or the upper one where a card of the trick is close. */
export const pilePlace = ({ name: [x, z], step, below, ...seat }: SkullSeat, index: number) => takenPlace({ ...seat, name: [x, z + below] }, index, step);
/** Around a full table the hands are smaller, so that nobody's hand hides the plate behind it. So is the one right opposite, which would hide the round. */
export const skullHold = (count: number, rel: number) => count > 6 ? { w: 0.48, d: 0.67, hold: 1 } : count > 4 || rel * 2 === count ? { w: 0.62, d: 0.87, hold: 1.35 } : {};

/** The suit that has to be followed, as the server decides it: white flags and loot pass the choice on, any other character frees everyone. */
export function leadSuit(trick: { card: number; as?: string }[]): number | null {
  for (const { card, as } of trick) {
    if (card < 56) return Math.floor(card / 14);
    if (!(card < 61 || as === "escape" || card === 70 || card === 71)) return null;
  }
  return null;
}

export type Standing = { seat: number; place: number };
/** Everybody in the order of their points. Whoever has as many as another shares their place. */
export const rank = (scores: number[]): Standing[] => scores.map((score, seat) => ({ seat, place: 1 + scores.filter((other) => other > score).length })).sort((a, b) => a.place - b.place || a.seat - b.seat);
/** Whether the one at this position of the ranking has been called up after so many steps, which begin with the last one. */
export const revealed = (count: number, step: number, at: number) => at >= count - step;
