/** Two tiles high and seventeen long before every seat, as on a real table. */
export const STACKS = 17, WALL = { w: 0.34, d: 0.46, gap: 0.35, far: 3.72, high: 0.34 * 0.64 } as const;
const TILES = STACKS * 8, DEAD = 14;
export type WallCue = { round: string; dealer: number; left: number; indicators: number };
/** One place of the wall: the seat it lies before, how far from the right end of that side, and whether it is the upper tile. */
export type Stack = { seat: number; at: number; upper: boolean };

/** Two dice for the picture of a hand. They are the same for everybody and after every reconnect, and mean nothing for the tiles. */
export function diceOf(round: string): [number, number] {
  let seed = 7; for (const letter of round) seed = (seed * 31 + letter.charCodeAt(0)) % 99991;
  return [seed % 6 + 1, Math.floor(seed / 6) % 6 + 1];
}
/** The places in the order in which they are taken: from the break to the left, round the table. The last fourteen are the dead wall. */
export function wallOrder({ round, dealer }: Pick<WallCue, "round" | "dealer">): Stack[] {
  const [a, b] = diceOf(round), side = (dealer + a + b - 1) % 4, start = a + b;
  return Array.from({ length: TILES }, (_, i) => { const stack = start + (i >> 1), sides = Math.floor(stack / STACKS); return { seat: (side - sides % 4 + 4) % 4, at: stack % STACKS, upper: !(i & 1) }; });
}
/** Which of these places are still taken. Only the number of tiles that everybody sees is used. */
export function wallLeft({ left, indicators }: Pick<WallCue, "left" | "indicators">, dealt = 1) {
  const kans = Math.max(0, Math.min(4, indicators - 1)), from = Math.round(Math.max(0, TILES - DEAD - kans - left) * dealt), to = TILES - kans;
  // The indicators lie in the middle of the table. In the wall they were the upper tiles of the third stack from the break and of those after it.
  const gone = new Set(Array.from({ length: indicators }, (_, i) => TILES - 6 - i * 2));
  return { from, to, gone };
}
/** Where the next tile comes from: the end of the live wall, or of the dead one after a kan. */
export const wallHead = (cue: WallCue, rinshan = false) => { const order = wallOrder(cue), { from, to } = wallLeft(cue); return order[rinshan ? Math.min(TILES - 1, to) : Math.max(0, Math.min(TILES - 1, from - 1))]; };
/** The middle of a place, seen from its own seat. */
export const wallSpot = ({ at, upper }: Stack) => ({ x: ((STACKS - 1) / 2 - at) * WALL.gap, z: WALL.far, y: WALL.high * (upper ? 1.5 : 0.5) });
