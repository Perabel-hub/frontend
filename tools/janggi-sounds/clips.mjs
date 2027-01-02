/** What is heard in Janggi: for every sound how many variants there are, how loud it is among the others, and how one is made. */
import { add, air, body, dice, empty, filter, room, rustle, soften } from "./wood.mjs";
import { studio } from "../petris-music/studio.mjs";

/** The plank on its feet. Short, or it would boom. */
const BOARD = [[172, 0.5, 0.034], [286, 0.85, 0.036], [437, 0.9, 0.031], [668, 0.62, 0.023], [985, 0.4, 0.016]];
/** What the piece itself rings with: how high it speaks, how firm the knock is, how much of the board answers, how long. */
const KINDS = {
  r: { hz: 930, firm: 1.1, board: 1.1, long: 1.1, recorded: ["board1", "board2", "board4"] }, c: { hz: 860, firm: 0.95, board: 1.05, long: 1.15, recorded: ["thud1", "board3", "thud2"] },
  n: { hz: 1120, firm: 0.9, board: 0.8, long: 0.85, recorded: ["tap1", "tap3", "board5"] }, e: { hz: 820, firm: 0.85, board: 1.25, long: 1.25, recorded: ["thud1", "thud3", "board2"] },
  a: { hz: 1290, firm: 0.85, board: 0.7, long: 0.8, recorded: ["tap2", "token1", "tap4"] }, p: { hz: 1400, firm: 0.72, board: 0.62, long: 0.72, recorded: ["tap2", "token3", "tap4"] },
  k: { hz: 760, firm: 1, board: 1.3, long: 1.4, recorded: ["board1", "thud2", "board3"] },
};
const ringOf = ({ hz, long }) => [[hz, 1, 0.021 * long], [hz * 1.71, 0.62, 0.014 * long], [hz * 2.43, 0.3, 0.009 * long], [hz * 0.62, 0.5, 0.026 * long]];
/** A recording from the moment of its knock on, so that it lands together with the rest. */
const onset = (x) => { let most = 0; for (const v of x) most = Math.max(most, Math.abs(v)); return x.slice(Math.max(0, x.findIndex((v) => Math.abs(v) > most * 0.45) - 30)); };
/** One knock: the fibres touch, the piece speaks, the board answers, and a recorded knock gives it its grain. */
function knock(kind, r, foley, { hard = 1, pick = 0 } = {}) {
  const k = KINDS[kind], out = empty(0.3);
  add(out, rustle(r, 0.02, 2300 + 500 * r(), { q: 0.6, fade: 0.0022 }), 0, 1.15 * k.firm * hard);
  add(out, body(ringOf(k), r), 0, 0.5 * k.firm); add(out, body(BOARD, r, { rise: 0.0012 }), 0.0006, 0.42 * k.board);
  add(out, rustle(r, 0.07, 620, { q: 0.5, fade: 0.012 }), 0.001, 0.7 * k.board);
  const rec = onset(foley(k.recorded[pick % k.recorded.length])); add(out, rec, 0, 2.2 + r());
  // No piece is ever put down quite flat: one edge touches first.
  const again = 0.014 + 0.012 * r(); add(out, body(ringOf(k), r), again, 0.1 + 0.06 * r()); add(out, rustle(r, 0.01, 2000, { fade: 0.0016 }), again, 0.22);
  return out;
}
const clean = (x, { hp = 105, lp = 7600, sharp = -3.5 } = {}) => filter(filter(filter(filter(x, "hp", hp), "hp", hp), "lp", lp), "bell", 3300, 0.8, sharp);
/** Wood that gives way a little: many tiny snaps close together. */
function splinters(r, seconds, many, hz = 1700) { const out = empty(seconds + 0.05); for (let i = 0; i < many; i++) { const at = seconds * r() ** 1.7; add(out, body([[hz * (0.6 + r()), 1, 0.005 + 0.006 * r()]], r), at, (0.5 + r()) * Math.exp(-at / seconds * 2.4)); add(out, rustle(r, 0.008, hz * 1.3, { fade: 0.0012 }), at, 0.6 * Math.exp(-at / seconds * 2)); } return out; }
/** A drum of hide and wood heard from across a room: round, short, never deep enough to shake a loudspeaker. */
function buk(r, { hz = 118, long = 0.13, skin = 1 } = {}) {
  const out = empty(0.9); let p = 0;
  for (let i = 0; i < out.length; i++) { const t = i / 44100; p += Math.PI * 2 * hz * (1 + 0.35 * Math.exp(-t / 0.018)) / 44100; out[i] = (Math.sin(p) * Math.exp(-t / long) + 0.5 * Math.sin(p * 1.59 + 0.4) * Math.exp(-t / (long * 0.6)) + 0.28 * Math.sin(p * 2.14) * Math.exp(-t / (long * 0.42))) * Math.min(1, t / 0.002); }
  add(out, rustle(r, 0.06, 780, { q: 0.7, fade: 0.011 }), 0, 0.9 * skin); add(out, rustle(r, 0.02, 1900, { fade: 0.003 }), 0, 0.35 * skin);
  return out;
}
/** Plays a few notes of the old instruments. `notes`: [instrument, key, second, seconds, loud, room]. */
function music(seconds, notes, drums = []) {
  const s = studio({ bpm: 60, bars: 4, seed: 11, room: [1.5, 3200], human: 0.006 }), at = (t) => t * 4;
  for (const [name, midi, t, long, loud, far = 0.35, side = 0] of notes) s.note(name, midi, at(t), at(long), loud, { room: far, side });
  for (const [name, t, loud] of drums) s.hit(name, at(t), loud, { room: 0.25 });
  const made = s.mix({ lufs: null, warm: 0.35, shape: { shakuhachi: { high: 4200 }, bamboo: { high: 3600 }, gayageum: { high: 5200 }, drums: { low: 95, high: 2600 } } }), n = Math.round(seconds * 44100);
  return made.map((side) => { const out = side.slice(0, n), end = Math.round(0.5 * 44100); for (let i = 0; i < end; i++) out[n - 1 - i] *= Math.sin(i / end * Math.PI / 2) ** 2; return out; });
}
const land = (kind) => ({ many: 6, db: { p: -7.5, a: -7, n: -6, e: -5, c: -5, r: -4.5, k: -4.5 }[kind], make: (r, i, foley) => room(clean(soften(knock(kind, r, foley, { pick: i })))) });
/** What a capture adds to the knock, by kind. */
const blows = {
  r: (out, r) => { add(out, splinters(r, 0.09, 9), 0.002, 0.3); add(out, buk(r, { hz: 132, long: 0.05, skin: 0.4 }), 0.001, 0.42); add(out, air(r, 0.16, [900, 380]), 0.004, 0.5); },
  c: (out, r) => { add(out, buk(r, { hz: 122, long: 0.085, skin: 1 }), 0, 0.85); add(out, rustle(r, 0.3, 520, { q: 0.5, rise: 0.004, fade: 0.06 }), 0.003, 1.2); add(out, splinters(r, 0.07, 5, 1300), 0.006, 0.18); },
  n: (out, r) => { add(out, air(r, 0.15, [1500, 620]), 0, 0.55); add(out, splinters(r, 0.06, 5, 2000), 0.004, 0.2); },
  e: (out, r) => { add(out, buk(r, { hz: 112, long: 0.07, skin: 0.5 }), 0.002, 0.62); add(out, rustle(r, 0.26, 360, { q: 0.5, rise: 0.006, fade: 0.05 }), 0.004, 1); },
  a: (out, r) => { add(out, air(r, 0.13, [2100, 1100], { peak: 0.25 }), 0, 0.5); add(out, body([[1870, 1, 0.09], [2790, 0.3, 0.05]], r), 0.006, 0.07); },
  p: (out, r) => { add(out, splinters(r, 0.045, 4, 2100), 0.002, 0.22); },
  k: (out, r) => { add(out, buk(r, { hz: 116, long: 0.11, skin: 0.6 }), 0.004, 0.55); add(out, body([[587, 1, 0.22], [1175, 0.4, 0.13]], r, { rise: 0.01 }), 0.01, 0.06); },
};
const hit = (kind) => ({ many: 5, db: { p: -4, a: -3.6, n: -3.4, e: -2.6, c: -2.2, r: -2.2, k: -2.2 }[kind], make(r, i, foley) {
  // Two pieces of wood meet, and the harder one is the higher one.
  const out = empty(0.5); add(out, knock(kind, r, foley, { hard: 1.35, pick: i })); add(out, body(ringOf({ hz: 1180 + 260 * r(), long: 0.9 }), r), 0.0025, 0.42); add(out, rustle(r, 0.03, 1500, { q: 0.5, fade: 0.006 }), 0, 0.9);
  blows[kind](out, r); return room(clean(soften(out, 1.9), { hp: 95 }), 0.2, 0.13);
} });
const A = 57; // The home of all tunes: a low a, with c d e g around it

export const clips = {
  ...Object.fromEntries(Object.keys(KINDS).flatMap((kind) => [[`land-${kind}`, land(kind)], [`hit-${kind}`, hit(kind)]])),
  pick: { many: 5, db: -14, make: (r, i, foley) => { const out = empty(0.16); add(out, filter(foley(["rub1", "slide2", "slide3"][i % 3]).slice(0, 4400), "lp", 2600), 0, 0.9); add(out, body([[1240 + 200 * r(), 1, 0.012], [2050, 0.4, 0.007]], r), 0.012, 0.3); return clean(out); } },
  drop: { many: 4, db: -12, make: (r, i, foley) => room(clean(soften(knock("p", r, foley, { hard: 0.5, pick: i }))), 0.1, 0.08) },
  "go-r": { many: 4, db: -12, make: (r, i, foley) => { const out = empty(0.34); add(out, filter(foley(["shove1", "shove3", "slide7", "shove4"][i]).slice(0, 13000), "lp", 1500), 0, 1); add(out, air(r, 0.3, [420, 1100], { peak: 0.7 }), 0, 0.5); return clean(out, { hp: 130 }); } },
  "go-c": { many: 4, db: -11, make: (r) => { const out = empty(0.5); add(out, buk(r, { hz: 128, long: 0.045, skin: 0.5 }), 0, 0.6); add(out, air(r, 0.42, [300, 950], { peak: 0.35 }), 0.03, 0.8); return clean(out); } },
  "go-e": { many: 3, db: -13, make: (r, i, foley) => { const out = empty(0.36); add(out, filter(foley(["rub2", "shove2", "shove4"][i]).slice(0, 14000), "lp", 1000), 0, 1); return clean(out, { hp: 120 }); } },
  hop: { many: 5, db: -9.5, make: (r, i, foley) => room(clean(soften(knock("n", r, foley, { hard: 0.7, pick: i }))), 0.1, 0.07) },
  tray: { many: 5, db: -9, make: (r, i, foley) => { const out = empty(0.24); add(out, knock("a", r, foley, { hard: 0.7, pick: i })); add(out, body(ringOf({ hz: 1550, long: 0.6 }), r), 0.03 + 0.02 * r(), 0.2); return room(clean(soften(out)), 0.12, 0.08); } },
  undo: { many: 3, db: -12, make: (r, i, foley) => { const out = empty(0.4); add(out, filter(foley(["slide5", "slide6", "slide8"][i]), "lp", 2000), 0, 0.9); add(out, air(r, 0.3, [1000, 500]), 0, 0.3); return clean(out); } },
  swap: { many: 2, db: -11, make: (r, i, foley) => { const out = empty(0.5); add(out, filter(foley(["rub2", "shove1"][i]), "lp", 1700), 0, 1); add(out, air(r, 0.46, [500, 900]), 0, 0.4); return clean(out); } },
  deal: { many: 6, db: -7, make: (r, i, foley) => { const out = empty(0.36); for (let k = 0; k < 4; k++) add(out, knock("pnac"[k], r, foley, { hard: 0.6, pick: i + k }), 0.004 + k * (0.018 + 0.016 * r()), 0.75 - k * 0.1); return room(clean(soften(out)), 0.18, 0.12); } },
  prize: { many: 2, db: -6, make: (r, i) => music(1.2, [["gayageum", A + 12, 0, 0.3, 0.5], ["gayageum", A + 15 + i * 2, 0.11, 0.3, 0.5], ["gayageum", A + 19, 0.22, 0.8, 0.6]]) },
  check: { many: 3, db: -1.2, make: (r) => { const out = empty(1.1); add(out, air(r, 0.24, [380, 1300], { peak: 0.85 }), 0, 0.5); add(out, buk(r, { hz: 124 + 6 * r(), long: 0.13 }), 0.24, 1); add(out, body(BOARD, r), 0.24, 0.35); add(out, buk(r, { hz: 150, long: 0.07, skin: 0.7 }), 0.42, 0.34); add(out, rustle(r, 0.5, 480, { q: 0.5, rise: 0.03, fade: 0.13 }), 0.27, 0.35); return room(clean(soften(out, 1.3), { hp: 88, lp: 5200 }), 0.24, 0.2); } },
  free: { many: 3, db: -8, make: (r) => { const out = empty(0.5); add(out, body([[1046, 1, 0.045], [1568, 0.5, 0.03], [523, 0.5, 0.05]], r, { spread: 0.01 }), 0, 0.5); add(out, body([[1318, 1, 0.05], [1975, 0.4, 0.03]], r, { spread: 0.01 }), 0.09, 0.42); add(out, air(r, 0.4, [900, 420]), 0, 0.4); return room(clean(out), 0.25, 0.18); } },
  final: { many: 2, db: 0, make: (r, i, foley) => { const out = empty(1.5); add(out, knock("r", r, foley, { hard: 1.5, pick: i }), 0, 0.9); add(out, buk(r, { hz: 108, long: 0.2 }), 0.001, 1.05); add(out, buk(r, { hz: 162, long: 0.11, skin: 0.8 }), 0.004, 0.5); add(out, splinters(r, 0.16, 12, 1500), 0.005, 0.26); add(out, rustle(r, 1, 420, { q: 0.45, rise: 0.01, fade: 0.2 }), 0.01, 0.8); return room(clean(soften(out, 1.7), { hp: 82, lp: 6000 }), 0.3, 0.3); } },
  crack: { many: 2, db: -6, make: (r, i, foley) => { const out = empty(1.1); add(out, splinters(r, 0.5, 26, 1150), 0, 0.5); add(out, filter(foley(["creak1", "creak2"][i]), "lp", 2200), 0.05, 1.1); add(out, rustle(r, 0.8, 300, { q: 0.5, rise: 0.15, fade: 0.25 }), 0.1, 0.6); return room(clean(out), 0.25, 0.2); } },
  begin: { many: 1, db: -3, make: () => music(2, [["gayageum", A - 12, 0.02, 1.2, 0.5], ["gayageum", A + 7, 0.3, 0.3, 0.4], ["gayageum", A + 12, 0.45, 1, 0.5]], [["taiko", 0, 0.5], ["small", 0.3, 0.22], ["small", 0.45, 0.3]]) },
  win: { many: 2, db: -1, make: (r, i) => music(5.2, [...[0, 3, 5, 7, 10, 12].map((n, k) => ["gayageum", A + n, k * 0.085, 0.9, 0.42, 0.35, -0.25]), ["gayageum", A - 12, 0, 2.5, 0.5], ["gayageum", A - 5, 0.9, 2, 0.42], ["shakuhachi", A + (i ? 15 : 12), 0.55, 0.75, 0.2, 0.55, 0.2], ["shakuhachi", A + (i ? 17 : 15), 1.3, 0.42, 0.2, 0.55, 0.2], ["shakuhachi", A + 19, 1.72, 2, 0.23, 0.6, 0.2], ["gayageum", A + 12, 1.72, 1.5, 0.4, 0.4, -0.25], ["gayageum", A + 19, 1.8, 1.5, 0.34, 0.4, -0.2], ["gayageum", A + 24, 1.92, 1.6, 0.3, 0.45, -0.1]], [["taiko", 0, 0.45], ["small", 0.85, 0.2], ["taiko", 1.72, 0.5], ["small", 2.15, 0.16], ["small", 2.38, 0.2]]) },
  lose: { many: 2, db: -3.5, make: (r, i) => music(4.6, [["shakuhachi", A + 7, 0, 1.1, 0.2, 0.6], ["shakuhachi", A + (i ? 3 : 5), 1.1, 0.6, 0.18, 0.6], ["shakuhachi", A, 1.7, 1.9, 0.19, 0.65], ["gayageum", A - 12, 0.02, 2, 0.4], ["gayageum", A - 5, 1.1, 1.5, 0.3], ["gayageum", A, 1.72, 2, 0.34], ["gayageum", A + 7, 2, 1.6, 0.22]]) },
  won: { many: 2, db: -3, make: (r, i) => music(2.6, [["gayageum", A, 0, 1, 0.42], ["gayageum", A + 7, 0.12, 1, 0.42], ["gayageum", A + 12, 0.24, 1.4, 0.45], ["shakuhachi", A + (i ? 19 : 12), 0.5, 1.2, 0.2, 0.6, 0.2], ["gayageum", A + 15, 0.5, 1.2, 0.3]], [["taiko", 0, 0.3]]) },
  lost: { many: 1, db: -5, make: () => music(2.6, [["gayageum", A + 7, 0, 1, 0.36], ["gayageum", A + 3, 0.26, 1, 0.34], ["gayageum", A, 0.56, 1.8, 0.38], ["shakuhachi", A, 0.6, 1.2, 0.13, 0.65]]) },
  drawn: { many: 1, db: -4, make: () => music(3.2, [["gayageum", A - 5, 0, 1.5, 0.38, 0.35, -0.5], ["gayageum", A + 7, 0.02, 1.5, 0.34, 0.35, 0.5], ["gayageum", A, 0.56, 2, 0.4], ["shakuhachi", A + 12, 0.6, 1.5, 0.15, 0.6]]) },
  give: { many: 2, db: -9, make: (r, i, foley) => { const out = empty(0.5); add(out, knock("a", r, foley, { hard: 0.5, pick: i })); add(out, air(r, 0.45, [800, 350], { peak: 0.2 }), 0.02, 0.5); return room(clean(out), 0.2, 0.15); } },
  /** A small bowl of bronze, struck with felt */
  bell: { many: 1, db: -6, make: (r) => { const out = empty(2.4); add(out, body([[523, 1, 0.33], [525, 0.5, 0.33], [1051, 0.36, 0.2], [1562, 0.14, 0.11]], r, { spread: 0, rise: 0.006 })); return room(clean(out), 0.2, 0.2); } },
  turn: { many: 3, db: -13, make: (r, i) => music(0.9, [["gayageum", A + 12 + [0, 3, 7][i], 0, 0.5, 0.4]]) },
  low: { many: 2, db: -9, make: (r, i, foley) => { const out = empty(0.45); add(out, knock("a", r, foley, { hard: 0.6, pick: i })); add(out, knock("a", r, foley, { hard: 0.6, pick: i + 1 }), 0.17, 0.7); return room(clean(soften(out)), 0.16, 0.1); } },
};
