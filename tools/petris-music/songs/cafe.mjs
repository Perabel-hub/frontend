import { below, chords, compose, tune } from "../compose.mjs";

/** Rain outside and a small jazz group inside: an electric piano, a guitar, a double bass that walks when it feels like it, and brushes. */
export default function cafe() {
  const A = "Fmaj9 D7b9 Gm9 C13 Am7 D7b9 Gm9 C13", B = "A#maj9 A#m6 Am7 D7b9 Gm9 C13 Fmaj9 F9", D = "D#maj9 Dm7 Cm9 F13 A#maj9 Am7 Gm9 C13";
  const s = compose({ bpm: 98, swing: .2, seed: 6606, room: [1.3, 3400], echo: 3, human: .016 }, [["intro", 4, "Gm9 C13 Am7 D7b9"], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "Gm9 Am7 A#maj9 C9sus Gm9 Am7 A#maj9 C9sus"], ["play", 16, D], ["a3", 16, A], ["home", 4, "Gm9 C13 Fmaj9 C13"]]);
  const piano = s.voices(58, 4), strings = s.voices(62, 3);
  const first = tune("-.2 a4.2 c5.2 e5.3 d5.1 c5.2 a4.4 | a4.3 c5.3 d#5.2 d5.4 -.4 | -.2 a#4.2 d5.2 f5.3 e5.1 d5.2 a#4.4 | a4.3 a#4.3 d5.2 c5.4 -.4 | -.2 c5.2 e5.2 g5.3 e5.1 d5.2 c5.4 | a4.3 c5.3 f#5.2 d#5.2 d5.2 -.4 | d5.3 a#4.3 g4.2 a#4.4 a4.2 g4.2 | -.2 e4.2 g4.2 a4.2 -.8");
  const second = tune("c5.2 c5.1 -.1 c5.2 a4.2 -.2 g4.2 a4.4 | -.4 c5.2 d#5.2 d5.2 c5.2 a4.4 | a#4.2 a#4.1 -.1 a#4.2 g4.2 -.2 f4.2 g4.4 | -.4 a#4.2 d5.2 c5.2 a#4.2 a4.4 | c5.2 c5.1 -.1 c5.2 e5.2 -.2 d5.2 c5.4 | -.4 d#5.2 f#5.2 d#5.2 c5.2 a4.4 | f5.3 d5.3 a#4.2 a4.3 g4.3 a#4.2 | a4.4 g4.4 -.8");
  const song = tune("d5.6 c5.2 a4.8 | c#5.6 a#4.2 g4.8 | -.4 e5.3 d5.1 c5.4 g4.4 | a4.4 c5.4 d#5.4 d5.4 | -.4 d5.3 c5.1 a#4.4 a4.4 | e5.6 d5.2 a4.8 | c5.12 -.4 | -.8 a4.4 d#5.4");
  const solo = tune("-.2 g4.2 a#4.2 d5.2 f5.3 d5.1 a#4.4 | a4.3 c5.1 f5.4 -.8 | -.2 d5.2 d#5.2 d5.2 a#4.3 g4.1 d#4.4 | a4.4 g4.2 d#4.2 -.8 | -.2 c5.2 d5.2 f5.2 a5.3 f5.1 d5.4 | c5.3 g4.1 e4.4 -.8 | -.2 a#4.2 a4.2 g4.2 d5.4 a#4.4 | a4.4 e4.4 -.8");
  const soft = tune("-.16 | -.8 f4.4 a4.4 | -.16 | -.8 d#4.4 g4.4 | -.16 | -.8 g4.4 e4.4 | -.16 | -.4 d5.4 c5.4 a4.4");
  for (const here of s.list) {
    const { part, i, left, bar, at, c, next } = here, still = part === "rest" || part === "intro" && i < 2, walks = part === "b" || part === "play" && here.turn;
    // The bass: two in a bar while others talk, four when it walks
    if (walks) { const to = next.low + (next.low > c.low + 6 ? -12 : next.low < c.low - 6 ? 12 : 0); [c.low, c.notes[1], i % 2 ? c.low + 7 : c.notes.at(-1) % 12 + (c.low - c.low % 12) + (c.notes.at(-1) % 12 < c.low % 12 ? 12 : 0), to + (to > c.low ? -1 : 1)].forEach((n, k) => s.note("contra", n > 50 ? n - 12 : n, at + k * 4, 3.7, k ? .58 : .64, { room: .1 })); if (i % 4 === 1) s.note("contra", c.low + 7 > 50 ? c.low - 5 : c.low + 7, at + 6.4, 1.2, .32, { room: .1 }); }
    else s.bass("contra", here, still ? "0R10 12f3" : i % 2 ? "0R5 6R2o 8f5 14A2" : "0R7 8f4 12R2o 14A2", .62, { room: .1 });
    s.comp("rhodes", piano(bar), at, still ? "0.12" : walks ? i % 2 ? "3.4 10.3" : "0.3 6.5" : i % 2 ? "2.2 6.3 12.2" : "0.3 6.2 10.3", still ? .07 : .056, { roll: still ? .25 : .07, side: -.25, wide: .5, room: .25 });
    if (part === "a2" || part === "a3") s.comp("jazz", strings(bar), at, i % 2 ? "4.1 12.1" : "4.1 10.1 12.1", .1, { roll: .08, side: .42, wide: .1, room: .15 });
    if (still) { s.row("swish", here, "x.......x.......", .07, { side: -.15 }); s.row("ride", here, "x.......x.....o.", .06, { side: .3 }); continue; }
    // Brushes that circle, and a foot that keeps time
    s.row("swish", here, "x...x...x...x...", .07, { side: -.15 }); s.row("brush", here, left === 1 ? "....x..o..o.x.oo" : i % 4 === 3 ? "....x..o....x..o" : "....x.......x...", .2, { side: .1, room: .18 }); s.row("softkick", here, i % 2 ? "x......o..x....." : "x.........o.....", .3);
    s.row("ride", here, walks ? "x...x..ox...x..o" : "..x...x...x...x.", walks ? .085 : .05, { side: .35 }); s.row("rim", here, i % 4 === 1 ? "..........o....." : i % 4 === 3 ? "......o........o" : "................", .08, { side: -.35, room: .2 }); if (part === "play" || part === "a3") s.row("shaker", here, "..o...o...o...o.", .05, { side: .5 });
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("rhodes", first, at("a"), .17, { side: .1, room: .3 }); s.sing("jazz", second, at("a") + 8, .46, { side: .2, room: .25 });
  s.sing("jazz", first, at("a2"), .46, { side: .2, room: .25 }); s.sing("vibes", below(first, a), at("a2"), .05, { side: -.35, room: .4 }); s.sing("felt", second, at("a2") + 8, .2, { side: .05, room: .3 });
  for (const k of [0, 8]) s.sing(k ? "vibes" : "felt", song, at("b") + k, k ? .13 : .21, { room: .35 }); s.sing("jazz", below(song, b), at("b") + 8, .15, { side: .35, room: .3 });
  s.sing("felt", solo, at("play"), .2, { side: -.1, room: .3 }); s.sing("jazz", solo, at("play") + 8, .45, { side: .2, room: .25 }); for (const k of [0, 8]) s.sing("vibes", soft, at("play") + k, .09, { side: k ? -.35 : .35, room: .45 });
  s.sing("felt", first, at("a3"), .2, { room: .3 }); s.sing("rhodes", second, at("a3") + 8, .16, { side: .1, room: .3 }); s.sing("vibes", below(second, a), at("a3") + 8, .05, { side: .35, room: .4 });
  const [left, right] = s.mix({ warm: .4, shape: { rhodes: { low: 130, high: 3800 }, jazz: { low: 140, high: 3400 }, contra: { high: 1600 }, vibes: { high: 4000 }, felt: { low: 110, high: 4600 } } });
  return { s, left, right, kit: { balance: [4, -8, 1], groove: [["shaker", "..x..o..x..o..x.", .5], ["rim", "...x......x..x..", .45], ["bongo", "x.....o...x..o..", .45], ["conga", "......x.o.....x.", .5]], shine: ["vibes", "0..2....1..3....", 62], pulse: ["contra", "x.....x.x.....x."] } };
}
