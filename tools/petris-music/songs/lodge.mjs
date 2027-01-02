import { below, chords, compose, tune } from "../compose.mjs";

/** Snow outside, a felt piano and a guitar by the fire, strings that come closer, and brushes that keep the evening going. No bells. */
export default function lodge() {
  const A = "Gmaj9 Em9 Cmaj9 D9sus Gmaj9 Bm7 Cmaj9 D9sus", B = "Cmaj9 Bm7 Am9 D13 Cmaj9 B7b9 Em9 A9", D = "Em9 Cmaj9 Gadd9 D Am9 Em9 Cmaj9 D9sus";
  const s = compose({ bpm: 96, swing: .18, seed: 8808, room: [1.8, 3200], echo: 3, human: .016 }, [["intro", 4, "Cmaj9 D9sus Gmaj9 D9sus"], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "Cmaj9 Gadd9 Am9 D9sus Cmaj9 Gadd9 Am9 D9sus"], ["play", 16, D], ["a3", 16, A]]);
  const guitar = s.voices(57, 4), pad = s.voices(60, 3);
  const first = tune("d5.2 b4.2 -.2 d5.2 e5.2 d5.2 b4.4 | g4.2 b4.2 -.2 b4.2 a4.2 g4.2 e4.4 | e4.2 g4.2 -.2 b4.2 d5.2 b4.2 g4.4 | a4.6 g4.2 a4.4 -.4 | d5.2 b4.2 -.2 d5.2 e5.2 d5.2 b4.4 | f#5.2 d5.2 -.2 d5.2 e5.2 d5.2 b4.4 | e5.3 d5.3 b4.2 g4.2 a4.2 b4.4 | a4.6 g4.2 g4.4 -.4");
  const second = tune("-.2 g4.2 b4.2 d5.2 g5.3 f#5.1 d5.4 | -.2 g4.2 b4.2 e5.2 d5.3 b4.1 g4.4 | -.2 g4.2 b4.2 d5.2 e5.3 d5.1 b4.4 | a4.3 c5.3 d5.2 a4.8 | -.2 g4.2 b4.2 d5.2 g5.3 a5.1 g5.4 | f#5.3 d5.3 b4.2 d5.4 -.4 | e5.2 d5.2 b4.2 g4.2 a4.2 b4.2 g4.4 | g4.8 -.8");
  const song = tune("e5.6 d5.2 b4.8 | d5.6 c5.2 a4.4 f#4.4 | c5.6 b4.2 a4.4 g4.4 | f#4.4 a4.4 b4.8 | e5.6 d5.2 b4.4 g4.4 | d#5.6 c5.2 a4.8 | g4.4 b4.4 e5.4 f#5.4 | e5.6 c#5.2 a4.8");
  const walk = tune("-.2 g4.2 b4.2 d5.2 -.2 b4.2 g4.4 | -.2 e4.2 g4.2 b4.2 -.2 g4.2 e4.4 | -.2 d4.2 g4.2 b4.2 -.2 a4.2 g4.4 | f#4.4 a4.4 -.8 | -.2 e4.2 a4.2 c5.2 -.2 b4.2 a4.4 | -.2 g4.2 b4.2 e5.2 -.2 d5.2 b4.4 | -.2 e4.2 g4.2 b4.2 d5.4 b4.4 | a4.8 -.8");
  const bow = tune("b4.12 -.4 | g4.8 e4.8 | d5.12 -.4 | a4.8 d5.8 | c5.12 -.4 | b4.8 g4.8 | e5.8 d5.8 | c5.8 a4.8");
  for (const here of s.list) {
    const { part, i, left, bar, at, c } = here, still = part === "rest" || part === "intro" && i < 2, full = !["intro", "rest"].includes(part), hand = [c.low + 12 > 52 ? c.low : c.low + 12, ...guitar(bar)];
    // Fingers on a guitar: the thumb on the beat, the others between
    s.arp("guitar", hand, at, still ? "0..2..3..4......" : i % 2 ? "0.2.3.1.0.2.4.3." : "0.2.3.4.1.3.2.4.", 1, 5, still ? .15 : .115, { sway: .15, side: -.3, room: .22 });
    s.bass("contra", here, still ? "0R12" : i % 4 === 3 ? "0R5 6f2o 8f5 14A2" : i % 2 ? "0R5 7R1o 8f5 14R2o" : "0R7 8f5 14f2o", .6, { room: .1 });
    if (full && part !== "a" || still) s.comp("strings", pad(bar), at, "0.16", part === "b" ? .03 : .02, { roll: 0, wide: 1.2, room: .45 });
    if (part === "a2" || part === "a3") s.comp("felt", guitar(bar), at, i % 2 ? "4.3 11.4" : "6.6", .07, { roll: .15, side: .3, room: .3 });
    if (part === "b") s.comp("rhodes", guitar(bar), at, i % 2 ? "3.4 10.4" : "0.5 8.5", .045, { roll: .1, side: .35, room: .3 });
    if (still) { s.row("swish", here, "x.......x.......", .06, { side: -.2, room: .2 }); continue; }
    s.row("softkick", here, i % 2 ? "x......x..o....." : "x.........x.....", .29); s.row("brush", here, left === 1 ? "....x..o..o.x.ox" : "....x.......x...", .15, { side: .1, room: .2 }); s.row("swish", here, "x...x...x...x...", .055, { side: -.25 });
    if (full) { s.row("shaker", here, i % 2 ? "..x...x...x..ox." : "..x...x...x...x.", .045, { side: .4, room: .1 }); s.row("deepwood", here, i % 4 === 1 ? "......o......o.." : "..............o.", .06, { side: -.45, room: .35 }); if (part === "play" || part === "a3") s.row("tambour", here, i % 2 ? "x.....o...x....." : "x.........o.....", .09, { side: -.2, room: .25 }); }
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("felt", first, at("a"), .23, { room: .32 }); s.sing("felt", second, at("a") + 8, .23, { room: .32 });
  s.sing("nylon", first, at("a2"), .38, { side: .15, room: .28 }); s.sing("felt", below(first, a), at("a2"), .08, { side: -.25, room: .32 }); s.sing("felt", second, at("a2") + 8, .22, { room: .32 }); s.sing("strings", below(second, a), at("a2") + 8, .028, { side: .35, room: .45 });
  s.sing("strings", song, at("b"), .07, { room: .45 }); s.sing("felt", below(song, b), at("b"), .1, { side: -.2, room: .32 }); s.sing("felt", song, at("b") + 8, .21, { room: .32 }); s.sing("strings", below(song, b), at("b") + 8, .035, { side: .3, room: .45 });
  for (const k of [0, 8]) s.sing(k ? "felt" : "nylon", walk, at("play") + k, k ? .2 : .36, { side: k ? 0 : .2, room: .3 }); s.sing("strings", bow, at("play") + 8, .045, { side: .3, room: .5 });
  s.sing("felt", second, at("a3"), .22, { room: .32 }); s.sing("nylon", first, at("a3") + 8, .34, { side: .15, room: .28 }); s.sing("strings", first, at("a3") + 8, .03, { side: -.3, room: .5 });
  const [left, right] = s.mix({ warm: .4, shape: { guitar: { low: 90, high: 4600 }, strings: { low: 200, high: 2800 }, contra: { high: 1600 }, felt: { low: 110, high: 4400 }, nylon: { low: 120, high: 4800 }, rhodes: { low: 150, high: 3400 } } });
  return { s, left, right, kit: { balance: [3, -6, 1], groove: [["shaker", "..x..o..x..o..xo", .45], ["deepwood", "...x..o....x..o.", .5], ["tambour", "x.....o.x....o..", .45], ["bongo", "......o.....x...", .45]], shine: ["felt", "0..1..2...3...2.", 62], pulse: ["contra", "x.....x.x.....x."] } };
}
