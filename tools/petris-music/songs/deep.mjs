import { below, chords, compose, tune } from "../compose.mjs";

/** Weightless between corals: drops that fall into chords, a round bass that breathes, and a beat that is felt more than heard. */
export default function deep() {
  const A = "Dmaj9 Amaj7 Bm9 F#m7 Dmaj9 Amaj7 Bm9 E9sus", B = "F#m9 Dmaj9 Amaj7 E6 F#m9 Dmaj9 Bm9 E9sus", D = "Gmaj9 Gmaj9 Dmaj9 Dmaj9 Em9 Em9 A9sus A9sus";
  const s = compose({ bpm: 97, swing: .1, seed: 7707, room: [3.4, 3000], echo: 3, human: .01 }, [["intro", 8, A], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "Bm9 Bm9 Dmaj9 Dmaj9 F#m9 F#m9 E9sus E9sus"], ["play", 16, D], ["a3", 16, A]]);
  const pad = s.voices(56, 4), mid = s.voices(64, 4);
  const first = tune("-.2 f#4.2 a4.4 c#5.4 e5.4 | c#5.6 b4.2 g#4.8 | -.2 f#4.2 b4.4 d5.4 c#5.4 | a4.10 -.6 | -.2 f#4.2 a4.4 c#5.4 f#5.4 | e5.6 c#5.2 b4.8 | d5.4 c#5.4 b4.4 a4.4 | b4.8 -.8");
  const second = tune("e5.6 c#5.2 a4.4 -.4 | b4.4 c#5.4 g#4.8 | -.4 d5.4 c#5.2 b4.2 f#4.4 | a4.6 c#5.2 e5.8 | e5.6 f#5.2 e5.4 c#5.4 | -.4 b4.4 c#5.4 e5.4 | f#5.4 d5.4 b4.8 | a4.4 b4.4 -.8");
  const song = tune("a4.8 c#5.8 | f#5.6 e5.2 c#5.8 | -.4 e5.4 c#5.4 b4.4 | g#4.12 -.4 | a4.8 c#5.4 e5.4 | f#5.6 a5.2 e5.8 | d5.6 c#5.2 b4.4 a4.4 | b4.12 -.4");
  const deepest = tune("-.16 | -.4 f#5.4 d5.4 b4.4 | -.16 | -.4 e5.4 c#5.4 a4.4 | -.16 | -.4 d5.4 b4.4 g4.4 | -.16 | -.4 b4.4 d5.4 e5.4");
  const drops = ["0..2...1..3...2.", "..1..3...0..2..4", "0...3..1...2..4.", ".2..0...3...1..."];
  for (const here of s.list) {
    const { part, i, left, bar, at, turn } = here, still = part === "rest" || part === "intro" && i < 4, full = !["intro", "rest"].includes(part);
    s.comp("cloud", pad(bar), at, "0.16", part === "b" ? .056 : .048, { roll: 0, wide: 1.4, room: .5 }); if (part === "b" && turn) s.comp("choir", pad(bar).slice(1), at, "0.16", .022, { roll: 0, wide: 1.2, room: .8 });
    s.arp("droplet", mid(bar), at, drops[(i + (full ? turn : 2)) % 4], 1, 2, still ? .11 : .085, { echo: .4, room: .5, sway: .7 });
    s.bass("sub", here, still ? "0R10" : i % 4 === 3 ? "0R4 6R2o 10F3 14A1" : "0R4 6R2o 10R3", still ? .18 : .23);
    if (still) { if (i % 2 === 0) s.hit("softkick", at, .18, { room: .6 }); s.row("shaker", here, "....,...o...,...", .045, { side: .35, room: .4 }); continue; }
    s.row("softkick", here, i % 2 ? "x.....o...x....." : "x.........x..o..", .31); if (full) { s.row("snap", here, "....x.......x...", .09, { room: .6 }); s.row("softsnare", here, left === 1 ? "....o.....o.o.oo" : "....o.......o...", .06, { room: .5 }); }
    s.row("softhat", here, full ? i % 2 ? "..x.,.x,..x.,.xo" : "..x.,.x...x.,.x." : "..o...o...o...o.", .055, { side: .3, room: .2 }); s.row("bongo", here, i % 2 ? "...o.....x..o..." : "......o....x....", .085, { side: -.45, room: .5, echo: .2 }); if (part === "play" || part === "a3") s.row("conga", here, i % 2 ? "o.....x.....o.x." : "..o.......x...o.", .09, { side: .45, room: .45 }); if (part === "b") s.row("shaker", here, "o.,.o.,.o.,.o.,.", .05, { side: -.3, room: .2 });
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("tongue", first, at("a"), .19, { room: .5, echo: .25 }); s.sing("tongue", second, at("a") + 8, .18, { room: .5, echo: .25 });
  s.sing("rhodes", first, at("a2"), .15, { room: .45, echo: .25 }); s.sing("tongue", below(first, a), at("a2"), .07, { side: .4, room: .5 }); s.sing("tongue", second, at("a2") + 8, .15, { room: .5, echo: .25 }); s.sing("rhodes", below(second, a), at("a2") + 8, .07, { side: -.35, room: .5 });
  s.sing("bamboo", song, at("b"), .125, { room: .65, echo: .2 }); s.sing("warmlead", song, at("b") + 8, .09, { room: .6, echo: .25 }); s.sing("tongue", below(song, b), at("b") + 8, .1, { side: .35, room: .5 });
  for (const k of [0, 8]) { s.sing(k ? "rhodes" : "tongue", deepest, at("play") + k, .16, { side: -.2, room: .55, echo: .35 }); } s.sing("bamboo", tune("b4.16 | -.16 | c#5.8 a4.8 | -.16 | g4.16 | -.16 | a4.8 e4.8 | -.16"), at("play") + 8, .08, { side: .3, room: .7 });
  s.sing("tongue", second, at("a3"), .18, { room: .5, echo: .25 }); s.sing("rhodes", first, at("a3") + 8, .14, { room: .45, echo: .25 }); s.sing("tongue", first, at("a3") + 8, .06, { side: .3, room: .5 });
  // The water lets more or less light through.
  s.sweep("cloud", [[0, 500], [8, 1300], [20, 800], [28, 1700], [40, 1000], [52, 2400], [64, 700], [76, 1700], [88, 1100], [96, 500]]); s.sweep("droplet", [[0, 1600], [24, 3600], [40, 2000], [56, 4000], [72, 1800], [96, 1600]]);
  const [left, right] = s.mix({ warm: .4, shape: { cloud: { low: 180 }, choir: { low: 300, high: 2600 }, sub: { low: 48 }, tongue: { high: 4200 }, rhodes: { low: 160, high: 3800 }, bamboo: { low: 240, high: 3400 }, warmlead: { low: 220, high: 3000 } } });
  return { s, left, right, kit: { balance: [1, -4, -5], groove: [["bongo", "..x...o..x....o.", .55], ["conga", "x..o....x..o....", .5], ["shaker", "..o...x...o...x.", .4], ["rim", "......x......x..", .35]], shine: ["droplet", "0.2...3.1...4.2.", 64], pulse: ["sub", "x.....x.x.....x."] } };
}
