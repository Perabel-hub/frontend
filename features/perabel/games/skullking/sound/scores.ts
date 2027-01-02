import type { Piece } from "@/features/perabel/games/skullking/sound/foley-map";
import type { Desk, Room } from "@/features/perabel/games/skullking/sound/studio";
import { BURN, ENTRY_MS, SIREN_HIT, STRIKE_HIT, STRIKE_MS } from "@/features/perabel/games/skullking/effects/timings";

export const BUSES = ["ui", "card", "character", "combat", "reward", "alert", "voice"] as const;
export type Bus = (typeof BUSES)[number];
type Part = [at: number, write: (desk: Desk) => void];
export type Sound = {
  bus: Exclude<Bus, "voice">;
  /** How loud it feels beside a number card that is laid down, in dB. */
  level: number;
  /** The smaller, the more it matters: when too much is heard at once, the largest leaves first. */
  rank: number;
  /** How many different takes there are. What is heard all the time has more of them. */
  takes: number;
  room?: Room;
  /** Milliseconds until the same may be heard again. */
  every?: number;
  /** Only an ornament of something else that is heard. */
  spare?: boolean;
  /** How many steps of it sound different, such as points that are counted one after the other. */
  steps?: number;
  /** When each part of it begins, in milliseconds after the show. */
  parts: Part[];
};

const SLIDES = ["slide1", "slide4", "slide3", "slide6", "slide5", "slide7", "slide2", "slide8"] as const, TAPS = ["tap1", "tap2", "tap4", "tap3"] as const, SHOVES = ["shove1", "shove3", "shove2", "shove4"] as const;
const FLIPS = ["flip1", "flip2", "flip3"] as const, TOKENS = ["token1", "token4", "token2", "token3", "token6", "token5"] as const, BOARDS = ["board1", "board3", "board5", "board2", "board4"] as const;
const COINS = ["coin1", "coin3", "coin2"] as const, DROPS = ["drop1", "drop2", "drop4", "drop3"] as const, CLOTHS = ["cloth2", "cloth4", "cloth3", "cloth1"] as const;
const FLY = ENTRY_MS.number, HIT = ENTRY_MS.slam - 30, CAUGHT = Math.round(STRIKE_HIT * STRIKE_MS);

/** One thick card that glides over the wood and comes to rest: air and paper first, then its face, an edge, and the board below it. */
function card(d: Desk, { db = 0, heavy = 1 } = {}) {
  d.lay(d.of(SHOVES), db - 8, { ms: 165, attack: 80, release: 70, lp: 4300 });
  d.lay(d.of(SLIDES), db, { at: 110, attack: 3.5, lp: 4600 });
  d.lay(d.of(TAPS, 1), db - 6, { at: 116, attack: 4, ms: 110, lp: 3800, wet: -20 });
  d.lay(d.of(BOARDS), db - 11, { at: 114, attack: 4, ms: 130, rate: heavy, lp: 900, wet: -18 });
}
/** A pirate puts a fist with a card on the table. `skin` is the gear that moves before, the blow is always wood and paper. */
function slam(d: Desk, blow: Piece, rate = 1, db = 0) {
  d.lay(blow, db, { rate, attack: 3, lp: 1900, hit: true, wet: -16 });
  d.lay(d.of(BOARDS), db - 5, { rate: 0.9, attack: 4, lp: 900, hit: true });
  d.lay(d.of(TAPS), db - 5, { attack: 3, lp: 4200 });
}
/** Points, a token or a coin on wood, warm and short. */
const token = (d: Desk, db = 0, more: Parameters<Desk["lay"]>[2] = {}) => d.lay(d.of(TOKENS), db, { attack: 6, lp: 2600, ...more });
const coin = (d: Desk, db = 0, at = 0, further = 0) => d.lay(d.of(COINS, further), db, { at, rate: 0.8, attack: 4, ms: 190, release: 130, lp: 3900, pan: further % 2 ? 0.1 : -0.1 });
const drops = (d: Desk, db: number, times: number[]) => times.forEach((at, i) => d.lay(d.of(DROPS, i), db - i * 1.5, { at, rate: d.some(0.85, 1.15), attack: 4, lp: 2600, wet: -7, spare: i > 1, pan: d.some(-0.25, 0.25) }));
const flap = (d: Desk, db: number, at = 0, further = 0, pan = 0) => d.lay(d.of(CLOTHS, further), db, { at, ms: 190, attack: 22, release: 110, lp: 3600, pan });

const pirate = (gear: (d: Desk) => void, blow: Piece, rate: number, after: (d: Desk) => void): Sound => ({ bus: "character", level: 1, rank: 4, takes: 2, room: "cabin", parts: [[HIT - 250, gear], [HIT, (d) => { slam(d, blow, rate); after(d); }]] });
const number = (tint: (d: Desk) => void, heavy = 1): Sound => ({ bus: "card", level: 0, rank: 5, takes: 8, room: "cabin", parts: [[FLY - 110, (d) => { card(d, { heavy }); tint(d); }]] });

/**
 * Everything that is heard in Skull King, and of what it is made. The times are those of the pictures.
 * A level says how loud something feels beside a number card; `levels.ts` holds what each recipe needs to be exactly that loud.
 */
export const SOUNDS = {
  // What the player does.
  hover: { bus: "ui", level: -12, rank: 6, takes: 6, every: 70, spare: true, parts: [[0, (d) => { d.lay(d.of([...FLIPS, ...SHOVES]), 0, { from: 40, ms: 62, attack: 16, release: 38, lp: 2800 }); }]] },
  pick: { bus: "ui", level: -6, rank: 2, takes: 6, every: 50, parts: [[0, (d) => { d.lay(d.of(FLIPS), 0, { from: 15, ms: 100, attack: 5, release: 60, lp: 4200 }); d.lay(d.of(TAPS), -9, { at: 28, ms: 80, attack: 6, lp: 2400 }); d.air(100, [420, 1100, 700], -14); }]] },
  unpick: { bus: "ui", level: -9, rank: 2, takes: 5, every: 50, parts: [[0, (d) => { d.lay(d.of(SHOVES), -2, { from: 30, ms: 75, attack: 10, release: 45, rate: 0.9, lp: 2200 }); d.lay(d.of(TAPS, 1), -3, { at: 42, ms: 75, attack: 7, rate: 0.9, lp: 1700 }); }]] },
  press: { bus: "ui", level: -8, rank: 2, takes: 5, every: 50, parts: [[0, (d) => token(d, 0, { ms: 75, lp: 2200 })]] },
  bidPick: { bus: "ui", level: -9, rank: 2, takes: 5, every: 50, parts: [[0, (d) => { token(d, 0, { ms: 72, rate: 1.1, attack: 4, lp: 2000 }); d.lay(d.of(SHOVES), -13, { ms: 70, attack: 15, lp: 2400 }); }]] },
  bidSet: { bus: "ui", level: -5, rank: 2, takes: 5, parts: [[0, (d) => { token(d, 0, { ms: 145, rate: 0.92 }); d.lay(d.of(BOARDS), -8, { ms: 130, attack: 5, lp: 800 }); }]] },
  // What the player must not miss. Nothing of it is repeated.
  turn: { bus: "alert", level: 1, rank: 1, takes: 3, room: "cabin", every: 900, parts: [[0, (d) => { token(d, -9, { rate: 0.8, ms: 120, attack: 8, lp: 1500 }); d.ring(330, 230, -3, { attack: 9, brass: true }); d.ring(494, 190, -8, { at: 75, attack: 12, brass: true }); }]] },
  hurry: { bus: "alert", level: 0, rank: 1, takes: 2, room: "cabin", every: 5000, parts: [[0, (d) => { for (const at of [0, 190]) { token(d, -7, { at, rate: 0.72, ms: 130, attack: 8, lp: 1400 }); d.ring(294, 200, -6, { at, attack: 10 }); } }]] },
  // Cards.
  red: number((d) => d.air(190, [700, 1300, 500], -19, { at: 130, spare: true })),
  blue: number((d) => d.lay(d.of(DROPS), -14, { at: 170, attack: 5, lp: 2200, spare: true })),
  yellow: number((d) => d.lay(d.of(COINS), -19, { at: 150, rate: 0.75, attack: 6, ms: 120, lp: 3000, spare: true })),
  black: number((d) => d.lay(d.of(BOARDS, 2), -11, { at: 116, attack: 5, lp: 700, rate: 0.8 }), 0.88),
  fourteen: { bus: "card", level: -4, rank: 5, takes: 2, room: "clear", spare: true, parts: [[FLY + 90, (d) => { coin(d, -2); d.ring(440, 420, -7, { attack: 20, brass: true, wet: -12 }); }]] },
  cut: { bus: "card", level: -5, rank: 5, takes: 2, spare: true, parts: [[FLY + 30, (d) => { d.lay(d.of(SHOVES), 0, { ms: 130, attack: 18, lp: 3000 }); d.lay("scrape", -9, { ms: 150, attack: 30, rate: 0.9, lp: 1800 }); }]] },
  dealt: { bus: "card", level: -8, rank: 5, takes: 8, every: 30, parts: [[0, (d) => { d.lay(d.of([...SHOVES, ...FLIPS]), 0, { ms: 120, attack: 14, release: 70, lp: 4600 }); }]] },
  shuffle: { bus: "card", level: -4, rank: 5, takes: 2, room: "cabin", parts: [[0, (d) => d.lay(d.of(SHOVES), -5, { ms: 190, attack: 40, lp: 4200 })], [220, (d) => d.lay(d.of(["riffle", "riffle2"] as const), 0, { ms: 300, attack: 22, release: 90, lp: 4800 })], [520, (d) => { d.lay("tap1", 0, { lp: 3600 }); d.lay("thud1", -5, { ms: 130, attack: 5, lp: 1100 }); d.lay("tap2", -5, { at: 70, lp: 3000, spare: true }); }]] },
  gather: { bus: "card", level: -3, rank: 5, takes: 4, room: "cabin", parts: [[60, (d) => [0, 75, 160].forEach((at, i) => d.lay(d.of(SHOVES, i), -4 - i, { at, ms: 210, attack: 45, release: 110, lp: 4400, pan: (i - 1) * 0.12 }))], [400, (d) => { d.lay(d.of(TAPS), 0, { attack: 4, lp: 3400 }); d.lay(d.of(TAPS, 2), -6, { at: 62, attack: 5, lp: 2800 }); d.lay(d.of(BOARDS), -11, { attack: 6, ms: 120, lp: 800 }); }]] },
  slide: { bus: "card", level: -8, rank: 5, takes: 3, parts: [[0, (d) => d.lay(d.of(SHOVES), 0, { ms: 260, attack: 60, release: 140, lp: 3000 })]] },
  // Who comes onto the table.
  sword: pirate((d) => { d.lay("leather1", -5, { ms: 300, attack: 50, lp: 2600 }); d.lay("sweep1", -13, { at: 70, ms: 190, attack: 70, release: 90, lp: 1700 }); }, "thud1", 0.95, (d) => d.lay("latch", -12, { at: 45, rate: 0.78, attack: 6, lp: 2800, spare: true })),
  anchor: pirate((d) => { d.lay("creak3", -12, { rate: 0.75, ms: 270, attack: 60, lp: 1400 }); for (const [i, at] of [20, 95, 165].entries()) d.lay(d.of(COINS, i), -13, { at, rate: 0.5, ms: 110, attack: 6, lp: 2000 }); }, "thud2", 0.84, (d) => d.lay("pot1", -12, { at: 12, rate: 0.62, ms: 330, attack: 10, release: 270, lp: 800 })),
  powder: pirate((d) => { d.lay("belt2", -8, { ms: 260, attack: 40, lp: 3000 }); d.air(240, [1200, 1900, 900], -18, { spare: true }); }, "thud3", 0.9, (d) => d.air(330, [420, 300, 150], -5, { attack: 14, release: 290, hit: true, wet: -16 })),
  curse: pirate((d) => { d.lay("cloth1", -5, { ms: 290, attack: 70, lp: 1900 }); d.air(260, [330, 620, 300], -12, { narrow: 2.5, wet: -12 }); }, "thud1", 0.8, (d) => { d.lay("creak2", -13, { at: 40, rate: 0.72, ms: 330, attack: 50, release: 200, lp: 1200 }); d.air(320, [420, 360, 200], -12, { at: 20, wet: -12, spare: true }); }),
  twin: pirate((d) => { for (const [i, at] of [0, 95].entries()) d.lay(i ? "sweep2" : "sweep1", -9, { at, ms: 160, attack: 55, release: 80, lp: 1900, pan: i ? 0.18 : -0.18 }); d.lay("belt1", -10, { at: 40, lp: 2600 }); }, "thud3", 1.02, (d) => d.lay("scrape", -14, { at: 35, rate: 0.85, ms: 190, attack: 25, lp: 1900, spare: true })),
  mermaid: { bus: "character", level: 1, rank: 4, takes: 2, room: "clear", parts: [[50, (d) => { d.lay(d.of(["bubble1", "bubble2"] as const), -6, { attack: 30, lp: 1800, wet: -14 }); }], [290, (d) => { d.lay(d.of(["splash3", "splash1"] as const), -2, { rate: 0.86, ms: 520, attack: 45, release: 330, lp: 3000, wet: -13 }); d.lay("run1", -9, { ms: 850, attack: 260, release: 420, lp: 2400 }); d.ring(392, 620, -12, { at: 120, attack: 110, wet: -7 }); d.ring(523, 560, -16, { at: 230, attack: 120, wet: -7, spare: true }); }], [ENTRY_MS.splash, (d) => { d.lay(d.of(TAPS), -6, { attack: 5, lp: 3000 }); drops(d, -7, [60, 170, 300]); }]] },
  king: { bus: "character", level: 3, rank: 4, takes: 1, room: "deep", parts: [
    [0, (d) => { d.lay("run2", -3, { rate: 0.72, ms: 1700, attack: 620, release: 500, lp: 520 }); d.lay("creak2", -10, { at: 240, rate: 0.55, ms: 620, attack: 120, release: 260, lp: 1000, wet: -12 }); d.lay("creak1", -11, { at: 930, rate: 0.5, ms: 620, attack: 140, release: 260, lp: 900, wet: -12 }); }],
    [560, (d) => { [0, 170, 320, 455, 620, 790].forEach((at, i) => d.lay(d.of(COINS, i), -12 + i * 0.5, { at, rate: 0.46 + (i % 3) * 0.04, ms: 190, attack: 8, lp: 1700, wet: -12, spare: i % 2 === 1, pan: i % 2 ? 0.1 : -0.1 })); d.air(1000, [120, 260, 480], -6, { narrow: 0.9, attack: 700, release: 260 }); }],
    [ENTRY_MS.abyss - 40, (d) => { d.lay("thud2", 0, { rate: 0.72, attack: 8, lp: 1300, hit: true, wet: -9 }); d.lay("board2", -3, { rate: 0.7, attack: 9, lp: 750, hit: true }); d.lay("tap1", -8, { attack: 5, lp: 2600 }); d.air(420, [330, 230, 140], -6, { attack: 16, release: 380, hit: true, wet: -12 }); d.ring(147, 620, -9, { attack: 18, brass: true, wet: -10 }); d.ring(220, 520, -14, { attack: 24, brass: true, wet: -10 }); }],
    [ENTRY_MS.abyss + 210, (d) => { d.lay("creak3", -16, { rate: 0.6, ms: 380, attack: 90, lp: 900, wet: -12, spare: true }); d.lay("coin3", -17, { at: 90, rate: 0.48, attack: 8, lp: 1600, wet: -10, spare: true }); }]] },
  flag: { bus: "character", level: -2, rank: 4, takes: 3, parts: [[330, (d) => { flap(d, 0, 0, 0, -0.1); flap(d, -3, 150, 1, 0.1); flap(d, -7, 290, 2); d.air(460, [300, 720, 330], -9); }], [ENTRY_MS.flag - 10, (d) => { token(d, -7, { rate: 1.25, ms: 90, lp: 2200 }); d.lay(d.of(TAPS), -5, { attack: 5, lp: 3000 }); }]] },
  loot: { bus: "character", level: 0, rank: 4, takes: 3, room: "cabin", parts: [[FLY, (d) => { d.lay("leather1", -1, { ms: 300, attack: 5, lp: 2400 }); d.lay("thud1", -7, { ms: 170, attack: 5, lp: 900 }); d.lay("purse", -9, { at: 45, rate: 0.76, attack: 6, lp: 3400 }); coin(d, -11, 190, 1); d.ring(523, 260, -17, { at: 60, attack: 14, brass: true }); }], [FLY + 300, (d) => d.lay("hinge", -13, { rate: 1.15, ms: 210, attack: 40, lp: 1700, spare: true })]] },
  kraken: { bus: "character", level: 2, rank: 4, takes: 1, room: "deep", parts: [
    [0, (d) => { d.lay("run2", -2, { rate: 0.6, ms: 1500, attack: 600, release: 380, lp: 480 }); d.lay("bubble4", -8, { at: 80, rate: 0.6, ms: 1200, attack: 260, release: 420, lp: 800, wet: -12 }); d.air(1400, [130, 340, 210], -7, { narrow: 1.2 }); }],
    [680, (d) => { d.lay("creak1", -9, { rate: 0.5, ms: 680, attack: 170, release: 280, lp: 900, wet: -14 }); d.lay("wet1", -7, { at: 180, rate: 0.55, ms: 560, attack: 110, release: 260, lp: 1100, wet: -14 }); }],
    [ENTRY_MS.kraken - 60, (d) => { d.lay("plunge", 0, { rate: 0.78, attack: 26, lp: 1100, hp: 90, hit: true, wet: -12 }); d.lay("splash2", -6, { rate: 0.68, attack: 35, release: 500, lp: 1800, wet: -12 }); d.lay("board2", -7, { at: 40, rate: 0.75, attack: 8, lp: 700, hit: true }); }],
    [ENTRY_MS.kraken + 260, (d) => d.lay("bubble1", -10, { rate: 0.62, attack: 60, release: 500, lp: 900, wet: -10 })]] },
  whale: { bus: "character", level: 2, rank: 4, takes: 1, room: "deep", parts: [
    [0, (d) => { d.moan(147, 165, 1250, -3, { wet: -8 }); d.lay("run1", -12, { ms: 1100, attack: 500, release: 500, lp: 1400 }); }],
    [180, (d) => d.lay("splash4", -6, { rate: 0.78, attack: 130, release: 620, lp: 2200, wet: -14, pan: -0.15 })],
    [1120, (d) => { d.lay("wave3", 0, { rate: 0.88, ms: 1500, attack: 130, release: 1000, lp: 2600, pan: 0.1 }); d.lay("plunge", -5, { at: 70, rate: 0.66, attack: 40, release: 420, lp: 900, hp: 90, hit: true, wet: -14 }); }],
    [1560, (d) => { d.moan(131, 98, 900, -12, { wet: -8, spare: true }); drops(d, -11, [150, 330, 560, 800]); }]] },
  tigressPirate: { bus: "character", level: 1, rank: 4, takes: 2, room: "cabin", parts: [[BURN.wait, (d) => { d.lay(d.of(FLIPS), -3, { attack: 12, lp: 4000 }); d.air(BURN.ms, [380, 950, 420], -8, { attack: 240 }); d.lay(d.of(SHOVES), -9, { at: 240, ms: 260, attack: 70, lp: 2800 }); }], [ENTRY_MS.burn - 260, (d) => d.lay("leather3", -6, { attack: 40, lp: 2600 })], [ENTRY_MS.burn - 30, (d) => { slam(d, "thud3", 1, -1); d.lay("latch", -13, { at: 40, rate: 0.75, attack: 7, lp: 2400, spare: true }); }]] },
  tigressFlag: { bus: "character", level: -1, rank: 4, takes: 2, parts: [[BURN.wait, (d) => { d.lay(d.of(FLIPS), -3, { attack: 12, lp: 4000 }); d.air(BURN.ms, [420, 1000, 380], -9, { attack: 200 }); }], [BURN.wait + 420, (d) => { flap(d, -1); flap(d, -5, 170, 1); d.air(520, [300, 680, 320], -10); }], [ENTRY_MS.furl, (d) => d.lay(d.of(TAPS), -4, { attack: 5, lp: 2800 })]] },
  // What they do to each other.
  net: { bus: "combat", level: 1, rank: 4, takes: 3, room: "cabin", parts: [[0, (d) => { d.lay(d.of(["belt3", "belt2"] as const), -3, { ms: 280, attack: 35, release: 130, lp: 3200 }); d.lay("sweep1", -11, { at: 40, ms: 230, attack: 90, release: 120, lp: 1500 }); }], [CAUGHT, (d) => { d.lay("cloth3", -2, { ms: 210, attack: 8, lp: 2400 }); d.lay(d.of(["splash1", "splash3"] as const), -8, { ms: 300, attack: 18, release: 200, lp: 2600 }); d.lay("creak3", -9, { at: 90, rate: 0.9, ms: 190, attack: 40, release: 90, lp: 1700 }); d.lay(d.of(BOARDS), -9, { attack: 7, lp: 800, hit: true }); }]] },
  claw: { bus: "combat", level: 1, rank: 4, takes: 3, room: "cabin", parts: [[0, (d) => d.lay("leather2", -10, { rate: 0.85, attack: 60, lp: 2000 })], [CAUGHT - 70, (d) => { [0, 42, 84].forEach((at, i) => d.lay(i % 2 ? "sweep2" : "sweep1", i === 2 ? -6 : -11, { at, ms: 130, attack: 32, release: 75, rate: 0.9 - i * 0.07, lp: 1700, pan: (i - 1) * 0.12 })); d.lay("scrape", -12, { at: 40, rate: 0.8, ms: 210, attack: 40, release: 120, lp: 1700 }); }], [CAUGHT + 20, (d) => { d.lay("thud2", 0, { rate: 0.85, attack: 5, lp: 1400, hit: true, wet: -15 }); d.lay("belt1", -9, { at: 30, attack: 8, lp: 2400 }); d.lay(d.of(BOARDS), -6, { rate: 0.85, attack: 6, lp: 800, hit: true }); }]] },
  clawEnd: { bus: "combat", level: 0, rank: 4, takes: 1, room: "deep", parts: [[0, (d) => { d.lay("thud2", 0, { rate: 0.75, attack: 9, lp: 1000, hit: true, wet: -10 }); d.lay("creak2", -10, { at: 60, rate: 0.6, ms: 460, attack: 80, release: 260, lp: 950, wet: -12 }); d.air(420, [320, 240, 150], -8, { attack: 20, release: 380 }); }]] },
  swirl: { bus: "combat", level: 1, rank: 4, takes: 2, room: "clear", parts: [[0, (d) => { d.air(820, [230, 820, 260], -4, { narrow: 1.5, attack: 260, release: 440 }); d.lay("run1", -6, { ms: 800, attack: 240, release: 400, lp: 2000 }); d.lay("bubble3", -8, { at: 60, ms: 640, attack: 120, release: 260, lp: 1700 }); }], [CAUGHT + 20, (d) => { d.lay("plunge", -2, { rate: 0.95, ms: 480, attack: 45, release: 330, lp: 1200, hp: 100, wet: -14 }); d.lay("bubble1", -5, { at: 110, rate: 0.8, attack: 50, release: 380, lp: 1400, wet: -12 }); }]] },
  siren: { bus: "combat", level: 2, rank: 4, takes: 1, room: "clear", parts: [[0, (d) => { d.air(1250, [420, 560, 440], -3, { narrow: 7, attack: 420, release: 560, wet: -5, pan: -0.15 }); d.air(1150, [630, 840, 660], -8, { at: 120, narrow: 8, attack: 420, release: 520, wet: -5, pan: 0.15 }); d.ring(220, 1250, -11, { attack: 320, wet: -8 }); d.ring(330, 1150, -14, { at: 90, attack: 320, wet: -8 }); }], [380, (d) => d.lay("run1", -8, { ms: 1000, attack: 420, release: 420, lp: 1900 })], [SIREN_HIT - 60, (d) => { d.lay("wave4", 0, { ms: 1350, attack: 120, release: 950, lp: 2800 }); d.lay("plunge", -7, { at: 50, rate: 0.85, attack: 40, release: 360, lp: 1000, hp: 90, hit: true }); drops(d, -9, [420, 610, 830]); d.ring(440, 620, -14, { at: 260, attack: 90, wet: -6 }); }]] },
  swallow: { bus: "combat", level: 1, rank: 4, takes: 1, room: "deep", parts: [[0, (d) => { [0, 190, 400].forEach((at, i) => d.lay(d.of(SHOVES, i), -7 - i * 2, { at, ms: 330, attack: 90, release: 190, rate: 0.85 - i * 0.08, lp: 2600 - i * 600 })); d.air(1500, [240, 620, 120], -1, { narrow: 1.3, attack: 480, release: 900 }); d.lay("run2", -5, { rate: 0.8, ms: 1500, attack: 420, release: 850, lp: 900 }); d.lay("bubble4", -8, { at: 260, rate: 0.75, ms: 1100, attack: 220, release: 600, lp: 1200 }); }], [1250, (d) => d.lay("bubble2", -11, { rate: 0.66, attack: 40, release: 300, lp: 900, wet: -8 })]] },
  washed: { bus: "combat", level: 0, rank: 4, takes: 1, room: "clear", parts: [[60, (d) => { d.lay("wave1", 0, { ms: 1350, attack: 320, release: 850, lp: 2600 }); d.lay(d.of(SHOVES), -11, { at: 380, ms: 330, attack: 90, lp: 2400 }); drops(d, -11, [760, 930]); }]] },
  rivalWhale: { bus: "combat", level: 1, rank: 4, takes: 1, room: "deep", parts: [[300, (d) => { d.lay("bubble4", -6, { rate: 0.62, ms: 800, attack: 200, release: 380, lp: 900 }); d.air(850, [140, 320, 190], -6, { narrow: 1.2 }); }], [1300, (d) => { d.lay("wave3", 0, { ms: 1400, attack: 150, release: 950, lp: 2300 }); d.moan(139, 104, 950, -9, { wet: -8 }); }]] },
  rivalKraken: { bus: "combat", level: 1, rank: 4, takes: 1, room: "deep", parts: [[200, (d) => { d.air(1400, [330, 260, 120], -2, { narrow: 1.2, attack: 420, release: 800 }); d.lay("bubble4", -5, { rate: 0.58, ms: 1300, attack: 200, release: 620, lp: 850, wet: -14 }); d.lay("wet1", -9, { at: 250, rate: 0.55, ms: 600, attack: 120, release: 300, lp: 1000 }); }]] },
  // The course of the game.
  start: { bus: "card", level: -4, rank: 6, takes: 1, room: "cabin", parts: [[0, (d) => { d.lay("wave1", -3, { rate: 0.85, ms: 1850, attack: 520, release: 900, lp: 1100 }); d.lay("creak2", -12, { at: 180, rate: 0.68, ms: 560, attack: 120, release: 260, lp: 1100 }); }], ...[220, 520, 800, 1060].map((at, i): Part => [at, (d) => d.air(230, [330, 760, 360], -9, { attack: 45, release: 170, pan: i % 3 ? 0.2 : -0.2 })]), [1480, (d) => d.lay("latch", -7, { rate: 0.75, attack: 6, lp: 2000 })]] },
  round: { bus: "card", level: -5, rank: 6, takes: 2, parts: [[0, (d) => { d.lay("flip1", 0, { attack: 25, release: 170, lp: 3600 }); d.lay(d.of(SHOVES), -7, { at: 150, ms: 260, attack: 70, lp: 2800 }); }], [1000, (d) => { token(d, -4, { rate: 0.85, lp: 1900 }); d.ring(330, 320, -11, { attack: 14 }); }]] },
  seal: { bus: "ui", level: -7, rank: 5, takes: 4, every: 90, parts: [[230, (d) => { d.lay(d.of(BOARDS), 0, { ms: 140, attack: 6, lp: 1100 }); d.lay("leather3", -7, { ms: 190, attack: 14, lp: 1900 }); }]] },
  unseal: { bus: "card", level: -3, rank: 5, takes: 2, room: "cabin", parts: [[0, (d) => { d.lay(d.of(["fan1", "fan2"] as const), 0, { ms: 320, attack: 35, release: 120, lp: 4200 }); }], [250, (d) => { token(d, -2, { rate: 0.9 }); d.lay(d.of(BOARDS), -8, { attack: 5, lp: 800 }); }]] },
  won: { bus: "reward", level: -4, rank: 5, takes: 5, room: "cabin", parts: [[0, (d) => { token(d, 0, { rate: 0.95 }); d.lay(d.of(SHOVES), -8, { at: 50, ms: 190, attack: 50, lp: 3200 }); token(d, -6, { at: 120, rate: 1.06 }); }]] },
  wonPirate: { bus: "reward", level: -8, rank: 6, takes: 2, spare: true, parts: [[130, (d) => d.lay(d.of(["leather2", "leather3"] as const), 0, { attack: 25, lp: 2200 })]] },
  wonMermaid: { bus: "reward", level: -8, rank: 6, takes: 2, room: "clear", spare: true, parts: [[90, (d) => drops(d, 0, [0, 150, 330])]] },
  wonKing: { bus: "reward", level: -6, rank: 6, takes: 1, room: "deep", spare: true, parts: [[90, (d) => { d.lay("creak3", -4, { rate: 0.62, ms: 360, attack: 90, lp: 900, wet: -12 }); d.ring(147, 480, -3, { attack: 40, brass: true, wet: -10 }); }]] },
  wonFlag: { bus: "reward", level: -9, rank: 6, takes: 2, spare: true, parts: [[90, (d) => { flap(d, 0); flap(d, -5, 160, 1); }]] },
  lost: { bus: "reward", level: -6, rank: 5, takes: 1, parts: [[0, (d) => d.lay("wave1", 0, { rate: 0.9, ms: 1100, attack: 300, release: 700, lp: 1400 })]] },
  /** Cards that bring a bonus, one after the other. What grows is how rich it is, and after the fourth nothing does. */
  bonus: { bus: "reward", level: -1, rank: 5, takes: 3, steps: 4, parts: [[0, (d) => { d.lay("leather3", -9, { attack: 12, lp: 2200 }); coin(d, 0, 20); if (d.step > 1) coin(d, -5, 105, 1); d.ring([330, 370, 415, 440][d.step], 300, -9, { at: 15, attack: 14, brass: true }); }]] },
  /** They all arrive at their player. */
  purse: { bus: "reward", level: -1, rank: 5, takes: 3, room: "cabin", parts: [[0, (d) => { d.lay("leather1", -5, { ms: 260, attack: 8, lp: 2000 }); d.lay("purse", 0, { at: 25, rate: 0.76, attack: 6, lp: 3400 }); coin(d, -6, 210, 1); }]] },
  count: { bus: "reward", level: -8, rank: 5, takes: 5, steps: 5, every: 45, parts: [[0, (d) => { token(d, 0, { ms: 78, rate: 0.96 + d.step * 0.02, lp: 2300 }); if (d.step < 3) d.lay(d.of(FLIPS), -10, { ms: 80, attack: 12, lp: 2600, spare: true }); }]] },
  total: { bus: "reward", level: -4, rank: 5, takes: 2, room: "cabin", parts: [[0, (d) => { token(d, 0, { rate: 0.8 }); d.lay(d.of(BOARDS), -4, { attack: 5, lp: 900, wet: -16 }); }]] },
  hit: { bus: "reward", level: 0, rank: 4, takes: 3, room: "cabin", parts: [[330, (d) => { token(d, -1, { rate: 0.9 }); d.lay(d.of(BOARDS), -7, { attack: 6, lp: 850 }); coin(d, -5, 100); d.ring(330, 480, -7, { at: 90, attack: 20, brass: true, wet: -14 }); d.ring(494, 420, -11, { at: 170, attack: 24, brass: true, wet: -14 }); coin(d, -9, 260, 1); }]] },
  zero: { bus: "reward", level: 1, rank: 4, takes: 2, room: "clear", parts: [[120, (d) => d.lay("wave1", -9, { ms: 900, attack: 320, release: 480, lp: 1500 })], [950, (d) => { token(d, -1, { rate: 0.85 }); d.lay("leather1", -8, { ms: 240, attack: 10, lp: 2000 }); coin(d, -4, 100); coin(d, -8, 250, 1); for (const [i, hz] of [294, 440, 587].entries()) d.ring(hz, 620, -8 - i * 3, { at: 80 + i * 80, attack: 24, brass: true, wet: -11 }); }]] },
  /** Nobody is laughed at: a token is put down, and that is all. */
  miss: { bus: "reward", level: -4, rank: 5, takes: 4, parts: [[170, (d) => { d.lay(d.of(SHOVES), -5, { ms: 180, attack: 45, lp: 2400 }); token(d, 0, { at: 120, rate: 0.84, attack: 5, lp: 1500 }); d.ring(196, 210, -8, { at: 125, attack: 14 }); }]] },
  pact: { bus: "reward", level: -5, rank: 5, takes: 2, parts: [[60, (d) => { d.lay("leather2", 0, { attack: 20, lp: 2400 }); d.lay("click2", -12, { at: 210, rate: 0.75, attack: 6, lp: 2200 }); }]] },
  pactPaid: { bus: "reward", level: -1, rank: 5, takes: 1, room: "cabin", parts: [[440, (d) => d.lay("latch", -6, { rate: 0.8, attack: 5, lp: 2400 })], [560, (d) => { d.lay("purse", 0, { rate: 0.76, attack: 8, lp: 3400 }); coin(d, -5, 230, 1); d.ring(392, 480, -9, { at: 60, attack: 24, brass: true, wet: -14 }); }]] },
  pactLost: { bus: "reward", level: -6, rank: 5, takes: 1, parts: [[700, (d) => { d.lay("belt1", -4, { attack: 10, lp: 2200 }); token(d, 0, { at: 90, rate: 0.82, attack: 5, lp: 1500 }); }]] },
  climb: { bus: "reward", level: -7, rank: 5, takes: 2, parts: [[0, (d) => { d.lay(d.of(SHOVES), -2, { ms: 300, attack: 80, release: 150, lp: 2800 }); token(d, -1, { at: 260, lp: 2200 }); }]] },
  // The end of the game.
  /** The last ones are called up: a small token each on a board. */
  rank: { bus: "reward", level: -4, rank: 4, takes: 4, steps: 5, parts: [[0, (d) => { token(d, 0, { rate: 0.86 + d.step * 0.03 }); d.lay(d.of(BOARDS), -7, { attack: 5, lp: 850 }); }]] },
  /** The third and the second. */
  podium: { bus: "reward", level: -2, rank: 4, takes: 2, steps: 2, room: "cabin", parts: [[0, (d) => { token(d, -1, { rate: 0.9, wet: -16 }); d.lay("thud1", -5, { attack: 6, lp: 1100, wet: -15 }); d.ring(d.step ? 330 : 262, 420, -7, { at: 30, attack: 18, brass: true, wet: -13 }); if (d.step) coin(d, -9, 120); }]] },
  /** The winner. One who has won hears more gold. */
  crown: { bus: "reward", level: 2, rank: 3, takes: 1, steps: 2, room: "clear", parts: [[0, (d) => { d.lay("thud2", -2, { rate: 0.85, attack: 8, lp: 1200, wet: -14 }); d.lay("latch", -8, { at: 110, rate: 0.72, attack: 7, lp: 2400 }); d.lay("purse", -4, { at: 300, rate: 0.76, attack: 10, lp: 3400, wet: -14 }); for (const [i, hz] of [196, 294, 392, 494].entries()) d.ring(hz, 1250, -5 - i * 2.5, { at: 260 + i * 70, attack: 60, brass: true, wet: -9, pan: (i % 2 ? 1 : -1) * 0.12 }); if (d.step) [520, 700, 930].forEach((at, i) => coin(d, -8 - i * 2, at, i)); }]] },
  /** A chest is put down, its lock gives way, it opens, and what is in it shines. */
  final: { bus: "reward", level: 3, rank: 3, takes: 1, room: "clear", parts: [[0, (d) => d.lay("wave1", -9, { rate: 0.8, ms: 1500, attack: 500, release: 700, lp: 900 })], [960, (d) => { d.lay("leather1", -11, { ms: 200, attack: 30, lp: 1600 }); d.lay("thud2", 0, { at: 40, rate: 0.72, attack: 8, lp: 1200, hit: true, wet: -12 }); d.lay("board2", -5, { at: 42, rate: 0.75, attack: 8, lp: 800, hit: true }); }], [1260, (d) => { d.lay("latch", -4, { rate: 0.72, attack: 6, lp: 2600, wet: -15 }); d.lay("click2", -9, { at: 150, rate: 0.7, attack: 6, lp: 2200 }); }], [1680, (d) => { d.lay("hinge", -4, { rate: 0.85, attack: 70, release: 320, lp: 1900, wet: -15 }); d.lay("purse", -5, { at: 330, rate: 0.76, attack: 14, lp: 3400, wet: -13 }); coin(d, -8, 600); coin(d, -10, 820, 1); coin(d, -12, 1090, 2); for (const [i, hz] of [196, 294, 392, 587].entries()) d.ring(hz, 1600, -6 - i * 2.5, { at: 180 + i * 90, attack: 130, brass: true, wet: -8, pan: (i % 2 ? 1 : -1) * 0.15 }); }], [3520, (d) => { coin(d, -11); d.ring(392, 900, -11, { attack: 90, brass: true, wet: -8 }); d.ring(494, 850, -13, { at: 90, attack: 90, brass: true, wet: -8 }); }]] },
} satisfies Record<string, Sound>;
export type Score = keyof typeof SOUNDS;
export const scoreNames = Object.keys(SOUNDS) as Score[];
export const soundOf = (name: Score): Sound => SOUNDS[name];
