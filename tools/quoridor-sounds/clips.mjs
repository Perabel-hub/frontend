/**
 * What is heard in Quoridor: for every sound how many variants there are, how loud it is among the others, and how one is made.
 * Each is laid in several layers, as it would be recorded: fingers, the air, the knock of two woods, and the board that answers.
 */
import { add, air, body, empty, filter, RATE, room, rustle, soften } from "../janggi-sounds/wood.mjs";

/** Seconds from the beginning of `place` and `last` until the wall stands. The wall slides into its groove before that. */
export const PLACE_LEAD = 0.095;
/** A heavy board of walnut on a table. It answers warm and short, or it would boom. */
const BOARD = [[158, 0.42, 0.04], [243, 0.8, 0.042], [371, 0.8, 0.034], [562, 0.5, 0.024], [840, 0.28, 0.016]];
const pawnRing = (hz, long) => [[hz, 1, 0.019 * long], [hz * 1.58, 0.5, 0.012 * long], [hz * 2.36, 0.22, 0.007 * long], [hz * 0.61, 0.42, 0.024 * long]];
/** A recording from the moment of its knock on, so that it lands together with the rest. */
const onset = (x) => { let most = 0; for (const v of x) most = Math.max(most, Math.abs(v)); return x.slice(Math.max(0, x.findIndex((v) => Math.abs(v) > most * 0.45) - 30)); };
/** Takes off what rumbles and what is sharp: above 3 kHz an ear tires soonest. */
const clean = (x, { hp = 110, lp = 6800, sharp = -4.5 } = {}) => filter(filter(filter(filter(x, "hp", hp), "hp", hp), "lp", lp), "bell", 3300, 0.8, sharp);
/** The foot of a pawn on its block. `heavy` from 0 for a light touch to 1 for one that comes from high up. */
function foot(r, i, foley, heavy = 0.3) {
  const out = empty(0.3), hz = 1010 - 190 * heavy + 90 * r();
  add(out, rustle(r, 0.016, 1900 + 400 * r(), { q: 0.6, fade: 0.002 }), 0, 0.72 + 0.2 * heavy);
  add(out, body(pawnRing(hz, 0.95 + 0.25 * heavy), r), 0, 0.5); add(out, body(BOARD, r, { rise: 0.0013 }), 0.0006, 0.34 + 0.3 * heavy);
  add(out, rustle(r, 0.06, 540, { q: 0.5, fade: 0.011 }), 0.001, 0.45 + 0.4 * heavy);
  const from = heavy > 0.6 ? ["thud1", "board3", "thud2", "board1"] : ["tap1", "board5", "tap3", "token1", "tap2", "board2", "tap4", "token3"]; add(out, filter(onset(foley(from[i % from.length])), "lp", 5200), 0, 1.5 + 0.5 * r());
  // Its edge touches first, then it stands.
  const again = 0.017 + 0.014 * r(); add(out, body(pawnRing(hz * 1.04, 0.8), r), again, 0.08 + 0.06 * r()); add(out, rustle(r, 0.008, 1700, { fade: 0.0014 }), again, 0.14);
  return out;
}
/** Wood that is pushed along wood: a dry, grainy whisper, never a screech. */
function rub(r, seconds, [from, to], { foley, take, loud = 1, peak = 0.5 } = {}) {
  const out = empty(seconds), grains = Math.round(seconds * 210); add(out, air(r, seconds, [from, to], { q: 0.75, peak }), 0, 0.7);
  for (let k = 0; k < grains; k++) { const at = seconds * r() * 0.94, u = at / seconds, swell = u < peak ? u / peak : (1 - u) / (1 - peak); add(out, rustle(r, 0.005, (from + (to - from) * u) * (0.8 + 0.6 * r()), { q: 0.9, fade: 0.0011 }), at, 0.34 * swell * r()); }
  if (foley) { const taken = filter(foley(take).slice(0, out.length), "lp", 2300); for (let i = 0; i < taken.length; i++) taken[i] *= Math.min(1, i / 300) * Math.min(1, (taken.length - i) / 500); add(out, taken, 0, 0.75); }
  return out.map((v) => v * loud);
}
/** The signature: friction in the groove, a crisp knock, the warm board, and what still trembles for a moment. */
function build(r, i, foley, deep = 0) {
  const out = empty(0.62), t = PLACE_LEAD, hz = 1180 - 230 * deep + 80 * r();
  add(out, rub(r, t + 0.012, [620, 1500], { foley, take: ["slide2", "slide3", "slide5", "slide6", "slide7", "slide8"][i % 6], peak: 0.72 }), 0, 0.62);
  add(out, rustle(r, 0.014, 2500 + 300 * r(), { q: 0.6, fade: 0.0019 }), t, 1.05); add(out, body([[hz, 1, 0.017], [hz * 1.49, 0.7, 0.012], [hz * 2.2, 0.3, 0.007], [hz * 0.56, 0.55, 0.026]], r), t, 0.62);
  add(out, filter(onset(foley(["board1", "board2", "board4", "board5", "board3"][i % 5])), "lp", 5600), t, 2 + 0.5 * r());
  add(out, body(BOARD.map(([h, l, s]) => [h * (1 - 0.1 * deep), l, s * (1.15 + 0.35 * deep)]), r, { rise: 0.0012 }), t + 0.0007, 0.66 + 0.24 * deep); add(out, rustle(r, 0.09, 470, { q: 0.5, fade: 0.016 }), t + 0.001, 0.75);
  // The other end comes to rest a moment later.
  const second = t + 0.021 + 0.008 * r(); add(out, body(pawnRing(hz * 1.12, 0.8), r), second, 0.22); add(out, rustle(r, 0.01, 2100, { fade: 0.0016 }), second, 0.34);
  for (let k = 0; k < 3; k++) add(out, body([[hz * (0.72 + 0.1 * k), 1, 0.009]], r), t + 0.05 + k * 0.021 + 0.006 * r(), 0.07 - 0.018 * k);
  return out;
}
/** A bar of rosewood struck with a soft mallet. */
const bar = (r, midi, long = 1) => { const hz = 440 * 2 ** ((midi - 69) / 12), out = body([[hz, 1, 0.2 * long], [hz * 3.94, 0.2, 0.045], [hz * 9.1, 0.05, 0.015]], r, { spread: 0.002, rise: 0.0015 }); add(out, rustle(r, 0.02, 1100, { q: 0.6, fade: 0.003 }), 0, 0.22); return out; };
/** Small bells of brass far away. */
const chime = (r, midi, long = 1) => { const hz = 440 * 2 ** ((midi - 69) / 12); return body([[hz, 1, 0.34 * long], [hz * 2.76, 0.34, 0.15 * long], [hz * 5.4, 0.1, 0.06]], r, { spread: 0.001, rise: 0.003 }); };
/** Horns in the next room: they come slowly, and get brighter as they swell. */
function horn(r, midi, seconds) {
  const hz = 440 * 2 ** ((midi - 69) / 12), out = empty(seconds), players = [-0.0016, 0.0005, 0.0019].map((off) => ({ hz: hz * (1 + off), at: r() * 6 }));
  for (let i = 0; i < out.length; i++) { const t = i / RATE, u = t / seconds, swell = Math.min(1, t / 0.16) ** 1.5 * Math.cos(Math.max(0, (u - 0.45) / 0.55) * Math.PI / 2) ** 2; for (const one of players) for (let k = 1; k <= 7; k++) out[i] += Math.sin((Math.PI * 2 * one.hz * t + 0.05 * Math.sin(t * 31 + one.at)) * k + one.at * k) * swell ** (1 + k * 0.28) / k ** 1.55 / 3; }
  return filter(out, "lp", 1900);
}
const fadeOut = (x, seconds) => { const n = Math.round(seconds * RATE); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= Math.sin(i / n * Math.PI / 2) ** 2; return x; };

export const clips = {
  /** Two fingers close round the waist of a pawn. */
  pick: { many: 4, db: -14, make: (r, i, foley) => { const out = empty(0.08); add(out, rub(r, 0.06, [1100, 1700], { loud: 0.6, peak: 0.3 })); add(out, body(pawnRing(1180 + 120 * r(), 0.5), r), 0.014, 0.26); void i; void foley; return clean(out); } },
  /** The foot leaves the wood. */
  lift: { many: 5, db: -15, make: (r, i, foley) => { const out = empty(0.12); add(out, rub(r, 0.07, [800, 1500], { foley, take: ["rub1", "slide2", "slide3", "slide5", "slide8"][i], peak: 0.25 })); add(out, body(pawnRing(900 + 160 * r(), 0.55), r), 0.006, 0.16); return clean(out); } },
  step: { many: 8, db: -5, make: (r, i, foley) => room(clean(soften(foot(r, i, foley, 0.18 + 0.05 * (i % 4)), 1.45)), 0.13, 0.1) },
  /** A sleeve and a pawn pass over the board. */
  air: { many: 4, db: -17, make: (r) => { const out = empty(0.3); add(out, air(r, 0.28, [420 + 90 * r(), 980], { q: 0.7, peak: 0.45 })); return clean(out, { hp: 190, lp: 2600 }); } },
  land: { many: 5, db: -4.6, make: (r, i, foley) => room(clean(soften(foot(r, i, foley, 0.9), 1.5), { hp: 95, lp: 6000 }), 0.15, 0.12) },
  /** The last step of a match: the same wood, a little nearer and with more of the board. */
  arrive: { many: 3, db: -3.8, make: (r, i, foley) => { const out = empty(0.5); add(out, foot(r, i, foley, 1)); add(out, body(BOARD.map(([h, l, s]) => [h * 0.94, l, s * 1.8]), r, { rise: 0.002 }), 0.001, 0.5); return room(clean(soften(out, 1.4), { hp: 90, lp: 5600 }), 0.2, 0.18); } },
  /** A wall comes up a little in its slot, as soon as one thinks of building. */
  pull: { many: 4, db: -14.5, make: (r, i, foley) => clean(rub(r, 0.13 + 0.02 * r(), [520, 1050], { foley, take: ["slide5", "slide6", "shove1", "slide7"][i], peak: 0.4 }), { lp: 3600 }) },
  /** And now it leaves the slot. */
  slide: { many: 4, db: -13, make: (r, i, foley) => { const out = empty(0.2); add(out, rub(r, 0.13 + 0.02 * r(), [480, 1400], { foley, take: ["slide3", "slide2", "slide8", "slide6"][i], peak: 0.7 })); add(out, body(pawnRing(1260 + 120 * r(), 0.5), r), 0.12, 0.13); return clean(out, { lp: 4800 }); } },
  swing: { many: 4, db: -19, make: (r) => clean(air(r, 0.26, [340 + 60 * r(), 760], { q: 0.7, peak: 0.5 }), { hp: 180, lp: 2200 }) },
  /** A finger sets the wall it thinks of over a groove. */
  choose: { many: 4, db: -16.5, make: (r) => { const out = empty(0.07); add(out, body(pawnRing(1420 + 180 * r(), 0.55), r), 0, 0.5); add(out, rustle(r, 0.01, 1700, { fade: 0.0016 }), 0, 0.3); return clean(out, { lp: 4600 }); } },
  /** It turns between the fingers and clicks into its new direction. */
  turn: { many: 4, db: -12, make: (r, i, foley) => { const out = empty(0.26), at = 0.15; add(out, rub(r, 0.15, [700, 1250], { foley, take: ["rub2", "rub1", "slide2", "slide5"][i], peak: 0.45 }), 0, 0.6); add(out, body(pawnRing(1500 + 120 * r(), 0.6), r), at, 0.55); add(out, rustle(r, 0.01, 2300, { fade: 0.0015 }), at, 0.5); add(out, body([[620, 1, 0.014]], r), at, 0.3); return clean(out, { lp: 5600 }); } },
  /** It does not fit: a dull, short touch and nothing more. */
  refuse: { many: 3, db: -14, make: (r) => { const out = empty(0.1); add(out, body([[310 + 30 * r(), 1, 0.016], [470, 0.5, 0.011]], r, { rise: 0.002 }), 0, 0.7); add(out, rustle(r, 0.03, 520, { q: 0.6, fade: 0.007 }), 0, 0.6); return clean(out, { hp: 130, lp: 1900 }); } },
  place: { many: 6, db: -4.2, make: (r, i, foley) => room(clean(soften(build(r, i, foley), 1.5)), 0.15, 0.12) },
  /** The last wall of a player: the same, a shade deeper, and it rests longer. */
  last: { many: 3, db: -3.8, make: (r, i, foley) => room(clean(soften(build(r, i + 1, foley, 1), 1.45), { hp: 92, lp: 6000 }), 0.2, 0.18) },
  undo: { many: 3, db: -12, make: (r, i, foley) => { const out = empty(0.24); add(out, foot(r, i, foley, 0.05), 0, 0.7); return clean(soften(out, 1.2), { lp: 4200 }); } },
  /** Pawns that are put on the board before the match. */
  tap: { many: 6, db: -10.5, make: (r, i, foley) => room(clean(soften(foot(r, i + 2, foley, 0.1), 1.3), { lp: 5400 }), 0.14, 0.1) },
  /** A handful of walls that fall into their slots one after the other. */
  rack: { many: 4, db: -11.5, make: (r) => { const out = empty(0.34); for (let k = 0; k < 5; k++) { const at = 0.004 + k * 0.036 + 0.016 * r(), hz = 1150 + 420 * r(); add(out, body(pawnRing(hz, 0.7), r), at, 0.42 - 0.04 * k); add(out, rustle(r, 0.012, 2000, { fade: 0.0017 }), at, 0.42); add(out, body(BOARD, r, { rise: 0.0012 }), at, 0.15); } return room(clean(soften(out, 1.3), { lp: 5200 }), 0.16, 0.12); } },
  /** It is your turn: one warm note of wood. */
  mine: { many: 3, db: -11, make: (r, i) => { const out = empty(0.34); add(out, bar(r, 64 + [0, 3, -2][i], 0.42)); add(out, body(BOARD, r, { rise: 0.002 }), 0, 0.12); return fadeOut(room(clean(out, { lp: 3600 }), 0.16, 0.12), 0.12); } },
  win: { many: 2, db: -3.8, make: (r, i) => {
    const out = empty(2.5), home = 57, tune = i ? [0, 7, 12, 16, 19] : [0, 4, 7, 12, 16];
    tune.forEach((n, k) => add(out, bar(r, home + n, 0.9 + k * 0.12), 0.02 + k * 0.105, 0.5 + 0.03 * k)); for (const [n, loud] of [[0, 0.24], [7, 0.2], [12, 0.16], [16, 0.11]]) add(out, horn(r, home - 12 + n, 1.95), 0.34, loud);
    for (const [n, at, loud] of [[24, 0.62, 0.16], [31, 0.74, 0.12], [36, 0.88, 0.1], [28, 1.08, 0.07]]) add(out, chime(r, home + n), at, loud); add(out, bar(r, home + 12, 1.3), 0.66, 0.32); add(out, bar(r, home - 12, 1.1), 0.02, 0.4);
    return fadeOut(room(clean(out, { hp: 80, lp: 7200, sharp: -2.5 }), 0.22, 0.3), 0.7);
  } },
  lose: { many: 2, db: -9, make: (r, i) => { const out = empty(1.7); [[0, 0], [i ? -4 : -5, 0.3], [-12, 0.62]].forEach(([n, at], k) => add(out, bar(r, 57 + n, 1.1 + 0.3 * k), at, 0.5 - 0.06 * k)); add(out, body(BOARD.map(([h, l, s]) => [h, l, s * 2]), r, { rise: 0.004 }), 0.62, 0.2); return fadeOut(room(clean(out, { hp: 80, lp: 2600 }), 0.22, 0.26), 0.6); } },
  /** A match that ends without an arrival: the box is closed. */
  close: { many: 2, db: -9, make: (r, i, foley) => { const out = empty(0.5); add(out, filter(onset(foley(["thud3", "thud2"][i])), "lp", 2200), 0, 2); add(out, body(BOARD.map(([h, l, s]) => [h * 0.9, l, s * 1.5]), r, { rise: 0.002 }), 0, 0.6); return room(clean(soften(out, 1.2), { hp: 88, lp: 3200 }), 0.2, 0.18); } },
  won: { many: 2, db: -7, make: (r, i) => { const out = empty(1.5); [0, 7, i ? 16 : 12].forEach((n, k) => add(out, bar(r, 57 + n, 1), k * 0.12, 0.5)); add(out, horn(r, 57, 1.2), 0.2, 0.14); add(out, chime(r, 81), 0.36, 0.1); return fadeOut(room(clean(out, { hp: 80, lp: 6000 }), 0.2, 0.25), 0.5); } },
};

/** The quiet of a room with an old clock case and a wooden floor in it, going round without a seam. Two channels. */
export function quiet(dice, seconds, foley) {
  const over = 3, n = Math.round(seconds * RATE), long = n + over * RATE, sides = [1, 2].map((seed) => {
    const r = dice(seed * 77), raw = new Float32Array(long); for (let i = 0; i < long; i++) raw[i] = r() * 2 - 1;
    const low = filter(filter(raw, "lp", 420, 0.6), "hp", 90), high = filter(filter(raw, "bp", 1400, 0.4), "lp", 2400); for (let i = 0; i < long; i++) low[i] = low[i] * (0.8 + 0.2 * Math.sin(i / RATE * 0.39 + seed)) + high[i] * 0.05;
    return low;
  }), r = dice(5);
  for (let t = 5; t < seconds - 2; t += 7 + 6 * r()) { const side = r(), what = filter(filter(foley(["creak1", "creak2", "creak3"][Math.floor(r() * 3)]), "lp", 1300), "hp", 160), loud = 0.28 + 0.25 * r(); add(sides[0], what, t, loud * side); add(sides[1], what, t, loud * (1 - side)); }
  return sides.map((side) => { const out = side.slice(0, n), m = over * RATE; for (let i = 0; i < m; i++) { const u = i / m; out[i] = side[i] * Math.sin(u * Math.PI / 2) + side[n + i] * Math.cos(u * Math.PI / 2); } return out; });
}
