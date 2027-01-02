import { below, chords, compose, tune } from "../compose.mjs";

/** A beach in the afternoon: a nylon guitar in the rhythm of a bossa, marimba, and a tide that comes and goes. */
export default function sea() {
  const A = "Dmaj9 Bm7 Em9 A13 Dmaj9 Bm7 Em9 A13", B = "Gmaj7 F#m7 Em9 A13 Gmaj7 F#m7 Bm9 A9sus", D = "Gmaj7 Gm6 F#m7 Bm7 Em9 A13 Dmaj9 D9";
  const s = compose({ bpm: 104, swing: .1, seed: 2202, room: [1.6, 4200], echo: 3, human: .012 }, [["intro", 8, A], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "Em9 F#m7 Gmaj7 A9sus Em9 F#m7 Gmaj7 A9sus"], ["play", 16, D], ["a3", 16, A]]);
  const guitar = s.voices(59, 4), high = s.voices(68, 3), pad = s.voices(56, 4);
  const first = tune("f#4.3 a4.3 d5.4 c#5.2 a4.4 | b4.6 a4.2 f#4.4 -.4 | g4.3 b4.3 d5.4 e5.2 d5.4 | c#5.6 b4.2 a4.4 -.4 | -.2 f#4.2 a4.2 e5.4 d5.2 c#5.4 | d5.4 b4.4 -.4 f#4.4 | g4.3 b4.3 a4.2 g4.4 f#4.4 | e4.8 -.8");
  const turn = tune("f#4.3 a4.3 d5.4 c#5.2 a4.4 | b4.4 d5.2 c#5.2 b4.4 -.4 | -.2 b4.2 d5.2 g5.4 f#5.2 e5.4 | c#5.4 e5.4 -.8 | f#5.3 e5.3 d5.2 a4.8 | -.4 b4.2 d5.2 f#5.4 d5.4 | e5.3 d5.3 b4.2 c#5.4 a4.4 | c#5.8 -.8");
  const bright = tune("b4.4 d5.2 f#5.6 d5.4 | c#5.6 a4.2 f#4.8 | -.2 g4.2 b4.2 d5.2 g5.4 f#5.4 | e5.10 -.6 | b4.4 d5.2 f#5.6 a5.4 | g5.3 f#5.3 e5.2 c#5.8 | d5.4 c#5.2 b4.6 f#5.4 | e5.8 -.8");
  const calm = tune("-.4 d5.4 b4.4 d5.4 | c#5.4 b4.2 a4.10 | -.4 b4.4 g4.4 b4.4 | a4.12 -.4 | -.4 d5.4 b4.4 f#5.4 | e5.4 c#5.2 a4.10 | b4.3 c#5.3 d5.2 f#5.8 | e5.6 d5.2 b4.4 a4.4");
  const shells = tune("-.2 b4.2 d5.2 -.2 f#5.2 d5.2 -.4 | -.2 a#4.2 d5.2 -.2 e5.2 d5.2 -.4 | -.2 a4.2 c#5.2 -.2 e5.2 c#5.2 -.4 | b4.3 d5.3 f#5.2 -.8 | -.2 g4.2 b4.2 -.2 d5.2 b4.2 -.4 | -.2 g4.2 c#5.2 -.2 e5.2 c#5.2 -.4 | f#5.3 e5.3 d5.2 a4.4 -.4 | -.16");
  const wind = tune("-.16 | -.8 d5.8 | c#5.12 -.4 | -.16 | -.16 | -.8 e5.4 c#5.4 | d5.12 -.4 | -.8 c5.4 a4.4");
  const bass = ["0R5 6R2 8F5 14F2o", "0R5 6R2 8F4 12S2o 14A2"];
  for (const here of s.list) {
    const { part, i, left, bar, at, turn: half } = here, still = part === "rest" || part === "intro" && i < 4, full = !["intro", "rest"].includes(part);
    // The swell of the tide: two bars in, two bars out
    const tide = .8 + .2 * Math.sin(bar / 4 * Math.PI * 2 - 1);
    s.bass("round", here, still ? "0R12" : i % 4 === 3 ? bass[1] : bass[0], still ? .19 : .21);
    s.comp("nylon", guitar(bar), at, still ? "0.8 10.5" : i % 2 ? "2.2 5.3 10.2 13.3" : "0.3 3.2 6.4 11.2 14.2", (still ? .13 : .125) * tide, { roll: still ? .35 : .09, side: -.32, wide: .25, room: .16 });
    s.comp("cloud", pad(bar), at, "0.16", (full ? .03 : .045) * tide, { roll: 0, wide: 1.4, room: .35 });
    if (full || part === "intro" && i > 3) { s.row("shaker", here, i % 2 ? "o,x,o,x,o,x,o,xo" : "o,x,o,x,o,x,oox,", .11 * tide, { side: .4 }); s.row("rim", here, i % 2 ? "..x...x...x....." : "x.....x.....x...", .085, { side: -.2, room: .25 }); }
    if (full) { s.row("softkick", here, "x......xx......o", .28); s.row("conga", here, left === 1 ? "..o...o.x.oox.xx" : i % 2 ? "..o...xo..o...x." : "......xo......x.", .15, { side: -.42, room: .2 }); if (part !== "a") s.row("bongo", here, i % 4 === 2 ? "....o..o....o.oo" : "....o..o........", .09, { side: .5, room: .2 }); if (part === "b" || part === "a3") s.row("softopen", here, "....o.......o...", .035, { side: .2 }); }
    if (part === "a2" || part === "a3") s.arp("mellow", high(bar), at, i % 2 ? "..0..2..1...2.1." : "0..1..2...1..2..", 1, 2, .05, { room: .28, sway: .5 });
    if (part === "b") s.comp("rhodes", guitar(bar), at, half ? "3.5 10.5" : "6.8", .045, { side: .3, room: .3 });
    if (part === "rest") s.arp("marimba", high(bar), at, "0...1...2...1...", 1, 2, .07, { room: .45, echo: .3 });
    if (part === "play") s.comp("rhodes", guitar(bar), at, "0.6 8.6", .036, { side: .3, room: .25 });
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("marimba", first, at("a"), .2, { room: .28 }); s.sing("marimba", turn, at("a") + 8, .2, { room: .28 }); s.sing("nylon", below(turn, a), at("a") + 8, .09, { side: .35, room: .25 });
  // The steel drum only speaks for a while, and never high up
  s.sing("nylon", turn, at("a2"), .28, { side: .1, room: .25, echo: .1 }); s.sing("steel", first, at("a2") + 8, .1, { room: .35 }); s.sing("nylon", below(first, a), at("a2") + 8, .1, { side: .3, room: .25 });
  s.sing("steel", bright, at("b"), .1, { room: .35, echo: .1 }); s.sing("marimba", below(bright, b), at("b"), .11, { side: -.3, room: .3 }); s.sing("bamboo", calm, at("b") + 8, .1, { room: .4, echo: .1 }); s.sing("marimba", below(calm, b), at("b") + 8, .09, { side: .35, room: .3 });
  for (const k of [0, 8]) { s.sing("marimba", shells, at("play") + k, .17, { side: -.15, room: .3, echo: .15 }); s.sing("bamboo", wind, at("play") + k, .075, { side: .3, room: .45, echo: .2 }); }
  s.sing("nylon", first, at("a3"), .28, { room: .25 }); s.sing("marimba", first, at("a3"), .09, { side: .3, room: .3 }); s.sing("marimba", turn, at("a3") + 8, .18, { room: .28 }); s.sing("steel", below(turn, a), at("a3") + 8, .045, { side: -.35, room: .35 });
  s.sweep("cloud", [[0, 700], [8, 1800], [40, 1500], [56, 2600], [64, 900], [80, 2200], [96, 700]]);
  const [left, right] = s.mix({ warm: .25, shape: { cloud: { low: 180 }, nylon: { low: 120, high: 5200 }, steel: { low: 250, high: 3600 }, marimba: { high: 5000 }, rhodes: { low: 160, high: 4200 }, bamboo: { low: 250, high: 4200 } } });
  return { s, left, right, kit: { balance: [0, -4, -3], groove: [["bongo", "..x.o..x..x.o.xo", .6], ["tambour", "....x.......x...", .5], ["shaker", "oxoxoxoxoxoxoxox", .4], ["conga", "x..o..o.x..o.oo.", .6]], shine: ["marimba", "0..2..1...2.3...", 66], pulse: ["round", "x...,...x...,.,."] } };
}
