/** One song for every place of PETRIS, written for it. A bar has sixteen steps; "e5.4" is a note of four steps and "-.4" a rest. */
import { key, studio } from "./studio.mjs";

const KINDS = { "": [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m6: [0, 3, 7, 9], m9: [0, 3, 7, 10, 14], add9: [0, 4, 7, 14], sus: [0, 5, 7] };
const chord = name => { const [, root, kind] = /^([A-G][#b]?)(.*)$/.exec(name); const low = key(root.toLowerCase() + "2"); return { low, notes: KINDS[kind].map(step => low + step) }; };
/** The notes of a chord, each in the octave that starts at `from`, so that one chord leads to the next without a leap */
const near = ({ notes }, from) => [...new Set(notes.map(n => from + (((n - from) % 12) + 12) % 12))].sort((a, b) => a - b);
const chords = text => text.trim().split(/\s+/).map(chord);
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
const below = (notes, all) => notes.map(([n, at, steps]) => { const c = all[Math.floor(at / 16) % all.length]; let low = n - 3; while (!c.notes.some(m => (m - low) % 12 === 0)) low--; return [low, at, steps]; });
const times = (n, f) => { for (let i = 0; i < n; i++) f(i); };
/** A row of steps, such as "x..x": what is hit, and how hard: x, o or a dot */
const row = (s, drum, bar, text, loud, how) => [...text].forEach((c, i) => { if (c !== "." && c !== " ") s.hit(drum, bar * 16 + i * 16 / text.length, loud * (c === "x" ? 1 : c === "o" ? .55 : .3), how); });
const sing = (s, name, notes, bar, loud, how = {}) => notes.forEach(([n, at, steps]) => s.note(name, n + (how.up ?? 0), bar * 16 + at, steps, loud, how));

const songs = {
  /** Neon and plastic: a driving synthesizer */
  arcade() {
    const s = studio({ bpm: 126, bars: 48, seed: 11, room: [1.5, 4200] }), pump = [];
    const a = chords("Am F C G Am F G Em"), b = chords("F G Am C F G Am E");
    const first = tune("a4.3 c5.3 e5.2 d5.4 c5.4 | a4.3 c5.3 f5.2 e5.4 c5.4 | g4.3 c5.3 e5.2 g5.4 e5.4 | d5.6 b4.6 g4.4 | a4.3 c5.3 e5.2 a5.4 g5.4 | f5.3 e5.3 c5.2 a4.8 | b4.3 d5.3 g5.2 f5.4 d5.4 | e5.12 -.4");
    const second = tune("a5.6 g5.2 f5.4 e5.4 | g5.6 f5.2 d5.4 b4.4 | c5.3 e5.3 a5.2 b5.4 a5.4 | g5.8 e5.8 | a5.6 g5.2 f5.4 a5.4 | b5.6 a5.2 g5.4 d5.4 | c6.6 b5.2 a5.4 e5.4 | g#5.8 b5.4 e5.4");
    const plan = [[a, 0], [a, 1], [b, 2], [a, 3], [b, 4], [b, 5]];
    plan.forEach(([all, part], p) => times(8, i => {
      const bar = p * 8 + i, c = all[i], at = bar * 16, high = near(c, 64), full = part !== 0 && part !== 4;
      near(c, 55).forEach((n, j) => s.note("pad", n, at, 16, part === 4 ? .1 : .08, { side: j % 2 ? .6 : -.6, room: .35 }));
      if (part !== 4 || i > 3) times(8, k => s.note("bass", c.low + (k % 4 === 3 ? 12 : 0), at + k * 2 + (k % 2 ? 0 : .02), 1.6, k % 2 ? .2 : .155));
      else s.note("round", c.low, at, 15, .3);
      times(16, k => { if (part === 4 && k % 2) return; const n = [...high, high[0] + 12][[0, 1, 2, 3, 2, 1, 2, 3][k % 8]]; s.note("pluck", n + (part === 5 && k % 4 === 2 ? 12 : 0), at + k, 1, (part === 0 ? .09 : .075) * (k % 4 === 2 ? 1.3 : 1), { side: k % 2 ? .5 : -.5, echo: .35, room: .2 }); });
      if (full) [2, 6, 10, 14].forEach(k => high.forEach((n, j) => s.note("stab", n, at + k, 1.2, .055, { side: (j - 1) * .5 })));
      if (part !== 4) { times(4, k => { s.hit("kick", at + k * 4, .42); pump.push(at + k * 4); }); row(s, "clap", bar, part ? "....x.......x..." : "................", .17, { room: .25 }); row(s, "hat", bar, part ? ".ox..ox..ox..ox." : "..x...x...x...x.", .07, { side: .25 }); if (full) row(s, "open", bar, "..x...x...x...x.", .035, { side: -.2 }); }
      else { s.hit("kick", at, .3); pump.push(at); row(s, "rim", bar, "....x.......x...", .09, { room: .3 }); }
      if (i === 7) row(s, "snare", bar, part === 4 ? "x.x.x.x.xxxxxxxx" : "..........x.x.xx", .1, { room: .2 });
      if (i === 0 && part) s.hit("crash", at, .07, { room: .3 });
    }));
    sing(s, "pluck", first, 0, .15, { echo: .4, room: .3 });
    for (const bar of [8, 24]) sing(s, "lead", first, bar, .12, { echo: .25, room: .25 });
    sing(s, "pluck", below(first, a), 24, .09, { side: .4, echo: .3 });
    sing(s, "glass", second, 32, .13, { room: .5, echo: .3 });
    for (const bar of [16, 40]) { sing(s, "lead", second, bar, .125, { echo: .25, room: .25 }); sing(s, "lead", below(second, b), bar, .05, { side: -.5, room: .3 }); }
    sing(s, "glass", second, 40, .05, { up: 12, side: .3, room: .5 });
    return s.mix({ pump, under: ["pad", "bass", "stab", "pluck"], depth: .55, warm: .25 });
  },
  /** A steel drum and a ukulele at the beach */
  sea() {
    const s = studio({ bpm: 112, bars: 40, swing: .18, seed: 22, room: [1.1, 5200], human: .009 });
    const a = chords("D Bm G A D F#m G A"), b = chords("G A F#m Bm Em A D D");
    const first = tune("f#5.4 a5.2 f#5.2 d5.4 e5.2 f#5.2 | d5.6 b4.2 d5.8 | g5.4 b5.2 g5.2 e5.4 d5.2 e5.2 | e5.6 c#5.2 a4.8 | f#5.4 a5.2 f#5.2 d5.4 e5.2 f#5.2 | a5.6 f#5.2 c#5.8 | b4.2 d5.2 g5.4 f#5.2 e5.2 d5.4 | e5.12 -.4");
    const second = tune("b5.4 a5.2 g5.2 b5.8 | a5.4 g5.2 e5.2 c#5.8 | a5.4 f#5.2 a5.2 c#6.4 a5.4 | b5.12 -.4 | g5.4 f#5.2 e5.2 g5.4 b5.4 | a5.4 g5.2 f#5.2 e5.8 | f#5.2 e5.2 d5.4 a5.4 f#5.4 | d5.12 -.4");
    [a, a, b, a, b].forEach((all, part) => times(8, i => {
      const bar = part * 8 + i, at = bar * 16, c = all[i], open = near(c, 62), calm = part === 0;
      const five = c.low + 7 > 47 ? c.low - 5 : c.low + 7;
      [[0, 0, 5], [6, 0, 2], [8, 7, 4], [14, 0, 2]].forEach(([k, up, long]) => s.note("round", up ? five : c.low, at + k, long, .22));
      // A strum: the strings one after the other, up and down in turn
      [[4, 1], [6, .5], [10, .6], [12, 1], [14, .5]].forEach(([k, loud], turn) => { const strings = [...open, open[0] + 12]; (turn % 2 ? strings.reverse() : strings).forEach((n, j) => s.note("uke", n, at + k + j * .11, 1.7, .17 * loud, { side: -.35, room: .15 })); });
      if (!calm) open.forEach((n, j) => s.note("reed", n - 12, at, 15, .024, { side: .5 - j * .2, room: .3 }));
      row(s, "shaker", bar, "x.oxo.ox" + "x.oxo.ox", .1, { side: .4 });
      row(s, "thud", bar, calm ? "x.......x......." : "x.......x.....o.", .32); row(s, "rim", bar, "....x.......x...", .12, { room: .2 });
      if (!calm) { row(s, "conga", bar, "..o...o...xo..x.", .17, { side: -.3 }); row(s, "bongo", bar, i % 2 ? "....o..o....o.oo" : "....o..o........", .13, { side: -.45 }); }
      if (part === 2 || part === 4) times(8, k => s.note("marimba", open[[0, 2, 1, 2][k % 4]] + 12, at + k * 2, 1.5, .055, { side: .45, room: .2 }));
    }));
    sing(s, "marimba", first, 0, .17, { side: .15, room: .25 }); sing(s, "steel", first, 8, .19, { room: .3, echo: .12 }); sing(s, "steel", first, 24, .17, { room: .3, echo: .12 }); sing(s, "flute", below(first, a), 24, .06, { side: -.3, room: .35 });
    for (const bar of [16, 32]) { sing(s, "steel", second, bar, .18, { room: .3, echo: .12 }); sing(s, "steel", below(second, b), bar, .075, { side: -.3, room: .3 }); }
    s.hit("wave", 0, .05, { side: -.4 }); s.hit("wave", 20 * 16, .05, { side: .4 });
    return s.mix({ warm: .2 });
  },
  /** Bamboo, koto and great drums */
  dojo() {
    const s = studio({ bpm: 108, bars: 40, seed: 33, room: [2.3, 3600], human: .008 });
    const a = chords("Am Am F E5 Am Am F E5"), b = chords("F G Am Am F E5 Am Am");
    const first = tune("e5.8 f5.2 e5.2 c5.4 | b4.6 c5.2 a4.8 | a4.4 b4.2 c5.2 e5.4 f5.4 | e5.12 -.4 | a5.6 f5.2 e5.4 c5.4 | b4.2 c5.2 e5.4 c5.2 b4.2 a4.4 | f4.4 a4.4 b4.4 c5.4 | b4.12 -.4");
    const second = tune("a5.2 a5.2 f5.2 a5.2 c6.4 a5.4 | b5.2 b5.2 g5.2 b5.2 d6.4 b5.4 | c6.4 b5.2 a5.2 e5.8 | a5.2 b5.2 a5.2 e5.2 c5.4 e5.4 | f5.2 f5.2 a5.2 f5.2 c6.4 a5.4 | b5.4 a5.2 f5.2 e5.8 | a5.2 e5.2 c5.2 b4.2 a4.8 | a4.12 -.4");
    const runs = { Am: ["a3", "e4", "a4", "b4", "c5", "b4", "a4", "e4"], F: ["f3", "c4", "a4", "b4", "c5", "a4", "f4", "c4"], E5: ["e3", "b3", "e4", "b4", "c5", "b4", "e4", "b3"], G: ["g3", "d4", "g4", "b4", "d5", "b4", "g4", "d4"] };
    const name = [["Am", "Am", "F", "E5", "Am", "Am", "F", "E5"], ["F", "G", "Am", "Am", "F", "E5", "Am", "Am"]];
    [0, 0, 1, 0, 1].forEach((kind, part) => times(8, i => {
      const bar = part * 8 + i, at = bar * 16, c = (kind ? b : a)[i], calm = part === 0;
      runs[name[kind][i]].forEach((n, k) => s.note("koto", key(n), at + k * 2, 3, k % 4 ? .1 : .14, { side: k % 2 ? .35 : -.15, room: .25 }));
      if (!calm) near(c, 50).forEach((n, j) => s.note("strings", n, at, 16, .06, { side: j % 2 ? .55 : -.55, room: .4 }));
      s.note("round", c.low, at, 7, calm ? .2 : .26); if (!calm) s.note("round", c.low, at + 10, 5, .2);
      row(s, "taiko", bar, calm ? "x.........o....." : kind ? "x..o..x.x..o..xo" : "x.....o.x.....o.", calm ? .34 : .42, { room: .3 });
      if (!calm) row(s, "small", bar, kind ? "..xx..x...xx..xx" : "....x..o....x.oo", .13, { side: .35, room: .3 });
      row(s, "block", bar, i % 4 === 3 ? "....x.......x.xx" : "....x.......x...", .09, { side: -.45, room: .35 }); if (kind) row(s, "shaker", bar, "x.o.x.o.x.o.x.o.", .07, { side: .3 });
      if (i === 7) row(s, "taiko", bar, "........x.x.xxxx", .28, { side: -.2, room: .35 });
    }));
    sing(s, "koto", first, 0, .2, { up: 0, room: .35 }); sing(s, "shakuhachi", first, 8, .15, { room: .5 }); sing(s, "shakuhachi", first, 24, .15, { room: .5 }); sing(s, "koto", first, 24, .1, { up: 12, side: .3, room: .35 });
    for (const bar of [16, 32]) { sing(s, "koto", second, bar, .21, { room: .35 }); sing(s, "koto", second, bar, .11, { up: -12, side: -.3, room: .3 }); }
    sing(s, "shakuhachi", second, 32, .09, { room: .5 });
    return s.mix({ warm: .25 });
  },
  /** Slow light over the earth */
  space() {
    const s = studio({ bpm: 98, bars: 32, seed: 44, room: [3.6, 4600], echo: 6 }), pump = [];
    const a = chords("Bm9 Gmaj7 Dadd9 A Bm9 Gmaj7 Em7 F#m7"), b = chords("Gmaj7 A Bm Dadd9 Gmaj7 A F#m7 Bm");
    const first = tune("f#5.6 d5.2 b4.8 | a5.6 f#5.2 d5.8 | f#5.6 e5.2 d5.4 a4.4 | e5.12 c#5.4 | f#5.6 d5.2 b5.8 | a5.4 g5.4 d5.8 | g5.6 f#5.2 e5.4 b4.4 | c#5.12 -.4");
    const second = tune("b5.8 a5.4 g5.4 | a5.8 e5.4 c#5.4 | d5.4 f#5.4 b5.8 | a5.12 f#5.4 | b5.6 c#6.2 d6.8 | c#6.6 b5.2 a5.8 | a5.6 f#5.2 c#5.8 | b4.12 -.4");
    [a, b, a, b].forEach((all, part) => times(8, i => {
      const bar = part * 8 + i, at = bar * 16, c = all[i], high = near(c, 66), calm = part === 0;
      near(c, 54).forEach((n, j) => s.note("pad", n, at, 16, .085, { side: [-.7, .7, -.3, .3, 0][j], room: .5 })); if (part % 2) near(c, 59).slice(0, 3).forEach((n, j) => s.note("choir", n, at, 16, .05, { side: (j - 1) * .6, room: .7 }));
      s.note("round", c.low, at, 9, .28); s.note("round", c.low + (i % 2 ? 7 : 0), at + 10, 5, .2);
      const climb = [...high, ...high.map(n => n + 12)]; times(16, k => { if (calm && k % 2) return; s.note("pluck", climb[[0, 2, 4, 1, 3, 5, 2, 4][(k + i * 3) % 8] % climb.length], at + k, 1, .04 * (k % 4 ? .8 : 1.25), { side: Math.sin(k * .8), echo: .5, room: .4 }); });
      if (!calm) { [0, 7, 10].forEach(k => { s.hit("kick", at + k, k ? .2 : .36); pump.push(at + k); }); row(s, "clap", bar, "........x.......", .1, { room: .6 }); row(s, "hat", bar, "..o.x.o...o.x.oo", .05, { side: .35, room: .2 }); row(s, "rim", bar, "...o.......o..o.", .045, { side: -.5, echo: .5 }); }
      else if (i % 2 === 0) { s.hit("thud", at, .3, { room: .4 }); pump.push(at); }
    }));
    for (const bar of [0, 16]) sing(s, "glass", first, bar, .14, { room: .6, echo: .35 }); sing(s, "glass", below(first, a), 16, .055, { side: .4, room: .6 });
    sing(s, "glass", second, 8, .14, { room: .6, echo: .35 }); sing(s, "lead", second, 24, .075, { room: .5, echo: .35 }); sing(s, "glass", second, 24, .07, { up: 12, side: -.3, room: .6 });
    return s.mix({ pump, under: ["pad", "choir", "round"], depth: .4, warm: .3 });
  },
  /** Two squares, a triangle and noise: nothing that an old console could not play */
  retro() {
    const s = studio({ bpm: 150, bars: 56, seed: 55, room: [.25, 6000], human: 0 }), dry = { room: 0 };
    const a = chords("C G Am F C G F G"), b = chords("Am Em F C Dm G C G");
    const first = tune("e5.2 g5.2 c6.2 g5.2 e5.2 g5.2 c6.4 | d5.2 g5.2 b5.2 g5.2 d5.2 g5.2 b5.4 | c5.2 e5.2 a5.2 e5.2 c5.2 e5.2 a5.4 | a5.2 g5.2 f5.2 e5.2 f5.4 c5.4 | e5.2 g5.2 c6.2 g5.2 e6.4 c6.4 | d6.2 b5.2 g5.2 b5.2 d6.4 g5.4 | a5.2 c6.2 f6.2 e6.2 d6.2 c6.2 a5.4 | b5.4 g5.4 g5.2 a5.2 b5.4");
    const second = tune("c6.4 b5.2 a5.2 e5.4 a5.4 | b5.4 a5.2 g5.2 e5.8 | a5.4 g5.2 f5.2 c5.4 f5.4 | g5.12 -.4 | f5.2 a5.2 d6.4 c6.2 a5.2 f5.4 | g5.2 b5.2 d6.4 b5.2 a5.2 g5.4 | e5.2 g5.2 c6.4 e6.4 d6.2 c6.2 | d6.8 b5.4 g5.4");
    [a, a, b, a, b, a, b].forEach((all, part) => times(8, i => {
      const bar = part * 8 + i, at = bar * 16, c = all[i], open = near(c, 60), calm = part === 0 || part === 4, five = c.low + 7;
      times(8, k => s.note("tri", (k % 4 === 2 ? five : c.low) + (k % 2 ? 12 : 0), at + k * 2, 1.8, .2, dry));
      // Chords as the old machines played them: one note after the other, very fast
      if (!calm) times(4, k => times(3, j => s.note("chip2", open[j], at + k * 4 + 2 + j * .66, .66, .1, dry))); else if (part === 4) times(8, k => s.note("chip2", open[[0, 1, 2, 1][k % 4]], at + k * 2, 1.6, .09, dry));
      row(s, "chipkick", bar, calm ? "x.......x......." : "x.....x.x.......", .34, dry); if (part) row(s, "chipsnare", bar, i === 7 ? "....x.....x.xxxx" : "....x.......x...", .15, dry); row(s, "chiphat", bar, calm ? "x...x...x...x..." : "x.o.x.o.x.o.x.oo", .1, dry);
    }));
    [0, 8, 24, 40].forEach((bar, i) => { sing(s, "chip", first, bar, .13, dry); if (i > 1) sing(s, "chip2", below(first, a), bar, .075, dry); });
    [16, 32, 48].forEach((bar, i) => { sing(s, i === 1 ? "chip2" : "chip", second, bar, .135, dry); if (i !== 1) sing(s, "chip2", below(second, b), bar, .075, dry); });
    return s.mix({ warm: .5, loud: .14 });
  },
  /** A slow jazz trio with a vibraphone */
  cafe() {
    const s = studio({ bpm: 88, bars: 32, swing: .3, seed: 66, room: [1.2, 3800], human: .012 });
    const a = chords("Cmaj7 A7 Dm7 G7 Em7 A7 Dm7 G7"), b = chords("Fmaj7 Fm6 Em7 A7 Dm7 G7 Cmaj7 G7");
    const first = tune("e5.3 g5.1 b5.4 a5.2 g5.2 e5.4 | g5.3 e5.1 c#5.4 e5.8 | f5.3 a5.1 c6.4 a5.2 f5.2 d5.4 | f5.2 e5.2 d5.2 b4.2 d5.8 | g5.3 b5.1 d6.4 b5.2 g5.2 e5.4 | c#6.3 b5.1 a5.4 g5.2 e5.2 c#5.4 | d5.2 f5.2 a5.2 c6.2 b5.4 a5.4 | g5.10 -.6");
    const second = tune("a5.6 g5.2 e5.4 c5.4 | g#5.6 g5.2 f5.4 d5.4 | g5.6 e5.2 d5.4 b4.4 | c#5.2 e5.2 g5.4 a5.8 | f5.3 e5.1 d5.4 a5.2 c6.2 a5.4 | b5.4 a5.2 g5.2 f5.4 d5.4 | e5.12 g5.4 | -.4 d5.2 e5.2 f5.2 g5.2 a5.2 b5.2");
    [a, b, a, b].forEach((all, part) => times(8, i => {
      const bar = part * 8 + i, at = bar * 16, c = all[i], next = all[(i + 1) % 8], hands = near(c, 55), calm = part === 0;
      // The bass walks: root, third, fifth, and a half step into the next root
      const low = c.low > 43 ? c.low - 12 : c.low, to = next.low > 43 ? next.low - 12 : next.low, walk = [low, low + c.notes[1] - c.low, low + 7, to + (to < low + 5 ? 1 : -1)];
      walk.forEach((n, k) => s.note("upright", n, at + k * 4, 3.9, .5, { room: .1 }));
      const plays = [[[0, 5], [6.5, 2], [11, 3]], [[3, 4], [10, 4]]][i % 2]; plays.forEach(([k, long]) => hands.forEach((n, j) => s.note("rhodes", n, at + k + j * .05, long, .062, { side: -.35 + j * .1, room: .25 })));
      row(s, "ride", bar, "x...x.ox...x.o..".slice(0, 16), .09, { side: .35 }); row(s, "brush", bar, "....x.......x...", .2, { side: .1, room: .2 }); if (!calm) { row(s, "thud", bar, "x.....o.x.......", .24); row(s, "swish", bar, "x...x...x...x...", .05, { side: -.2 }); row(s, "rim", bar, i % 2 ? "...............o" : ".......o........", .07, { side: -.3, room: .25 }); }
    }));
    sing(s, "vibes", first, 0, .17, { room: .35 }); sing(s, "piano", second, 8, .2, { room: .3 }); sing(s, "vibes", below(second, b), 8, .05, { side: .35, room: .35 });
    sing(s, "piano", first, 16, .19, { room: .3 }); sing(s, "vibes", below(first, a), 16, .06, { side: .35, room: .35 }); sing(s, "vibes", second, 24, .17, { room: .35 }); sing(s, "piano", below(second, b), 24, .08, { side: -.3, room: .3 });
    return s.mix({ warm: .35 });
  },
  /** Harp, kalimba and voices under water */
  deep() {
    const s = studio({ bpm: 90, bars: 32, seed: 77, room: [3.4, 2600], echo: 6, human: .01 });
    const a = chords("Gmaj7 Em7 Cmaj7 D Gmaj7 Bm7 Cmaj7 D"), b = chords("Em Bm C G Am7 Bm7 C D");
    const first = tune("d5.4 g5.2 b5.2 a5.4 g5.4 | b5.6 a5.2 g5.4 e5.4 | e5.4 g5.2 b5.2 c6.4 b5.4 | a5.12 -.4 | d5.4 g5.2 b5.2 d6.4 b5.4 | a5.6 f#5.2 d5.8 | e5.2 g5.2 c6.4 b5.2 a5.2 g5.4 | f#5.6 g5.2 a5.8");
    const second = tune("b5.8 g5.4 e5.4 | d5.6 e5.2 f#5.8 | g5.6 a5.2 g5.4 e5.4 | d5.12 -.4 | c6.6 b5.2 a5.4 e5.4 | d6.6 c6.2 b5.4 f#5.4 | e6.4 d6.2 c6.2 b5.4 g5.4 | a5.12 -.4");
    [a, b, a, b].forEach((all, part) => times(8, i => {
      const bar = part * 8 + i, at = bar * 16, c = all[i], mid = near(c, 55), up = [c.low + 12, ...mid, ...mid.map(n => n + 12)], calm = part === 0;
      times(8, k => s.note("harp", up[[0, 1, 2, 3, 4, 3, 2, 1][k] % up.length], at + k * 2, 5, k ? .12 : .16, { side: -.5 + k * .12, room: .4 }));
      mid.forEach((n, j) => s.note("pad", n, at, 16, .05, { side: j % 2 ? .6 : -.6, room: .6 })); if (!calm) near(c, 60).slice(0, 3).forEach((n, j) => s.note("choir", n, at, 16, .045, { side: (1 - j) * .6, room: .8 }));
      s.note("round", c.low, at, 7, .28); s.note("round", c.low, at + 8, 7, .2);
      row(s, "thud", bar, calm ? "x..............." : "x.....o.x.......", .28, { room: .3 }); if (!calm) { row(s, "bongo", bar, "....x..o....x...", .09, { side: .4, room: .5 }); row(s, "shaker", bar, "o.x.o.x.o.x.o.x.", .05, { side: -.35, room: .2 }); }
      if (i % 2) s.hit("drop", at + 6 + i, .06, { side: i % 4 > 1 ? .7 : -.7, echo: .9, room: .8 });
    }));
    for (const bar of [0, 16]) sing(s, "kalimba", first, bar, .2, { room: .4, echo: .3 }); sing(s, "kalimba", below(first, a), 16, .08, { side: .4, room: .4 });
    for (const bar of [8, 24]) sing(s, "flute", second, bar, .12, { room: .6, echo: .2 }); sing(s, "kalimba", second, 24, .1, { side: -.3, room: .5, echo: .3 });
    return s.mix({ warm: .5 });
  },
  /** Sleigh bells, a guitar and a celesta by the fire */
  lodge() {
    const s = studio({ bpm: 116, bars: 40, swing: .12, seed: 88, room: [1.5, 4400], human: .009 });
    const a = chords("C G Am F C Em F G"), b = chords("F C G Am F C Dm G");
    const first = tune("e5.4 g5.2 e5.2 c5.4 d5.2 e5.2 | d5.6 b4.2 g4.8 | c5.4 e5.2 c5.2 a4.4 b4.2 c5.2 | c5.6 a4.2 f4.4 a4.4 | e5.4 g5.2 e5.2 c6.4 b5.2 a5.2 | g5.6 b5.2 e5.8 | a5.4 g5.2 f5.2 a5.4 c6.4 | b5.6 a5.2 g5.8");
    const second = tune("a5.4 c6.2 a5.2 f5.4 a5.4 | g5.6 e5.2 c5.4 e5.4 | d5.4 g5.2 b5.2 d6.4 b5.4 | c6.8 a5.8 | a5.4 c6.2 a5.2 f5.4 a5.4 | g5.4 c6.2 b5.2 g5.4 e5.4 | f5.4 a5.2 f5.2 d5.4 f5.4 | g5.12 -.4");
    [a, a, b, a, b].forEach((all, part) => times(8, i => {
      const bar = part * 8 + i, at = bar * 16, c = all[i], open = near(c, 52), strings = [...open, ...open.map(n => n + 12)], calm = part === 0;
      // Picked at first, then strummed
      if (calm) times(8, k => s.note("guitar", k % 4 ? strings[[0, 2, 4, 3][k % 4]] : c.low + 12, at + k * 2, 4, k % 4 ? .12 : .16, { side: -.3, room: .2 }));
      else [[0, 1], [4, .7], [6, .5], [10, .5], [12, .8], [14, .5]].forEach(([k, loud], turn) => (turn % 2 ? [...strings].reverse().slice(0, 4) : strings).forEach((n, j) => s.note("guitar", n, at + k + j * .1, 2.4, .1 * loud, { side: -.35, room: .15 })));
      const five = c.low + 7 > 47 ? c.low - 5 : c.low + 7; s.note("upright", c.low, at, 7, .45); s.note("upright", five, at + 8, 7, .38);
      if (!calm) near(c, 57).forEach((n, j) => s.note("strings", n, at, 16, .05, { side: j % 2 ? .6 : -.2, room: .4 }));
      row(s, "sleigh", bar, calm ? "x...o...x...o..." : "x.o.x.o.x.o.x.o.", .1, { side: .35, room: .2 }); if (!calm) { row(s, "thud", bar, "x.......x.....o.", .34); row(s, "brush", bar, "....x.......x...", .2, { room: .2 }); row(s, "block", bar, i % 2 ? "......o.......o." : "................", .05, { side: -.5 }); }
    }));
    sing(s, "celesta", first, 0, .1, { up: 12, room: .4 }); sing(s, "celesta", first, 8, .1, { up: 12, room: .4 }); sing(s, "piano", first, 8, .12, { side: .2, room: .3 }); sing(s, "celesta", first, 24, .08, { up: 12, room: .4 }); sing(s, "flute", first, 24, .1, { room: .4 }); sing(s, "piano", below(first, a), 24, .09, { side: .3, room: .3 });
    for (const bar of [16, 32]) { sing(s, "reed", second, bar, .1, { room: .3 }); sing(s, "reed", below(second, b), bar, .045, { side: -.3, room: .3 }); } sing(s, "bell", second, 32, .07, { up: 12, side: .3, room: .5 });
    return s.mix({ warm: .3 });
  },
};
export default songs;
