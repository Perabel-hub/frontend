/** What every song is written with. A bar has sixteen steps; "e5.4" is a note of four steps and "-.4" a rest. */
import { key, studio } from "./studio.mjs";

const KINDS = {
  "": [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], 6: [0, 4, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m6: [0, 3, 7, 9], add9: [0, 4, 7, 14], sus: [0, 5, 7, 10],
  maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], 13: [0, 4, 10, 14, 21], "9sus": [0, 5, 7, 10, 14], m11: [0, 3, 7, 10, 17], "7b9": [0, 4, 7, 10, 13], m7b5: [0, 3, 6, 10], 69: [0, 4, 7, 9, 14],
};
function chord(name) {
  const [, root, kind] = /^([A-G][#b]?)(.*)$/.exec(name), low = key(root.toLowerCase() + "2");
  if (!KINDS[kind]) throw new Error(`chord ${name}`);
  return { name, low, notes: KINDS[kind].map(step => low + step) };
}
/** "Dm9 G13 …": one chord for every bar */
export const chords = text => text.trim().split(/\s+/).map(chord);
/** The hands of a player who moves them as little as possible from one chord to the next. The root is left to the bass. */
export function hands(all, middle, many = 4) {
  let before = null;
  return all.map(({ notes }) => {
    const wanted = (notes.length > many ? notes.slice(1) : notes).slice(0, many), low = middle - 7;
    let best = null, least = Infinity;
    for (let shift = 0; shift < 12; shift++) {
      const from = low + shift - 3, set = [...new Set(wanted.map(n => from + ((n - from) % 12 + 12) % 12))].sort((a, b) => a - b), mid = set.reduce((a, b) => a + b, 0) / set.length;
      let cost = Math.abs(mid - middle) * 1.2;
      if (before) set.forEach((n, i) => { cost += Math.abs(n - before[Math.min(i, before.length - 1)]); });
      // Two notes beside each other at the bottom would only growl
      if (set[1] - set[0] < 2) cost += 6;
      if (cost < least) { least = cost; best = set; }
    }
    return before = best;
  });
}
/** Bars of a tune as [key, step from the start, steps] */
export function tune(text) {
  const notes = []; let bar = 0;
  for (const line of text.trim().split("|")) {
    let at = 0;
    for (const word of line.trim().split(/\s+/)) { const dot = word.lastIndexOf("."), name = word.slice(0, dot), steps = Number(word.slice(dot + 1)); if (name !== "-") notes.push([key(name), bar * 16 + at, steps]); at += steps; }
    if (at !== 16) throw new Error(`bar ${bar + 1} has ${at} steps: ${line}`);
    bar++;
  }
  return notes;
}
/** A second voice under a tune: the next note of the chord that is at least a third lower */
export const below = (notes, all) => notes.map(([n, at, steps]) => { const c = all[Math.floor(at / 16) % all.length]; let low = n - 3; while (!c.notes.some(m => (m - low) % 12 === 0)) low--; return [low, at, steps]; });

/** Where a bass goes: root, octave, fifth above or below, third, seventh, and a step that leads into the next root */
const DEGREES = { R: c => c.low, O: c => c.low + 12, F: c => c.low + 7, f: c => c.low - 5, T: c => c.notes[1], S: c => c.notes.find(n => n - c.low === 10 || n - c.low === 11 || n - c.low === 9) ?? c.low + 7, N: (c, next) => next.low, A: (c, next) => next.low + (next.low > c.low ? -1 : next.low < c.low ? 1 : -2), B: (c, next) => next.low + (next.low > c.low ? -2 : 2) };

/** A song that is written section by section. `plan` is a list of [name, bars, chords]; every bar is told where it stands. */
export function compose(how, plan) {
  const bars = plan.reduce((sum, [, many]) => sum + many, 0), s = studio({ ...how, bars }), list = [], from = {};
  let bar = 0;
  for (const [part, many, text] of plan) {
    const all = typeof text === "string" ? chords(text) : text;
    (from[part] ??= []).push(bar);
    for (let i = 0; i < many; i++) list.push({ bar: bar + i, at: (bar + i) * 16, part, i, many, left: many - i, c: all[i % all.length], turn: Math.floor(i / 8) });
    bar += many;
  }
  list.forEach((one, i) => { one.next = list[(i + 1) % list.length].c; });
  const lively = (k, loud) => loud * (k % 16 === 0 ? 1.08 : k % 4 === 0 ? 1 : k % 2 === 0 ? .9 : .78);
  const all = {
    ...s, list, from, pump: [],
    /** Hands for the whole song, so that they also lead over the edge of a section */
    voices: (middle, many) => { const made = hands(list.map(({ c }) => c), middle, many); return bar => made[bar]; },
    /** "0R3 6O1 …": step, degree, and how long */
    bass(name, { c, next, at }, line, loud, more = {}) { for (const word of line.split(" ")) { const [, k, degree, long, soft] = /^([\d.]+)([A-Za-z])([\d.]+)(o?)$/.exec(word); s.note(name, DEGREES[degree](c, next), at + Number(k), Number(long), lively(Number(k), loud) * (soft ? .55 : 1), more); } },
    /** "0.3 6.1 …": a chord at a step, for so long. `roll` lets one hand follow the other. */
    comp(name, notes, at, line, loud, { roll = .04, wide = .5, side = 0, ...more } = {}) { for (const word of line.split(" ")) { const dot = word.lastIndexOf("."), k = Number(word.slice(0, dot)), long = Number(word.slice(dot + 1)); notes.forEach((n, j) => s.note(name, n, at + k + j * roll, long, lively(k, loud), { side: side + (notes.length > 1 ? (j / (notes.length - 1) - .5) * wide : 0), ...more })); } },
    /** One note of the chord after the other, in an order that is given by their numbers; a dot is a rest */
    arp(name, notes, at, order, every, long, loud, { sway = .4, ...more } = {}) { [...order].forEach((o, k) => { if (o === ".") return; const n = Number.parseInt(o, 36), up = Math.floor(n / notes.length); s.note(name, notes[n % notes.length] + up * 12, at + k * every, long, lively(k * every, loud), { side: Math.sin(k * 1.9 + at) * sway, ...more }); }); },
    /** A row of steps, such as "x..x": what is hit, and how hard: x, o or a comma */
    row(drum, { at }, text, loud, more = {}) { [...text].forEach((c, i) => { if (c !== ".") s.hit(drum, at + i * 16 / text.length, loud * (c === "x" ? 1 : c === "o" ? .6 : .32), more); }); },
    /** A tune, played as a phrase: what is long speaks, what passes is only touched */
    sing(name, notes, bar, loud, { up = 0, ...more } = {}) { for (const [n, at, steps] of notes) s.note(name, n + up, bar * 16 + at, steps, loud * (steps >= 4 ? 1 : steps >= 2 ? .88 : .72) * (at % 4 ? .94 : 1.04), more); },
  };
  return all;
}
