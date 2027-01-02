/** Every sound of chess: its name, how many real variants there are, and how one of them comes about. */
import { hertz, instruments, key } from "../petris-music/studio.mjs";
import { add, blank, filter, finish, plate, press, ring, room, rub, touch, turned } from "./wood.mjs";

/** How each kind stands on the board: how heavy it is, its own tone, how long it presses, how long it rings and how its foot settles. */
const men = {
  p: { ms: 125, press: 1.25, tone: 1180, board: [430, 3400, 24, 12], deep: 0.55, own: 0.5, settle: [[9, 0.24]], slide: 0 },
  n: { ms: 185, press: 1.5, tone: 860, board: [310, 2900, 28, 15], deep: 0.95, own: 0.55, settle: [[15, 0.34], [31, 0.13]], slide: 0 },
  b: { ms: 150, press: 1.3, tone: 1010, board: [390, 3200, 26, 13], deep: 0.62, own: 0.6, settle: [[11, 0.2]], slide: 0.5 },
  r: { ms: 205, press: 1.85, tone: 640, board: [275, 2600, 30, 16], deep: 1.15, own: 0.45, settle: [[13, 0.3], [24, 0.12]], slide: 0.36 },
  q: { ms: 185, press: 1.4, tone: 900, board: [330, 3100, 28, 15], deep: 0.85, own: 0.72, settle: [[12, 0.2]], slide: 0.22 },
  k: { ms: 225, press: 1.7, tone: 700, board: [285, 2700, 30, 18], deep: 1.05, own: 0.62, settle: [[19, 0.22], [33, 0.09]], slide: 0 },
};
/** One man is set down. */
function landing(kind, random, length = men[kind].ms) {
  const how = men[kind], push = blank(length), near = (part) => 1 + (random() * 2 - 1) * part, lead = how.slide ? 16 : 1;
  press(push, lead, how.press * near(0.12), 1, random);
  for (const [at, much] of how.settle) press(push, lead + at * near(0.3), how.press * 0.72 * near(0.15), much * near(0.35), random);
  const [low, high, tones, swings] = how.board, board = ring(push, plate(random, { low: low * near(0.03), high, tones, swings })), own = ring(push, turned(random, how.tone * near(0.025), 17));
  const out = blank(length);
  add(out, board, 0, how.deep); add(out, own, 0, how.own * 1.5);
  // The first touch itself, dry and close
  touch(out, lead, { p: 0.66, n: 0.58, b: 0.66, r: 0.5, q: 0.64, k: 0.52 }[kind] * near(0.1), random, { hz: how.tone * 1.1 + 1150, ms: 7 + how.press * 2 });
  if (how.slide) { const much = Math.max(...out.map(Math.abs)); add(out, rub(lead + 6, random, { from: 900, to: 1400, grain: 900, shape: (u) => u ** 0.7 * (1 - u) ** 0.4 }), 0, how.slide * 0.3 * much); }
  return room(out, { ms: 90, db: -22 });
}
/** Man against man: two hard, slim bodies in the air, so it is brighter and shorter than a landing. */
function clash(random, tone, strength, length, second = 26) {
  const push = blank(length), near = (part) => 1 + (random() * 2 - 1) * part;
  press(push, 1, 0.85 * near(0.15), strength, random); press(push, 1 + second * near(0.18), 1.1 * near(0.1), strength * 0.52 * near(0.2), random);
  const out = blank(length);
  add(out, ring(push, turned(random, tone * near(0.04), 15))); add(out, ring(push, turned(random, tone * 1.37 * near(0.04), 13)), 0, 0.75);
  touch(out, 1, 0.55, random, { hz: 2500, ms: 9 }); touch(out, 1 + second, 0.22, random, { hz: 2100, ms: 8 });
  return out;
}
/** What is knocked over touches the board a few more times, each time more softly. */
function tumble(out, random, from, blows, tone, much = 1) {
  const push = blank(out.length / 44.1); let at = from, loud = 1;
  for (let i = 0; i < blows; i++) { press(push, at, 1.1 + random() * 0.4, loud * (0.7 + random() * 0.5), random); at += (34 - i * 5) * (0.75 + random() * 0.6); loud *= 0.5; }
  add(out, ring(push, plate(random, { low: 290, high: 2400, tones: 20, swings: 11 })), 0, 0.55 * much); add(out, ring(push, turned(random, tone, 15)), 0, 0.5 * much);
}
function capture(kind, random) {
  const big = { p: [0, 1900, 0.75, 190, 20], n: [1, 1650, 1, 250, 42], b: [1, 1780, 0.9, 235, 30], r: [2, 1380, 1.15, 285, 24], q: [2, 1560, 1.1, 275, 28], k: [2, 1420, 1, 270, 30] }[kind], [weight, tone, hard, ms, second] = big;
  const out = blank(ms);
  add(out, clash(random, tone, hard, ms, second)); add(out, landing(kind, random, ms), second * 0.35, 0.95 + weight * 0.14);
  tumble(out, random, 62 + random() * 14, 2 + weight, 1250 + random() * 300, 0.42 + weight * 0.08);
  return room(out, { ms: 110, db: -21 });
}
/** A fall of great pieces has more body and a longer, calmer end. */
function major(random) {
  const ms = 370, out = blank(ms);
  add(out, clash(random, 1320, 1.1, ms, 32)); add(out, landing("r", random, ms), 10, 1.3);
  const push = blank(ms); press(push, 12, 2.6, 1.1, random);
  add(out, ring(push, plate(random, { low: 190, high: 900, tones: 14, swings: 20, slope: 0.3 })), 0, 0.5);
  tumble(out, random, 88, 4, 980 + random() * 200, 0.6);
  return room(out, { ms: 170, db: -18 });
}

/** A note of one of the instruments of the studio. */
const play = (name, note, seconds, random) => instruments[name](hertz(typeof note === "string" ? key(note) : note), seconds, random);
/** Notes of one instrument: [name, note, at ms, seconds, how loud]. */
function notes(ms, random, list) { const out = blank(ms); for (const [name, note, at, seconds, loud] of list) add(out, play(name, note, seconds, random), at, loud); return out; }
/** Bows that begin softly. The edge of the saws is taken off, so that they sound like gut and not like a machine. */
const bows = (ms, random, list, dark = 1100) => filter(filter(notes(ms, random, list.map(([note, at, seconds, loud]) => ["strings", note, at, seconds, loud])), "lp", dark), "lp", dark * 1.6);
/** Air or dust that swells and goes, with its colour moving from one pitch to another. */
function breath(ms, random, { from, to, wide = 0.9, peak = 0.5 }) { return rub(ms, random, { from, to, grain: 5200, wide, shape: (u) => (u < peak ? Math.sin(u / peak * Math.PI / 2) : Math.cos((u - peak) / (1 - peak) * Math.PI / 2)) ** 1.6 }); }

const promotions = {
  // The queen: wide and bright, over three octaves. The tower: firm fourths. The bishop: clear and high. The horse: a skip at the end
  q: { ms: 1000, land: 722, kind: "q", list: [["harp", "d4", 60, 0.9, 0.3], ["harp", "a4", 170, 0.8, 0.28], ["harp", "d5", 280, 0.8, 0.26], ["harp", "f#5", 380, 0.7, 0.24], ["celesta", "a5", 480, 0.6, 0.1], ["celesta", "d6", 580, 0.5, 0.08]], chord: ["d3", "a3", "f#4"] },
  r: { ms: 900, land: 640, kind: "r", list: [["marimba", "d3", 60, 0.5, 0.4], ["marimba", "a3", 200, 0.5, 0.38], ["marimba", "d4", 340, 0.5, 0.36], ["marimba", "a4", 470, 0.4, 0.28]], chord: ["d3", "a3"] },
  b: { ms: 860, land: 607, kind: "b", list: [["harp", "a4", 60, 0.7, 0.28], ["harp", "e5", 210, 0.7, 0.26], ["harp", "a5", 360, 0.6, 0.2], ["tongue", "e5", 480, 0.5, 0.14]], chord: ["a3", "e4"] },
  n: { ms: 880, land: 623, kind: "n", list: [["marimba", "d4", 60, 0.4, 0.34], ["marimba", "f#4", 160, 0.4, 0.34], ["marimba", "e4", 290, 0.4, 0.28], ["marimba", "a4", 390, 0.4, 0.34], ["harp", "d5", 500, 0.5, 0.22]], chord: ["d3", "a3"] },
};
function promotion(kind, random) {
  const { ms, land, kind: foot, list, chord } = promotions[kind], out = notes(ms, random, list);
  add(out, bows(ms, random, chord.map((note, i) => [note, 40 + i * 30, land / 1000 - 0.1, 0.2]), 1400), 0, 0.5);
  add(out, breath(land, random, { from: 700, to: 2600, peak: 0.8 }), 0, 0.05);
  const down = landing(foot, random); let most = 0; for (const v of down) most = Math.max(most, Math.abs(v));
  let loud = 0; for (const v of out) loud = Math.max(loud, Math.abs(v));
  add(out, down, land, loud / most * 1.1);
  return room(out, { ms: 420, db: -15, dark: 3200 });
}
const dull = { hp: 110, lp: 3600 };

/** [name, variants, recipe, how it is finished] */
export const sounds = [
  ...Object.keys(men).map((kind) => [`land_${kind}`, kind === "p" ? 8 : 6, (random) => landing(kind, random), { lp: kind === "r" || kind === "k" ? 4000 : 4800, hp: 140 }]),
  ...Object.keys(men).map((kind) => [`take_${kind}`, kind === "k" ? 3 : 4, (random) => capture(kind, random), { lp: 5000 }]),
  ["major", 5, major, { lp: 4300, hp: 120, fade: 60 }],
  ["select", 6, (random) => { const out = rub(95, random, { from: 620, to: 1250, grain: 620, shape: (u) => Math.sin(Math.PI * u ** 0.6) ** 1.4 }), push = blank(95); press(push, 6, 1.9, 0.5, random); add(out, ring(push, plate(random, { low: 330, high: 1500, tones: 12, swings: 8 })), 0, 0.7 * Math.max(...out.map(Math.abs))); return out; }, { lp: 3000, hp: 240, fade: 30, rise: 6 }],
  ["deselect", 4, (random) => { const push = blank(80); press(push, 3, 2, 1, random); press(push, 14, 1.8, 0.3, random); return ring(push, [...plate(random, { low: 300, high: 1500, tones: 14, swings: 8 }), ...turned(random, 900, 9)]); }, { lp: 2800, hp: 200 }],
  ["glide", 4, (random) => rub(210, random, { from: 900, to: 620, grain: 700, wide: 1, shape: (u) => Math.sin(Math.PI * u ** 0.55) ** 1.3 }), { lp: 2600, hp: 260, fade: 60, rise: 10 }],
  ["air", 4, (random) => breath(230, random, { from: 380, to: 900, wide: 0.9, peak: 0.55 }), { lp: 2200, hp: 200, fade: 60, rise: 12 }],
  // Low bows and a soft drum: a warning, not an alarm
  ["check", 3, (random) => { const ms = 560, out = bows(ms, random, [["d3", 0, 0.3, 0.5], ["a3", 20, 0.28, 0.36], ["eb4", 70, 0.24, 0.24]], 1250), push = blank(ms); press(push, 2, 4, 1, random, 0.05); add(out, ring(push, [[147, 1, 11], [233, 0.5, 9], [352, 0.3, 8], [610, 0.14, 7]]), 0, 1.1 * Math.max(...out.map(Math.abs))); return room(out, { ms: 260, db: -17 }); }, { ...dull, fade: 140 }],
  ["check_double", 2, (random) => { const ms = 600, out = bows(ms, random, [["d3", 0, 0.34, 0.5], ["a3", 20, 0.32, 0.36], ["eb4", 110, 0.28, 0.3], ["ab4", 130, 0.24, 0.16]], 1400), push = blank(ms); press(push, 2, 4, 1, random, 0.05); press(push, 112, 3.6, 0.9, random, 0.05); add(out, ring(push, [[147, 1, 11], [233, 0.5, 9], [352, 0.3, 8], [610, 0.14, 7]]), 0, 1.1 * Math.max(...out.map(Math.abs))); return room(out, { ms: 260, db: -17 }); }, { ...dull, fade: 140 }],
  ["castle", 3, (random) => { const out = landing("r", random, 260), push = blank(260); press(push, 34, 1.4, 0.5, random); add(out, ring(push, turned(random, 980, 16)), 0, 0.4); add(out, notes(260, random, [["marimba", "a3", 4, 0.2, 0.1]]), 0, Math.max(...out.map(Math.abs))); return out; }, { lp: 4200, fade: 50 }],
  ["passing", 3, (random) => { const out = blank(230); add(out, breath(200, random, { from: 1500, to: 600, wide: 0.7, peak: 0.25 }), 0, 0.6); const most = Math.max(...out.map(Math.abs)), hit = clash(random, 1700, 0.8, 200, 22), loud = Math.max(...hit.map(Math.abs)); add(out, hit, 0, most * 2.4 / loud); tumble(out, random, 60, 2, 1500, most * 1.2); return room(out, { ms: 90 }); }, { lp: 4600 }],
  ...["q", "r", "b", "n"].map((kind) => [`promote_${kind}`, 1, (random) => promotion(kind, random), { lp: 6200, hp: 110, fade: 160, gentle: 1 }]),
  // The king loses its balance: wood creaks on its edge, and then it lies down with its whole length
  ["tip", 3, (random) => { const out = rub(300, random, { from: 380, to: 700, grain: 95, wide: 2.2, shape: (u) => Math.sin(Math.PI * u) ** 0.8 }); return out; }, { lp: 1900, hp: 180, fade: 90, rise: 20 }],
  ["topple", 3, (random) => {
    const ms = 620, out = blank(ms), push = blank(ms);
    press(push, 2, 2, 1.3, random); press(push, 19, 1.5, 0.6, random);
    for (const [at, much] of [[118, 0.4], [196, 0.22], [258, 0.12], [305, 0.07]]) { press(push, at + random() * 10, 1.5, much, random); press(push, at + 9 + random() * 5, 1.2, much * 0.5, random); }
    add(out, ring(push, plate(random, { low: 185, high: 2200, tones: 30, swings: 18 })), 0, 1.1); add(out, ring(push, turned(random, 560, 24)), 0, 0.8);
    // It rolls a little on its crown
    add(out, rub(300, random, { from: 520, to: 380, grain: 46, wide: 1.4, shape: (u) => (1 - u) ** 1.4 * Math.min(1, u * 8) }), 210, 0.16 * Math.max(...out.map(Math.abs)));
    return room(out, { ms: 260, db: -17 });
  }, { lp: 4000, hp: 105, fade: 120 }],
  // Winning, in the key of everything else: an old wooden hall, not a fanfare
  ["win", 1, (random) => {
    const ms = 2800, out = bows(ms, random, [["d3", 0, 2, 0.34], ["a3", 60, 2, 0.28], ["f#4", 300, 1.75, 0.24], ["a4", 620, 1.4, 0.18], ["d5", 900, 1.1, 0.13]], 2100);
    add(out, notes(ms, random, [["felt", "d3", 0, 2.2, 0.4], ["felt", "a3", 20, 2, 0.3], ["felt", "f#4", 300, 1.8, 0.34], ["felt", "a4", 600, 1.6, 0.34], ["felt", "d5", 900, 1.6, 0.36], ["harp", "d4", 900, 1.4, 0.16], ["harp", "a4", 980, 1.4, 0.15], ["harp", "d5", 1060, 1.3, 0.14], ["harp", "f#5", 1140, 1.3, 0.12], ["tongue", "d5", 1230, 1.1, 0.1]]), 0, 0.9);
    return room(out, { ms: 700, db: -13, dark: 3200 });
  }, { lp: 5600, hp: 90, fade: 700, gentle: 1, rise: 8 }],
  ["loss", 1, (random) => { const ms = 1900, out = bows(ms, random, [["d3", 0, 1.3, 0.36], ["f3", 40, 1.25, 0.28], ["c4", 90, 0.5, 0.22], ["bb3", 620, 0.75, 0.24]], 1200); add(out, notes(ms, random, [["felt", "c4", 90, 1, 0.34], ["felt", "bb3", 620, 1.1, 0.34], ["felt", "d3", 640, 1.2, 0.3]]), 0, 0.9); return room(out, { ms: 560, db: -14, dark: 2400 }); }, { lp: 3600, hp: 95, fade: 600, rise: 10 }],
  ["draw", 1, (random) => { const ms = 1800, out = bows(ms, random, [["g3", 0, 1.1, 0.3], ["d4", 30, 1.1, 0.24], ["a4", 420, 0.8, 0.14]], 1500); add(out, notes(ms, random, [["felt", "d4", 0, 1.2, 0.34], ["felt", "a4", 10, 1.2, 0.24], ["felt", "g3", 480, 1.1, 0.32], ["felt", "d4", 490, 1.1, 0.26]]), 0, 0.9); return room(out, { ms: 560, db: -14, dark: 2800 }); }, { lp: 4200, hp: 100, fade: 560, rise: 8 }],
  ["resign", 1, (random) => { const ms = 1300, out = notes(ms, random, [["felt", "a3", 0, 0.9, 0.34], ["felt", "d3", 240, 0.95, 0.36], ["felt", "f3", 250, 0.9, 0.2]]); return room(out, { ms: 480, db: -15, dark: 2400 }); }, { lp: 3200, hp: 100, fade: 420, rise: 4 }],
  ["timeout", 1, (random) => { const ms = 900, out = notes(ms, random, [["tongue", "a3", 0, 0.6, 0.4], ["tongue", "d4", 6, 0.6, 0.26], ["tongue", "a3", 210, 0.6, 0.3]]), push = blank(ms); press(push, 0, 1.6, 1, random); press(push, 210, 1.6, 0.7, random); add(out, ring(push, plate(random, { low: 260, high: 1700, tones: 18, swings: 12 })), 0, 0.9 * Math.max(...out.map(Math.abs))); return room(out, { ms: 320, db: -16 }); }, { lp: 3600, hp: 110, fade: 260 }],
  ["turn", 2, (random) => { const push = blank(190); press(push, 2, 2, 0.8, random); press(push, 92, 1.8, 1, random); return room(ring(push, [[523, 1, 15], [784, 0.35, 12], [1180, 0.2, 10], ...plate(random, { low: 320, high: 1400, tones: 8, swings: 8 })]), { ms: 100 }); }, { lp: 2800, hp: 220, fade: 50 }],
  // The clock on the shelf: two sides of the same small wooden escapement
  ["tick", 2, (random, n) => { const push = blank(70); press(push, 1, 0.9, 1, random); press(push, 8.5, 0.8, 0.35, random); return ring(push, turned(random, n ? 1010 : 1240, 10)); }, { lp: 3400, hp: 300 }],
  ["undo", 2, (random) => rub(230, random, { from: 620, to: 1050, grain: 520, shape: (u) => Math.sin(Math.PI * u) ** 1.2 }), { lp: 2400, hp: 240, fade: 70, rise: 12 }],
];
export const finished = ([, , make, how], n, random) => finish(make(random, n), how);
