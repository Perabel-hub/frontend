import { below, chords, compose, tune } from "../compose.mjs";

/** A hall in the mountains: a plucked zither that leaves room between its notes, low bamboo, wood, and a beat to practise by. */
export default function dojo() {
  const A = "Dm9 Dm9 A#maj7 Am7 Dm9 Dm9 A#maj7 C", B = "Gm9 Am7 A#maj7 C Gm9 Am7 Dm9 Dm9", D = "A#maj7 C Dm9 F A#maj7 C Am7 Dm9";
  const s = compose({ bpm: 102, swing: .14, seed: 3303, room: [2.6, 3200], echo: 6, human: .012 }, [["intro", 8, A], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "Gm9 Gm9 Dm9 Dm9 A#maj7 C Dm9 Dm9"], ["play", 8, D], ["a3", 16, A]]);
  const pad = s.voices(55, 3), mid = s.voices(62, 3);
  const first = tune("d5.3 a4.3 c5.2 d5.2 f5.2 d5.4 | -.2 c5.2 a4.2 g4.2 a4.4 -.4 | d5.3 a4.3 a#4.2 d5.2 f5.2 d5.4 | -.2 c5.2 e5.2 d5.2 c5.4 a4.4 | d5.3 a4.3 c5.2 d5.2 f5.2 d5.4 | -.2 c5.2 a4.2 g4.2 f4.4 -.4 | f4.3 a4.3 a#4.2 d5.2 c5.2 a4.4 | g4.3 c5.3 e5.2 d5.4 c5.4");
  const second = tune("a4.1 a4.1 d5.2 -.2 a4.1 a4.1 f5.2 d5.2 a4.4 | g4.1 g4.1 a4.2 c5.4 a4.4 -.4 | a#4.1 a#4.1 d5.2 -.2 a#4.1 a#4.1 f5.2 d5.2 a#4.4 | c5.1 c5.1 e5.2 d5.2 c5.2 a4.8 | a4.1 a4.1 d5.2 -.2 a4.1 a4.1 f5.2 d5.2 a4.4 | e5.2 d5.2 a4.4 -.8 | d5.3 c5.3 a4.2 f4.4 a4.4 | g4.4 a4.4 -.8");
  const bow = tune("d5.8 a#4.4 a4.4 | c5.8 a4.8 | d5.6 c5.2 a#4.4 a4.4 | g4.12 -.4 | a#4.8 d5.4 f5.4 | e5.8 c5.8 | d5.12 -.4 | -.16");
  const answer = tune("-.8 d5.2 f5.2 d5.4 | -.8 c5.2 e5.2 c5.4 | -.8 a#4.2 d5.2 f5.4 | e5.2 d5.2 c5.4 -.8 | -.8 g4.2 a#4.2 d5.4 | -.8 a4.2 c5.2 e5.4 | -.4 a4.2 d5.2 f5.4 d5.4 | a4.8 -.8");
  const kata = tune("a#4.2 d5.2 -.4 f5.2 d5.2 -.4 | c5.2 e5.2 -.4 g5.2 e5.2 -.4 | a4.2 d5.2 -.4 f5.2 e5.2 d5.4 | c5.4 a4.4 -.8 | a#4.2 d5.2 -.4 f5.2 d5.2 -.4 | e5.4 d5.2 c5.2 g4.8 | a4.2 c5.2 e5.4 d5.2 c5.2 a4.4 | d5.8 -.8");
  // What the left hand of the zither plays: open strings that ring into each other
  const low = { Dm9: "d3 a3 e4 f4", "A#maj7": "a#2 f3 a3 d4", Am7: "a2 e3 g3 c4", C: "c3 g3 c4 e4", Gm9: "g2 d3 a3 a#3", F: "f2 c3 g3 a3" }, strum = name => tune(low[name].split(" ").map(n => `${n}.4`).join(" ")).map(([n]) => n);
  for (const here of s.list) {
    const { part, i, left, bar, at, c } = here, still = part === "intro" && i < 4 || part === "rest", full = !["intro", "rest"].includes(part), strings = strum(c.name);
    s.arp("gayageum", strings, at, still ? "0.1.2.3........." : i % 2 ? "0..1..2...3..2.." : "0.1..2..3..2....", 1, 6, still ? .19 : .155, { side: 0, sway: .22, room: .3 });
    s.bass("sub", here, still ? "0R12" : i % 4 === 3 ? "0R5 7R1o 10F3 14A2" : "0R6 7R1o 10R4", .18);
    s.comp("strings", pad(bar), at, "0.16", part === "b" ? .04 : .022, { roll: 0, wide: 1.2, room: .5 });
    if (still) { if (i % 2 === 0) s.hit("tambour", at, .2, { room: .5 }); s.row("deepwood", here, i % 4 === 3 ? "........x...x.x." : "........x.......", .11, { side: .35, room: .6 }); continue; }
    s.row("softkick", here, left === 1 ? "x......x..x....." : i % 2 ? "x......x..x....." : "x.........x..o..", .36); s.row("tambour", here, i % 4 === 3 ? "x.........o.o..." : "x...............", .17, { room: .3 });
    s.row("snap", here, "....x.......x...", .13, { room: .35 }); s.row("rim", here, "....x.......x...", .06, { side: .15, room: .3 });
    s.row("deepwood", here, i % 2 ? "..o..o.,..o..o.x" : "...o..,o...o..o.", .1, { side: -.45, room: .35 }); s.row("tick", here, i % 4 === 1 ? "......x.......x." : "..............o.", .05, { side: .5, room: .4 });
    s.row("softhat", here, full && part !== "a" ? ",.x.,.xo,.x.,.x." : "..x...x...x...x.", .06, { side: .28 }); if (part === "b" || part === "play") s.row("tabla", here, i % 2 ? "...o..x....o..xo" : "......x...o..o..", .13, { side: .4, room: .25 });
    if (left === 1 || i === 7) s.row("tambour", here, "........o..o.oxx", .15, { side: -.2, room: .35 });
    if (part === "a2" || part === "a3") s.comp("jazz", mid(bar), at, i % 2 ? "4.3 10.5" : "7.5", .075, { roll: .18, side: .4, room: .3 });
    if (part === "play") s.arp("marimba", mid(bar), at, "..0..1....2..1..", 1, 2, .05, { room: .4, sway: .6 });
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("gayageum", first, at("a"), .31, { room: .4, echo: .12 }); s.sing("gayageum", second, at("a") + 8, .31, { room: .4, echo: .12 });
  s.sing("bamboo", first, at("a2"), .135, { up: 0, room: .55, echo: .1 }); s.sing("gayageum", second, at("a2") + 8, .3, { room: .4, echo: .12 }); s.sing("gayageum", below(second, a), at("a2") + 8, .1, { side: -.3, room: .4 });
  for (const k of [0, 8]) { s.sing("bamboo", bow, at("b") + k, .12, { room: .6, echo: .1 }); s.sing("gayageum", answer, at("b") + k, k ? .17 : .13, { side: .25, room: .45, echo: .2 }); } s.sing("strings", below(bow, b), at("b") + 8, .035, { side: -.3, room: .5 });
  s.sing("bamboo", tune("-.16 | -.8 a#4.4 a4.4 | d4.16 | -.16 | -.8 d4.4 f4.4 | g4.8 e4.8 | d4.16 | -.16"), at("rest"), .11, { room: .7, echo: .15 });
  s.sing("gayageum", kata, at("play"), .29, { room: .4, echo: .15 }); s.sing("marimba", below(kata, chords(D)), at("play"), .08, { side: -.35, room: .4 });
  s.sing("gayageum", second, at("a3"), .3, { room: .4, echo: .12 }); s.sing("gayageum", first, at("a3") + 8, .29, { room: .4, echo: .12 }); s.sing("bamboo", below(first, a), at("a3") + 8, .065, { side: .3, room: .55 });
  const [left, right] = s.mix({ warm: .35, shape: { strings: { low: 200, high: 2600 }, gayageum: { low: 90, high: 5600 }, bamboo: { low: 220, high: 3800 }, jazz: { low: 180 } } });
  return { s, left, right, kit: { balance: [0, -2, -5], groove: [["tabla", "..x..ox...x..oxo", .7], ["deepwood", "x..o..x.o..x..o.", .55], ["shaker", "..o...x...o...x.", .5], ["tambour", "x.....x...x.....", .45]], shine: ["gayageum", "0..1..2.....3.2.", 62], pulse: ["sub", "x..,..x.x..,..x."] } };
}
