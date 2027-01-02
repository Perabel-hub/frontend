/** What is heard in Yutnori: for every sound how many variants there are, how loud it is among the others, and how one is made. */
import { add, air, body, empty, filter, room, rustle, soften } from "../janggi-sounds/wood.mjs";
import { RATE, studio } from "../petris-music/studio.mjs";

const TAU = Math.PI * 2;
/** A stick of birch rings like a free bar: short, bright and hollow because one side is flat. */
const STICK = (hz, long = 1) => [[hz, 1, 0.026 * long], [hz * 1.62, 0.5, 0.017 * long], [hz * 2.74, 0.42, 0.011 * long], [hz * 4.1, 0.16, 0.006 * long]];
/** The board of walnut under its paper */
const BOARD = [[164, 0.55, 0.04], [271, 0.9, 0.038], [418, 0.8, 0.03], [655, 0.5, 0.021]];
const onset = (x) => { let most = 0; for (const v of x) most = Math.max(most, Math.abs(v)); return x.slice(Math.max(0, x.findIndex((v) => Math.abs(v) > most * 0.45) - 30)); };
const clean = (x, { hp = 110, lp = 7800, sharp = -3 } = {}) => filter(filter(filter(filter(x, "hp", hp), "hp", hp), "lp", lp), "bell", 3400, 0.8, sharp);
const TAPS = ["tap1", "tap2", "tap3", "tap4", "token1", "token2", "token3", "token4", "token5", "token6"], KNOCKS = ["board1", "board2", "board3", "board4", "board5", "thud1", "thud2", "thud3"];
/** Two sticks that meet in the air */
function clack(r, foley, i, { hz = 1180, hard = 1 } = {}) {
  const out = empty(0.3), a = hz * (0.86 + 0.34 * r());
  add(out, rustle(r, 0.012, 3000, { q: 0.6, fade: 0.0016 }), 0, 1.1 * hard); add(out, body(STICK(a), r), 0, 0.7); add(out, body(STICK(a * (1.14 + 0.16 * r()), 0.85), r), 0.0012, 0.5); add(out, onset(foley(TAPS[i % TAPS.length])), 0, 2 + r());
  if (r() > 0.5) add(out, body(STICK(a * 1.07, 0.6), r), 0.016 + 0.02 * r(), 0.2);
  return out;
}
/** A stick that lands on the board: the stick speaks first, the wood below it answers. */
function land(r, foley, i, { hz = 900, hard = 1, board = 1 } = {}) {
  const out = empty(0.36), a = hz * (0.88 + 0.28 * r());
  add(out, rustle(r, 0.02, 2200, { q: 0.6, fade: 0.0024 }), 0, 1 * hard); add(out, body(STICK(a), r), 0, 0.55); add(out, body(BOARD, r, { rise: 0.0012 }), 0.0006, 0.5 * board); add(out, rustle(r, 0.07, 560, { q: 0.5, fade: 0.013 }), 0.001, 0.8 * board); add(out, onset(foley(KNOCKS[i % KNOCKS.length])), 0, 2 + r());
  // The other end comes down a moment later.
  const late = 0.024 + 0.026 * r(); add(out, body(STICK(a * 1.05, 0.7), r), late, 0.24); add(out, rustle(r, 0.012, 1700, { fade: 0.002 }), late, 0.35);
  return out;
}
/** A piece of wood with a lacquered foot */
const PIECE = (hz) => [[hz, 1, 0.022], [hz * 1.7, 0.55, 0.014], [hz * 2.5, 0.26, 0.008], [hz * 0.6, 0.5, 0.027]];
function step(r, foley, i, { hz = 1060, heavy = 1, hard = 1 } = {}) {
  const out = empty(0.28); add(out, rustle(r, 0.016, 2400, { q: 0.6, fade: 0.002 }), 0, 0.85 * hard); add(out, body(PIECE(hz * (0.95 + 0.1 * r())), r), 0, 0.5); add(out, body(BOARD, r, { rise: 0.0012 }), 0.0006, 0.3 * heavy); add(out, onset(foley([...TAPS, ...KNOCKS][i * 3 % 18])), 0, 1.7);
  return out;
}
/** The drum with two heads: a round low one and a dry one that is struck with a stick. */
function janggu(r, high, loud = 1) {
  const out = empty(0.7), hz = high ? 340 : 138, long = high ? 0.055 : 0.14; let p = 0;
  for (let i = 0; i < out.length; i++) { const t = i / RATE; p += TAU * hz * (1 + (high ? 0.16 : 0.3) * Math.exp(-t / 0.016)) / RATE; out[i] = (Math.sin(p) * Math.exp(-t / long) + 0.5 * Math.sin(p * 1.59) * Math.exp(-t / (long * 0.6)) + 0.3 * Math.sin(p * 2.3) * Math.exp(-t / (long * 0.4))) * Math.min(1, t / 0.0015) * loud; }
  add(out, rustle(r, 0.03, high ? 2700 : 900, { q: 0.7, fade: high ? 0.005 : 0.01 }), 0, (high ? 0.9 : 0.7) * loud);
  return out;
}
/** A gong of bronze that swells after it is struck */
function gong(r, seconds, hz = 174) {
  const out = empty(seconds), parts = [[1, 1, 0.9], [1.006, 0.7, 0.9], [2.02, 0.5, 0.6], [2.74, 0.28, 0.45], [3.9, 0.12, 0.3]].map(([up, loud, long]) => [hz * up, loud, long, r() * TAU]);
  for (let i = 0; i < out.length; i++) { const t = i / RATE; let v = 0; for (const [f, loud, long, phase] of parts) v += Math.sin(TAU * f * (1 - 0.02 * Math.exp(-t / 0.2)) * t + phase) * loud * Math.exp(-t / long); out[i] = v * Math.min(1, t / 0.03) * (0.6 + 0.4 * Math.min(1, t / 0.22)); }
  return filter(out, "lp", 1700);
}
/** Plays a few notes of the old instruments. `notes`: [instrument, key, second, seconds, loud, room, side]. */
function tune(seconds, notes, drums = []) {
  const s = studio({ bpm: 60, bars: Math.ceil(seconds / 4) + 1, seed: 11, room: [1.5, 3200], human: 0.006 }), at = (t) => t * 4;
  for (const [name, midi, t, long, loud, far = 0.35, side = 0] of notes) s.note(name, midi, at(t), at(long), loud, { room: far, side });
  for (const [name, t, loud] of drums) s.hit(name, at(t), loud, { room: 0.25 });
  const made = s.mix({ lufs: null, warm: 0.35, shape: { shakuhachi: { high: 4200, low: 200 }, strings: { high: 2600, low: 300 }, gayageum: { high: 5200 }, drums: { low: 95, high: 2600 } } }), n = Math.round(seconds * RATE);
  return made.map((side) => { const out = side.slice(0, n), end = Math.round(Math.min(0.5, seconds * 0.3) * RATE); for (let i = 0; i < end; i++) out[n - 1 - i] *= Math.sin(i / end * Math.PI / 2) ** 2; return out; });
}
/** Lays knocks and drums, which have one side, into a tune, which has two. */
const over = (sides, x, at = 0, loud = 1) => sides.map((side) => add(side, x, at, loud));
// The mode of all tunes: a low a, with c d e g around it. SCALE counts its steps from that a.
const A = 57, SCALE = [0, 3, 5, 7, 10], up = (n) => A + 12 * Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5];
const run = (from, many, at, apart, loud, long = 0.9, side = -0.2) => Array.from({ length: many }, (_, k) => ["gayageum", up(from + k), at + k * apart, k === many - 1 ? long * 1.5 : long, loud * (0.8 + 0.3 * k / many), 0.35, side + 0.4 * k / many]);

export const clips = {
  gather: { many: 4, db: -11, make: (r, i, foley) => { const out = empty(0.34); for (let k = 0; k < 4; k++) add(out, clack(r, foley, i + k, { hard: 0.5, hz: 1100 + k * 70 }), 0.02 + k * (0.026 + 0.018 * r()), 0.7 - k * 0.1); add(out, filter(foley(["rub1", "slide2", "slide3", "rub2"][i]).slice(0, 7000), "lp", 2400), 0, 0.7); return room(clean(soften(out)), 0.1, 0.08); } },
  whoosh: { many: 4, db: -11.5, make: (r) => { const out = empty(0.42); add(out, air(r, 0.4, [420, 1500], { peak: 0.45 })); add(out, air(r, 0.28, [900, 2300], { peak: 0.3, q: 1.6 }), 0.04, 0.4); return clean(out); } },
  clack: { many: 10, db: -5.5, make: (r, i, foley) => room(clean(soften(clack(r, foley, i))), 0.14, 0.1) },
  floor: { many: 8, db: -3.5, make: (r, i, foley) => room(clean(soften(land(r, foley, i, { hard: 1.2 }))), 0.17, 0.12) },
  bounce: { many: 8, db: -7.5, make: (r, i, foley) => room(clean(soften(land(r, foley, i + 2, { hz: 1020, hard: 0.8, board: 0.7 }))), 0.13, 0.1) },
  settle: { many: 6, db: -12, make: (r, i, foley) => room(clean(soften(land(r, foley, i + 4, { hz: 1160, hard: 0.5, board: 0.4 }))), 0.1, 0.08) },
  fallen: { many: 3, db: -5, make: (r, i, foley) => { const out = empty(0.7); add(out, land(r, foley, i, { hz: 760, board: 1.5 })); add(out, land(r, foley, i + 3, { hz: 820, hard: 0.6, board: 1.1 }), 0.13 + 0.03 * r(), 0.45); add(out, land(r, foley, i + 5, { hz: 860, hard: 0.4 }), 0.23 + 0.04 * r(), 0.22); return room(clean(soften(out)), 0.24, 0.18); } },
  slide: { many: 4, db: -12.5, make: (r, i, foley) => { const out = empty(0.5); add(out, filter(foley(["slide5", "slide6", "slide8", "slide1"][i]).slice(0, 18000), "lp", 2000)); for (let k = 0; k < 3; k++) add(out, clack(r, foley, i + k, { hard: 0.4 }), 0.24 + k * 0.05 + 0.02 * r(), 0.3); return clean(out); } },

  do: { many: 3, db: -6.5, make: (r, i, foley) => over(tune(0.95, [["gayageum", up([5, 6, 5][i]), 0.05, 0.6, 0.5]]), clean(clack(r, foley, i, { hz: 980, hard: 0.6 })), 0, 0.28) },
  gae1: { many: 3, db: -7.5, make: (r, i, foley) => over(tune(0.6, [["gayageum", up(5), 0.03, 0.4, 0.34]]), clean(clack(r, foley, i, { hz: 960 })), 0, 0.4) },
  gae2: { many: 3, db: -6, make: (r, i, foley) => over(tune(1, [["gayageum", up([7, 8, 7][i]), 0.03, 0.7, 0.48]]), clean(clack(r, foley, i + 3, { hz: 1290 })), 0, 0.4) },
  geol1: { many: 2, db: -8, make: (r) => over(tune(0.5, [["gayageum", up(5), 0.01, 0.3, 0.38]]), janggu(r, true), 0, 0.14) },
  geol2: { many: 2, db: -7.5, make: (r) => over(tune(0.5, [["gayageum", up(7), 0.01, 0.3, 0.42]]), janggu(r, true), 0, 0.16) },
  geol3: { many: 2, db: -7, make: (r) => over(tune(0.5, [["gayageum", up(8), 0.01, 0.3, 0.44]]), janggu(r, true), 0, 0.18) },
  geol: { many: 2, db: -3.5, make: (r, i) => over(over(tune(1.4, [["gayageum", up(10), 0, 1, 0.5], ["gayageum", up(7), 0.01, 1, 0.34], ["gayageum", up(i ? 12 : 11), 0.13, 1, 0.3], ["shakuhachi", up(10), 0.03, 0.6, 0.1, 0.5, 0.2]]), janggu(r, false), 0, 0.3), janggu(r, true), 0.13, 0.13) },
  yut: { many: 2, db: -1.5, make: (r, i) => { let out = tune(2.3, [...run(5, 7, 0.34, 0.052, 0.4), ["gayageum", up(0), 0.33, 1.6, 0.5], ["strings", up(i ? 12 : 10), 0.42, 1, 0.07, 0.5, 0.25], ["shakuhachi", up(i ? 13 : 12), 0.72, 1, 0.14, 0.6, 0.2]]); out = over(out, air(r, 0.33, [350, 1300], { peak: 0.9 }), 0, 0.3); out = over(out, janggu(r, false), 0.33, 0.55); out = over(out, janggu(r, true), 0.335, 0.28); out = over(out, janggu(r, true), 0.62, 0.16); return over(out, janggu(r, false), 0.72, 0.28); } },
  mo: { many: 2, db: 0, make: (r, i) => { let out = tune(3.6, [["strings", up(0), 0.05, 0.5, 0.05, 0.6], ...run(0, 11, 0.64, 0.047, 0.36, 1), ["gayageum", up(-5), 0.62, 2.2, 0.55], ["gayageum", up(12), 1.2, 1.6, 0.42, 0.45, 0.1], ["gayageum", up(15), 1.28, 1.6, 0.32, 0.45, 0.25], ["shakuhachi", up(i ? 12 : 10), 0.88, 0.34, 0.16, 0.6, 0.2], ["shakuhachi", up(i ? 15 : 13), 1.22, 1.5, 0.18, 0.65, 0.2], ["strings", up(10), 1.2, 1.5, 0.07, 0.6, -0.25]], [["taiko", 0.62, 0.35], ["small", 1.22, 0.18]]); out = over(out, air(r, 0.62, [260, 1500], { peak: 0.94 }), 0, 0.42); out = over(out, gong(r, 2.6), 0.62, 0.11); out = over(out, janggu(r, false), 0.62, 0.55); out = over(out, janggu(r, true), 0.93, 0.14); return over(out, janggu(r, false), 1.22, 0.4); } },
  back: { many: 3, db: -5, make: (r, i, foley) => over(over(tune(1.2, [["strings", up(6), 0.05, 0.2, 0.12, 0.3], ["strings", up(4), 0.24, 0.2, 0.12, 0.3], ["gayageum", up([2, 3, 2][i]), 0.42, 0.6, 0.45]]), clean(clack(r, foley, i, { hz: 860 })), 0, 0.3), clean(clack(r, foley, i + 4, { hz: 700, hard: 0.5 })), 0.42, 0.24) },
  leaf: { many: 3, db: -17, make: (r) => clean(add(add(empty(0.4), air(r, 0.36, [1600, 2600], { peak: 0.3 })), rustle(r, 0.05, 3600, { fade: 0.012 }), 0.06, 0.5)) },
  nak: { many: 2, db: -6, make: (r, i) => over(tune(1.1, [["strings", up(5), 0, 0.22, 0.1, 0.3], ["strings", up(3), 0.2, 0.22, 0.1, 0.3], ["gayageum", up(i ? 0 : 1), 0.42, 0.6, 0.36]]), janggu(r, false), 0.42, 0.14) },
  fly: { many: 2, db: -10, make: (r, i) => over(tune(0.9, run(8 + i, 6, 0.02, 0.05, 0.28, 0.5)), air(r, 0.42, [700, 2200], { peak: 0.8 }), 0, 0.14) },
  again: { many: 3, db: -7, make: (r, i, foley) => over(tune(0.9, [["gayageum", up(10), 0, 0.5, 0.4], ["gayageum", up([12, 13, 12][i]), 0.075, 0.6, 0.42]]), clean(step(r, foley, i)), 0, 0.3) },
  streak: { many: 2, db: -3.5, make: (r, i) => { let out = tune(1.3, [["gayageum", up(10), 0.24, 0.9, 0.4], ["gayageum", up(12), 0.25, 0.9, 0.36], ["gayageum", up(i ? 15 : 14), 0.34, 0.9, 0.34]]); for (const [at, high, loud] of [[0, false, 0.3], [0.08, true, 0.14], [0.16, true, 0.18], [0.24, false, 0.42], [0.24, true, 0.2]]) out = over(out, janggu(r, high), at, loud); return out; } },

  press: { many: 4, db: -14, make: (r, i, foley) => clean(add(add(empty(0.16), filter(foley(["rub1", "slide2", "slide3", "slide4"][i]).slice(0, 4400), "lp", 2200)), body([[1180 + 160 * r(), 1, 0.011]], r), 0.01, 0.25)) },
  hop: { many: 6, db: -9, make: (r, i, foley) => room(clean(soften(step(r, foley, i))), 0.11, 0.08) },
  heavy: { many: 6, db: -6.5, make: (r, i, foley) => { const out = empty(0.34); add(out, step(r, foley, i, { hz: 860, heavy: 1.7, hard: 1.1 })); add(out, step(r, foley, i + 1, { hz: 1120, heavy: 0.5, hard: 0.5 }), 0.015 + 0.012 * r(), 0.45); return room(clean(soften(out)), 0.15, 0.1); } },
  branch: { many: 2, db: -9, make: (r, i) => over(tune(1, [["gayageum", up(7), 0, 0.4, 0.3], ["gayageum", up(8), 0.07, 0.4, 0.34], ["gayageum", up(10 + i), 0.14, 0.7, 0.4]]), air(r, 0.5, [500, 1300], { peak: 0.5 }), 0, 0.16) },
  centre: { many: 2, db: -9, make: (r, i) => over(tune(1.1, [["gayageum", up(10), 0, 0.8, 0.34], ["gayageum", up(i ? 15 : 12), 0.02, 0.8, 0.3]]), body([[784, 1, 0.16], [1572, 0.3, 0.09]], r, { spread: 0.004, rise: 0.004 }), 0, 0.07) },
  warn: { many: 3, db: -13, make: (r) => clean(add(add(empty(0.3), air(r, 0.22, [500, 1500], { peak: 0.9 })), janggu(r, true, 0.3), 0)) },
  catch: { many: 5, db: -2, make: (r, i, foley) => { const out = empty(0.6); add(out, step(r, foley, i, { hz: 900, heavy: 1.6, hard: 1.5 })); add(out, body(STICK(1240 + 240 * r(), 0.9), r), 0.002, 0.5); add(out, clack(r, foley, i, { hz: 1400, hard: 1.1 }), 0.003, 0.5); add(out, janggu(r, false), 0, 0.5); return room(clean(soften(out, 1.9), { hp: 95 }), 0.2, 0.14); } },
  sent: { many: 3, db: -9.5, make: (r) => { const out = empty(0.72); add(out, air(r, 0.58, [1700, 480], { peak: 0.25 }), 0, 0.9); for (let k = 0; k < 4; k++) add(out, body(PIECE(1500 - k * 120), r), 0.05 + k * 0.11, 0.1); return clean(out); } },
  many: { many: 2, db: -4, make: (r, i) => over(over(tune(1.2, [["gayageum", up(7), 0, 0.8, 0.4], ["gayageum", up(10), 0.09, 0.8, 0.42], ["gayageum", up(12 + i), 0.18, 0.8, 0.4]]), janggu(r, true), 0.09, 0.2), janggu(r, false), 0.18, 0.34) },
  manygrand: { many: 2, db: -1.5, make: (r, i) => { let out = tune(1.9, [...run(5, 6, 0, 0.06, 0.38), ["gayageum", up(0), 0, 1.4, 0.45], ["shakuhachi", up(i ? 13 : 12), 0.36, 0.9, 0.15, 0.6, 0.2]]); for (const [at, high, loud] of [[0, false, 0.45], [0.12, true, 0.18], [0.24, true, 0.2], [0.36, false, 0.45]]) out = over(out, janggu(r, high), at, loud); return over(out, gong(r, 1.5, 196), 0.36, 0.05); } },
  home: { many: 2, db: -4, make: (r, i) => tune(1.7, [["gayageum", up(5), 0, 1, 0.38], ["gayageum", up(7), 0.08, 1, 0.38], ["gayageum", up(10), 0.16, 1.2, 0.42], ["shakuhachi", up(i ? 12 : 10), 0.2, 0.8, 0.13, 0.6, 0.2]]) },
  slot: { many: 5, db: -7, make: (r, i, foley) => { const out = empty(0.34); add(out, step(r, foley, i, { hz: 1180, heavy: 1.2 })); add(out, step(r, foley, i + 2, { hz: 1350, hard: 0.6 }), 0.03 + 0.014 * r(), 0.4); add(out, body([[1568, 1, 0.08], [2350, 0.3, 0.05]], r, { spread: 0.01, rise: 0.003 }), 0.004, 0.06); return room(clean(soften(out)), 0.14, 0.1); } },
  ...Object.fromEntries([2, 3, 4].map((n) => [`stack${n}`, { many: 3, db: -7.5 + n * 0.9, make: (r, i, foley) => { let out = tune(0.8 + n * 0.2, Array.from({ length: n - 1 }, (_, k) => ["gayageum", up([7, 10, 12][k] + (n === 2 ? i % 2 : 0)), 0.04 + k * 0.07, 0.7, 0.38])); out = over(out, clean(soften(step(r, foley, i, { hz: 980 - n * 50, heavy: 1 + n * 0.25 }))), 0, 0.26); out = over(out, clean(step(r, foley, i + 5, { hz: 1180 })), 0.035, 0.14); return n > 3 ? over(over(out, janggu(r, false), 0, 0.3), janggu(r, true), 0.15, 0.13) : out; } }])),
  drop: { many: 4, db: -11, make: (r, i, foley) => room(clean(soften(step(r, foley, i, { hz: 1200, hard: 0.6, heavy: 0.7 }))), 0.1, 0.08) },
  pick: { many: 4, db: -13, make: (r, i, foley) => { const out = empty(0.2); add(out, filter(foley(["rub1", "slide2", "slide3", "rub2"][i]).slice(0, 5000), "lp", 2600), 0, 0.7); add(out, body(PIECE(1460), r), 0.012, 0.3); return clean(out); } },
  goal: { many: 3, db: -13, make: (r, i) => tune(0.6, [["gayageum", up([10, 12, 13][i]), 0, 0.35, 0.3]]) },

  turn: { many: 3, db: -12, make: (r, i) => tune(0.9, [["gayageum", up([10, 12, 8][i]), 0, 0.5, 0.36], ["gayageum", up([12, 13, 10][i]), 0.1, 0.5, 0.3]]) },
  begin: { many: 1, db: -3.5, make: (r) => { let out = tune(2.3, [["gayageum", up(-5), 0.02, 1.4, 0.5], ...run(5, 6, 0.3, 0.07, 0.38, 1), ["shakuhachi", up(10), 0.75, 1, 0.13, 0.6, 0.2]]); for (const [at, high, loud] of [[0, false, 0.4], [0.3, true, 0.14], [0.45, true, 0.16], [0.75, false, 0.34]]) out = over(out, janggu(r, high), at, loud); return out; } },
  /** The feast at the end: two short phrases over a quick janggu. It swells in with the light that runs over the board. */
  won: { many: 2, db: -0.5, make: (r, i) => {
    let out = tune(6.2, [["strings", up(0), 0, 0.8, 0.05, 0.6], ...run(0, 11, 0.36, 0.05, 0.3, 1), ["gayageum", up(-5), 0.9, 2, 0.5], ...[[0.9, 10], [1.23, 12], [1.56, 13], [1.9, 15], [2.56, 13], [2.9, 12], [3.23, 13], [3.56, 15]].map(([at, n]) => ["gayageum", up(n), at, 0.7, 0.34, 0.4, -0.2]), ["shakuhachi", up(i ? 12 : 10), 0.92, 0.6, 0.15, 0.6, 0.2], ["shakuhachi", up(13), 1.56, 0.3, 0.15, 0.6, 0.2], ["shakuhachi", up(15), 1.9, 0.62, 0.17, 0.6, 0.2], ["shakuhachi", up(i ? 13 : 12), 2.56, 0.9, 0.16, 0.6, 0.2], ["shakuhachi", up(15), 3.56, 1.9, 0.18, 0.65, 0.2], ["strings", up(10), 1.9, 0.6, 0.07, 0.5, -0.3], ["strings", up(8), 2.56, 0.95, 0.07, 0.5, -0.3], ["strings", up(10), 3.56, 1.8, 0.08, 0.6, -0.3], ["gayageum", up(0), 2.23, 1.2, 0.42], ["gayageum", up(-5), 3.56, 2.2, 0.5], ["gayageum", up(17), 3.7, 1.8, 0.28, 0.5, 0.1], ["gayageum", up(20), 3.82, 1.9, 0.24, 0.5, 0.2]]);
    for (const [at, high, loud] of [[0.9, false, 0.5], [1.23, true, 0.16], [1.4, true, 0.12], [1.56, false, 0.28], [1.9, false, 0.42], [1.9, true, 0.18], [2.23, true, 0.14], [2.56, false, 0.34], [2.73, true, 0.12], [2.9, true, 0.16], [3.06, true, 0.12], [3.23, false, 0.3], [3.4, true, 0.18], [3.56, false, 0.55]]) out = over(out, janggu(r, high), at, loud);
    return over(over(out, gong(r, 2.4), 3.56, 0.08), air(r, 0.9, [300, 1400], { peak: 0.94 }), 0, 0.2);
  } },
  lost: { many: 2, db: -5, make: (r, i) => over(tune(4.4, [["gayageum", up(7), 0.1, 1, 0.34], ["gayageum", up(5), 0.5, 1, 0.34], ["gayageum", up(i ? 3 : 2), 0.9, 1.8, 0.38], ["shakuhachi", up(7), 0.9, 0.8, 0.12, 0.65, 0.2], ["shakuhachi", up(6), 1.7, 0.5, 0.11, 0.65, 0.2], ["shakuhachi", up(5), 2.2, 1.6, 0.13, 0.7, 0.2], ["gayageum", up(0), 2.2, 1.8, 0.38], ["gayageum", up(5), 2.34, 1.6, 0.26]]), janggu(r, false), 2.2, 0.16) },
  seal: { many: 2, db: -6.5, make: (r, i, foley) => { const out = empty(0.5); add(out, land(r, foley, 5 + i, { hz: 620, board: 1.5 })); add(out, rustle(r, 0.12, 700, { q: 0.5, rise: 0.004, fade: 0.03 }), 0.002, 0.8); return room(clean(soften(out)), 0.18, 0.14); } },
};
