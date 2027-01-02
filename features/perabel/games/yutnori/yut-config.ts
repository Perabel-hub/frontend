/** Every number with which Yutnori can be tuned, and where its places are. Times are milliseconds, lengths are those of the table. */

export const HOME = -1, DONE = 99, CENTRE = 22;
/** Steps of a throw: back-do is -1, do to mo are 1-5 and a stick that left the board is 0. */
export type Steps = -1 | 0 | 1 | 2 | 3 | 4 | 5;
export const NAMES: Record<number, string> = { [-1]: "빽도", 0: "낙", 1: "도", 2: "개 (윷)", 3: "걸", 4: "윷", 5: "모" };

/** The board: its spots reach HALF from its middle, and its wooden frame ends at FRAME. */
export const ACROSS = 10, DEEP = 10.6, HALF = 3.62, MIDDLE = -0.72, FRAME = 4.45, THICK = 0.55;
export const SPOTS: readonly number[] = [...Array.from({ length: 20 }, (_, i) => i), 20, 21, 22, 23, 24, 25, 26, 27, 28];
/** The four corners and the centre, at which a way may turn. */
export const isCorner = (spot: number) => spot === 0 || spot === 5 || spot === 10 || spot === 15 || spot === CENTRE;
/** Where each spot is, seen from the middle of the board. 0 is the corner at the lower right. */
export function spotAt(spot: number): [x: number, z: number] {
  const step = 2 * HALF / 5, inner = HALF / 3;
  if (spot === CENTRE) return [0, 0];
  if (spot <= 5) return [HALF, HALF - spot * step];
  if (spot <= 10) return [HALF - (spot - 5) * step, -HALF];
  if (spot <= 15) return [-HALF, -HALF + (spot - 10) * step];
  if (spot <= 19) return [-HALF + (spot - 15) * step, HALF];
  // 20, 21, 23 and 24 run from the upper right to the lower left, 25 to 28 from the upper left to the lower right.
  if (spot <= 24) return [HALF - (spot - 19) * inner, -HALF + (spot - 19) * inner];
  const k = spot - (spot < 27 ? 24 : 23);
  return [-HALF + k * inner, -HALF + k * inner];
}
/** The lines that join the spots. */
export const LINES: readonly (readonly number[])[] = [[0, 1, 2, 3, 4, 5], [5, 6, 7, 8, 9, 10], [10, 11, 12, 13, 14, 15], [15, 16, 17, 18, 19, 0], [5, 20, 21, 22, 23, 24, 15], [10, 25, 26, 22, 27, 28, 0]];
/** A way that leaves the edge of the board towards the centre. */
export const isShortcut = (path: readonly number[]) => path.some((spot) => spot >= 20 && spot <= 28);

/** How a side lies in front of the board: its name, and one well for each of its pieces. */
export const SIDE_Z = 4.2, WELL_Z = 4.84, WELL = 0.24;
export const sideX = (side: number, sides: number) => (side - (sides - 1) / 2) * (9.7 / sides);
export const sideWide = (sides: number) => Math.min(4.6, 9.5 / sides);
export function wellAt(side: number, sides: number, piece: number, pieces: number): [x: number, z: number] {
  const gap = Math.min(0.62, (sideWide(sides) - 0.12) / pieces);
  return [sideX(side, sides) + (piece - (pieces - 1) / 2) * gap, WELL_Z];
}

/** How a throw passes. The flight itself is recorded, and runs at the pace that lets every throw take the same time. */
export const throwTiming = { prepare: 200, fly: 1320, settle: 130, gather: 420 };
/** When the faces can be read. */
export const THROW_MS = throwTiming.prepare + throwTiming.fly + throwTiming.settle;
/** How long each result is the only thing that is looked at, and when the last of it has gone. What is left after the first may be played over. */
export const resultTiming: Record<Steps, { hold: number; end: number }> = {
  [-1]: { hold: 760, end: 1150 }, 0: { hold: 620, end: 900 }, 1: { hold: 460, end: 760 }, 2: { hold: 560, end: 880 }, 3: { hold: 680, end: 1100 }, 4: { hold: 1000, end: 1700 }, 5: { hold: 1500, end: 2400 },
};
/** The first step gathers itself, the last one comes to rest. */
export const hopTiming = { press: 90, first: 190, step: 148, last: 182, least: 130, land: 120, gone: 420 };
/** What a move ends with. `stop` is how long the picture holds its breath when a piece is hit. */
export const catchTiming = { high: 70, stop: 52, back: 620, hold: 760, end: 1150, apart: 84 };
export const stackTiming = { hold: 420, end: 820 };
export const doneTiming = { fly: 560, apart: 130, hold: 760, end: 1300 };
export const branchTiming = { light: 110, hold: 0, end: 900 };
/** From the last piece on: how long the show of the end is, and when the result window comes. */
export const endTiming = { spread: 900, party: 700, word: 900, result: 3100, end: 4600 };
export const pickTiming = { lift: 120, high: 0.3, wave: 46, breath: 1750 };

/** The steps of a way, each with the moment at which it lands. A long way takes a little less time for each step. */
export function hopsOf(count: number, fast = 1) {
  const step = Math.max(hopTiming.least, hopTiming.step - Math.max(0, count - 3) * 4), lands: number[] = [];
  let at = hopTiming.press;
  for (let i = 0; i < count; i++) { at += count > 1 && i === 0 ? hopTiming.first : i === count - 1 ? hopTiming.last : step; lands.push(at * fast); }
  return lands;
}
export type Outcome = { caught: number; joined: boolean; done: number };
/** How long a move is the only thing that is looked at. The server lets bots wait as long. */
export function moveMs(count: number, { caught, joined, done }: Outcome, fast = 1) {
  const way = hopsOf(count).at(-1) ?? 0;
  const after = caught ? catchTiming.hold + catchTiming.apart * (caught - 1) : done ? doneTiming.hold + doneTiming.apart * (done - 1) : joined ? stackTiming.hold : hopTiming.land;
  return (way + after) * fast;
}
export const resultMs = (steps: Steps, fast = 1) => resultTiming[steps].hold * fast;

/** How much of every show a player gets to see. */
export const shows = ["basic", "simple", "fancy"] as const;
export type Shows = (typeof shows)[number];
export const showShare: Record<Shows, { dots: number; lights: number; signs: number }> = {
  basic: { dots: 0.35, lights: 0.55, signs: 0.75 }, simple: { dots: 0.7, lights: 0.8, signs: 0.9 }, fancy: { dots: 1.15, lights: 1, signs: 1 },
};
export const FAST = 0.68;
/** What flies at most at the same time, on a computer and on a phone. */
export const budget = { wide: 520, small: 220 };

/** The colours of the four sides, as they lie on lacquered wood, and the emblem of each. */
export const sides = [
  { lacquer: 0x8e2016, glow: 0xe8694e, pale: 0xffc3ae, emblem: "phoenix" }, { lacquer: 0x17406f, glow: 0x5a9ada, pale: 0xbcd9f6, emblem: "dragon" },
  { lacquer: 0xa8730f, glow: 0xe9b548, pale: 0xffe6ae, emblem: "tiger" }, { lacquer: 0x1e5a3a, glow: 0x5fae7f, pale: 0xbfe6cd, emblem: "tortoise" },
] as const;
export type Emblem = (typeof sides)[number]["emblem"];
export const GOLD = 0xe2b25a;
