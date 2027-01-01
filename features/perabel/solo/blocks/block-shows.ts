import type { Emit, Spark, SparkLook } from "@/features/perabel/shared/effects/sparks";
import { BLOCK_COLORS, COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import { meets } from "@/features/perabel/solo/blocks/arcade/kata";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

/** The light around the board while the player clears with one block after another. */
export const HEAT = ["#35e6ff", "#4dffa6", "#ffd23f", "#ff9a3c", "#ff4f7b", "#c46bff"];
export const heatOf = (combo: number) => HEAT[Math.min(HEAT.length, Math.max(1, combo - 1)) - 1];
/** How strongly the place answers to a series of clears, from 0 to 1. */
export const warmth = (combo: number) => (combo > 1 ? Math.min(.6, .2 + combo * .05) : 0);

/** Things that happen on the board. Columns count from the left, rows from the top. */
export type Show =
  | { kind: "drop"; cells: readonly (readonly [column: number, row: number])[]; color: string; distance: number }
  | { kind: "clear"; rows: readonly { row: number; cells: readonly number[] }[] }
  | { kind: "combo"; combo: number }
  | { kind: "grand" } | { kind: "start" };

/** One kind of small thing: how many come from a cell, how fast they leave it, and how the air of the place carries them. */
type Bit = { look: SparkLook; many: number; fast: number; up?: number; size: number; life: number; tones?: readonly string[] } & Pick<Spark, "fall" | "drag" | "swirl" | "long" | "spin" | "grown">;
type Play = {
  /** What a full row falls apart into, and after how many seconds. */
  row: readonly Bit[]; wait: (cut: number, column: number) => number;
  /** What flies up where a block lands hard. */
  land: Bit;
  /** What climbs the sides of the board in a series of clears. */
  climb: Bit;
  /** The colours of the light that runs along a row, and of the rings of four rows at once. */
  sweep: string; ring: string;
  four: (emit: Emit, share: number) => void;
};
const TAU = Math.PI * 2, any = Math.random, pick = <T,>(all: readonly T[]) => all[Math.floor(any() * all.length)];
const middle = (_: number, column: number) => Math.abs(column - 4.5) * .018;
const MAPLE = ["#e2572e", "#c93a1e", "#ffae3d", "#8f1d25"], SUGAR = ["#ff8fb0", "#8fe0d2", "#ffe08a", "#fff6ea", "#b79cf2"], COIN = ["#ffd23f", "#fff2b8", "#ff9a3c"], SNOW = ["#ffffff", "#d8ecff"], FIRE = ["#ffb04a", "#ff7a2c"], PLANKTON = ["#5affd8", "#6ad4ff", "#b6ff9e"], NEON = ["#35e6ff", "#ff4fb4", "#ffd23f"];

/** Sends `many` things around the board: they start along its edge and are carried on around it. */
function whirl(emit: Emit, many: number, make: (i: number) => Omit<Spark, "x" | "y" | "z" | "vx" | "vy" | "vz">, fast: number) {
  for (let i = 0; i < many; i++) {
    const a = i / many * TAU, far = 6.4 + any() * 2.4, speed = fast * (.8 + any() * .5);
    emit({ ...make(i), x: 5 + Math.cos(a) * far, y: 9 + Math.sin(a) * far * 1.35, z: .8 + any() * 2, vx: -Math.sin(a) * speed + Math.cos(a) * speed * .25, vy: Math.cos(a) * speed * 1.2, vz: any() * 2 });
  }
}
/** Jets from the two lower corners of the board. */
function jets(emit: Emit, many: number, fast: number, make: (i: number) => Omit<Spark, "x" | "y" | "z" | "vx" | "vy" | "vz">) {
  for (let i = 0; i < many; i++) {
    const side = i % 2 ? 1 : -1;
    emit({ ...make(i), x: side > 0 ? COLUMNS + .3 : -.3, y: .4 + any(), z: .8, vx: side * (.4 + any() * 3), vy: fast * (.55 + any() * .6), vz: 1 + any() * 4, wait: Math.floor(i / 2) * .012 });
  }
}

/** What every place throws into the air. All of it leaves the board soon, so that the next block can be seen. */
const plays: Record<Theme, Play> = {
  // Bright chips of plastic and sparks of neon
  arcade: {
    row: [{ look: "streak", many: 2, fast: 17, size: .13, life: .5, drag: 2.4, long: .12 }, { look: "star", many: .5, fast: 5, size: .5, life: .55, drag: 2, tones: ["#ffffff"] }],
    wait: middle, land: { look: "streak", many: 5, fast: 12, up: .5, size: .1, life: .34, drag: 3, long: .1 }, climb: { look: "streak", many: 1, fast: 24, size: .14, life: .8, drag: .8, long: .1 }, sweep: "#fff2c0", ring: "#35e6ff",
    four(emit, share) {
      jets(emit, 54 * share, 30, i => ({ look: "streak", size: .16, life: .9, drag: .9, fall: 9, long: .11, color: NEON[i % 3] }));
      whirl(emit, 26 * share, i => ({ look: "star", size: .8, life: .8, drag: 1.6, color: NEON[i % 3] }), 9);
    },
  },
  // Drops and foam bubbles beside the water of the jelly, and the glitter of the sun
  sea: {
    row: [{ look: "bubble", many: 1, fast: 4, up: 1, size: .2, life: .9, fall: -5, drag: 1.4, swirl: .9, grown: 1.2, tones: ["#e8fbff", "#9fe8f2"] }, { look: "dot", many: 1, fast: 9, size: .14, life: .55, fall: 20, tones: ["#eafcff"] }],
    wait: (_, column) => .1 + middle(0, column), land: { look: "dot", many: 4, fast: 8, up: .8, size: .13, life: .4, fall: 26, tones: ["#eafcff", "#8fe6f5"] }, climb: { look: "bubble", many: 1, fast: 11, size: .22, life: 1, drag: .6, swirl: 1.4, tones: ["#dff8ff"] }, sweep: "#bff6ff", ring: "#fff0b8",
    four(emit, share) {
      whirl(emit, 30 * share, () => ({ look: "star", size: .7 + any() * .5, life: 1.1, drag: 1.4, color: pick(["#fff0b8", "#ffffff", "#ffd86a"]) }), 7);
      jets(emit, 40 * share, 21, i => ({ look: i % 3 ? "dot" : "bubble", size: i % 3 ? .18 : .3, life: 1.2, fall: i % 3 ? 24 : 6, drag: .4, swirl: .4, color: pick(["#eafcff", "#8fe6f5", "#ffffff"]) }));
    },
  },
  // Maple leaves that the blade throws up, with sparks along the cut
  dojo: {
    row: [{ look: "leaf", many: 1.2, fast: 7, up: .4, size: .34, life: 1.1, fall: 5, drag: 1.3, swirl: 1.5, spin: 5, grown: .8, tones: MAPLE }, { look: "ember", many: 1, fast: 12, size: .15, life: .4, fall: 16, long: .05, tones: FIRE }],
    wait: (cut, column) => (meets(cut) + (cut % 2 ? column - 4.5 : 4.5 - column) * 3) / 1000, land: { look: "leaf", many: 1.4, fast: 6, up: .7, size: .24, life: .7, fall: 6, drag: 1.8, swirl: 1, spin: 6, tones: MAPLE }, climb: { look: "leaf", many: 1, fast: 14, size: .32, life: 1.2, drag: .9, swirl: 1.8, spin: 5, grown: .8, tones: MAPLE }, sweep: "#ffe2a0", ring: "#ffcf6a",
    four(emit, share) {
      whirl(emit, 70 * share, i => ({ look: "leaf", size: .38 + any() * .2, life: 1.5, drag: .7, fall: 2, swirl: 1.2, spin: 5, grown: .9, color: MAPLE[i % 4] }), 15);
      jets(emit, 26 * share, 22, () => ({ look: "ember", size: .2, life: .8, fall: 18, long: .05, color: pick(FIRE) }));
    },
  },
  // Splinters of crystal that fly on and on, and star dust
  space: {
    row: [{ look: "star", many: 1, fast: 7, size: .42, life: .9, drag: 1.2, tones: ["#dff2ff", "#9fd4ff", "#ffffff"] }, { look: "dot", many: 1, fast: 10, size: .12, life: .8, drag: .9 }],
    wait: middle, land: { look: "star", many: 2.4, fast: 6, up: .3, size: .3, life: .5, drag: 2, tones: ["#dff2ff", "#9fd4ff"] }, climb: { look: "star", many: 1, fast: 12, size: .4, life: 1.1, drag: .5, swirl: .5 }, sweep: "#bfe4ff", ring: "#7fb8ff",
    four(emit, share) {
      for (let i = 0; i < 80 * share; i++) { const a = i * 2.4, fast = 8 + any() * 16; emit({ look: i % 3 ? "dot" : "star", x: 5 + Math.cos(a), y: 9 + Math.sin(a), z: .8, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, vz: 2 + any() * 6, size: i % 3 ? .18 : .7, life: 1.4, drag: 1, color: pick(["#dff2ff", "#8fb8ff", "#c79bff", "#ffd9a0"]) }); }
    },
  },
  // Dots that jump by whole steps, and coins for four rows
  retro: {
    row: [{ look: "pixel", many: 1.2, fast: 9, up: .9, size: .14, life: .6, fall: 30 }],
    wait: (_, column) => .29 + middle(0, column) * .3, land: { look: "pixel", many: 2.6, fast: 7, up: .8, size: .1, life: .34, fall: 34 }, climb: { look: "pixel", many: 1, fast: 17, size: .15, life: .8, fall: 6, tones: COIN }, sweep: "#d6f08e", ring: "#ffd23f",
    four(emit, share) { jets(emit, 60 * share, 25, i => ({ look: "pixel", size: i % 3 ? .17 : .3, life: 1.4, fall: 30, grown: 1, color: COIN[i % 3] })); },
  },
  // Sugar sprinkles and coffee beans out of the cream
  cafe: {
    row: [{ look: "sprinkle", many: 1.6, fast: 8, up: 1, size: .17, life: .9, fall: 17, drag: .7, spin: 9, grown: .9, tones: SUGAR }, { look: "bean", many: .3, fast: 6, up: 1.1, size: .22, life: .9, fall: 18, spin: 6, grown: .9, tones: ["#7a4a2a", "#5d3620"] }],
    wait: (_, column) => .12 + middle(0, column), land: { look: "sprinkle", many: 1.4, fast: 6, up: .9, size: .13, life: .5, fall: 20, spin: 8, tones: SUGAR }, climb: { look: "sprinkle", many: 1, fast: 18, size: .19, life: 1, fall: 10, spin: 8, grown: .9, tones: SUGAR }, sweep: "#fff0d8", ring: "#ffcf9a",
    four(emit, share) {
      for (let i = 0; i < 80 * share; i++) emit({ look: i % 7 ? "sprinkle" : "bean", x: -3 + any() * 16, y: ROWS + 1 + any() * 3, z: 1 + any() * 2.5, vx: any() * 2 - 1, vy: -1 - any() * 4, vz: 0, size: i % 7 ? .22 : .28, life: 1.6, fall: 13, drag: .6, swirl: .5, spin: 7, grown: 1, wait: any() * .35, color: i % 7 ? pick(SUGAR) : "#6d4226" });
    },
  },
  // Bubbles that rise, and plankton that lights up where the water is stirred
  deep: {
    row: [{ look: "bubble", many: 2.4, fast: 1.8, up: 1, size: .15, life: 1.2, fall: -10, drag: 1.9, swirl: 1.1, grown: 1.7, tones: ["#c8fff6", "#ffffff", "#9ff0ff"] }, { look: "bubble", many: 1.6, fast: 1.2, up: .6, size: .07, life: .9, fall: -7, drag: 2.2, swirl: .9, grown: 1.2, tones: ["#ffffff"] }, { look: "dot", many: .4, fast: 5, size: .12, life: 1, drag: 2.4, swirl: .8, tones: PLANKTON }],
    wait: (_, column) => .06 + Math.abs(column - 4.5) * .03 + any() * .34, land: { look: "bubble", many: 1.8, fast: 4, up: .6, size: .13, life: .7, fall: -9, drag: 1.8, swirl: .8, tones: ["#c8fff6"] }, climb: { look: "bubble", many: 1, fast: 9, size: .22, life: 1.3, fall: -5, drag: .8, swirl: 1.3, grown: 1.3, tones: ["#c8fff6"] }, sweep: "#9ffff0", ring: "#5affd8",
    four(emit, share) {
      whirl(emit, 60 * share, () => ({ look: "dot", size: .2 + any() * .16, life: 1.6, drag: .9, swirl: 1.1, color: pick(PLANKTON) }), 9);
      jets(emit, 44 * share, 12, () => ({ look: "bubble", size: .2 + any() * .28, life: 1.7, fall: -7, drag: 1, swirl: 1.1, grown: 1.3, color: "#d6fffa" }));
    },
  },
  // Flakes of the ice, and embers that the fire sends after them
  lodge: {
    row: [{ look: "flake", many: 1, fast: 6, up: .5, size: .26, life: 1.2, fall: 3, drag: 1.7, swirl: 1.2, spin: 2, grown: .8, tones: SNOW }, { look: "ember", many: 1, fast: 4, up: 1.2, size: .13, life: 1, fall: -8, drag: 1.1, swirl: 1.2, tones: FIRE }],
    wait: (_, column) => .2 + middle(0, column), land: { look: "flake", many: 1.5, fast: 5, up: .7, size: .18, life: .6, fall: 5, drag: 2, swirl: .8, spin: 3, tones: SNOW }, climb: { look: "ember", many: 1, fast: 11, size: .17, life: 1.3, fall: -5, drag: .7, swirl: 1.5, tones: FIRE }, sweep: "#ffd9a0", ring: "#ffb04a",
    four(emit, share) {
      whirl(emit, 40 * share, () => ({ look: "flake", size: .3 + any() * .2, life: 1.7, drag: .6, fall: 1.5, swirl: 1.2, spin: 2, grown: .9, color: pick(SNOW) }), 11);
      jets(emit, 50 * share, 16, () => ({ look: "ember", size: .18 + any() * .1, life: 1.5, fall: -4, drag: .9, swirl: 1.5, color: pick(FIRE) }));
    },
  },
};
export const sweepOf = (theme: Theme) => plays[theme].sweep;
/** When the light runs along a row, in seconds after the landing. */
export const waitOf = (theme: Theme, cut: number) => plays[theme].wait(cut, 4.5);

/** Tells the particles of a place what to do. `share` is how many of them the device can take, from 0 to 1. Places on the board count from its lower left corner. */
export function play(theme: Theme, show: Show, share: number, emit: Emit) {
  const { row, wait, land, climb, ring, four } = plays[theme];
  // A part of a thing comes now and then.
  const count = (many: number) => Math.floor(many * share + any());
  const throwBit = ({ look, fast, up = 0, size, life, tones, fall, drag, swirl, long, spin, grown }: Bit, x: number, y: number, way: number, strength: number, color: string, delay: number) => {
    const speed = fast * (.45 + any() * .75) * strength;
    emit({ fall, drag, swirl, long, spin, grown, look, x, y, z: .7 + any() * .5, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed * .8 + up * fast * .6, vz: (1 + any() * 5) * strength, size: size * (.7 + any() * .6), life: life * (.75 + any() * .4), color: tones ? pick(tones) : color, wait: delay });
  };
  const ringAt = (x: number, y: number, size: number, life: number, delay: number) => emit({ look: "ring", x, y, z: .9, vx: 0, vy: 0, vz: 0, size, life, grown: 9, wait: delay, color: ring });
  if (show.kind === "drop") {
    const bottom = Math.max(...show.cells.map(([, at]) => at)), low = show.cells.filter(([, at]) => at === bottom), strength = Math.min(1, .5 + show.distance / 16);
    // They leave to both sides of the block, flat over the ground.
    for (const [column] of low) for (let i = 0; i < count(land.many * strength); i++) throwBit(land, column + any(), ROWS - bottom - .9, any() < .5 ? .25 : Math.PI - .25, strength, show.color, 0);
    if (show.distance > 3) ringAt(low.reduce((sum, [column]) => sum + column + .5, 0) / low.length, ROWS - bottom - .8, .22 * strength, .3, 0);
  } else if (show.kind === "clear") {
    const many = show.rows.length, strength = [0, .72, .9, 1.1, 1.35][many] ?? 1.35, amount = [0, .7, .9, .9, .85][many] ?? .85;
    show.rows.forEach(({ row: at, cells }, cut) => cells.forEach((kind, column) => {
      if (kind) for (const bit of row) for (let i = 0; i < count(bit.many * amount); i++) throwBit(bit, column + any(), ROWS - at - any(), any() * TAU, strength, BLOCK_COLORS[kind - 1], wait(cut, column));
    }));
    const high = ROWS - show.rows.reduce((sum, { row: at }) => sum + at + .5, 0) / many, first = wait(0, 4.5);
    // One ring for two rows, and more of them for each further one.
    for (let i = 0; i < many - 1; i++) ringAt(5, high, .5 + i * .2, .5 + i * .1, first + i * .09);
    if (many > 3) four(emit, share);
  } else if (show.kind === "combo") {
    const color = heatOf(show.combo);
    for (let i = 0; i < Math.min(30, 6 + show.combo * 3) * share; i++) {
      const side = i % 2 ? 1 : -1, { look, tones, fast, size, life, fall, drag, swirl, long, spin, grown } = climb;
      emit({ fall, drag, swirl, long, spin, grown, look, x: side > 0 ? COLUMNS + .15 : -.15, y: any() * ROWS * .6, z: .8, vx: side * (.4 + any() * 2.4), vy: fast * (.6 + any() * .6), vz: 1 + any() * 3, size: size * (.8 + any() * .5), life: life * (.7 + any() * .5), color: tones && i % 3 ? pick(tones) : color, wait: any() * .12 });
    }
  } else if (show.kind === "grand") {
    four(emit, share);
    for (let i = 0; i < 90 * share; i++) { const a = i * 2.4, fast = 7 + i % 9 * 2; emit({ look: i % 4 ? "shard" : "star", x: 5, y: 5 + i % 9, z: 1, vx: Math.cos(a) * fast, vy: 12 + any() * 14, vz: 3 + any() * 6, size: i % 4 ? .2 : .6, life: 1.6, fall: 22, spin: 8, grown: .8, color: i % 4 ? BLOCK_COLORS[i % 7] : "#fff2b8" }); }
  } else {
    // The game begins: a ring opens over the board, and the place greets with its own things.
    ringAt(5, 9, .9, .55, 0);
    for (let i = 0; i < 26 * share; i++) { const a = i / 26 / Math.max(share, .1) * TAU; throwBit(climb, 5 + Math.cos(a) * 2, 9 + Math.sin(a) * 2, a, .8, "#ffe07a", 0); }
  }
}
