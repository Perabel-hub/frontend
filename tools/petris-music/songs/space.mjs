import { below, chords, compose, tune } from "../compose.mjs";

/** Gliding along under the stars: a wide cloud of chords, a line that never stops turning far behind, and a steady warm bass. */
export default function space() {
  const A = "Em9 Cmaj9 Gadd9 D Em9 Cmaj9 Am9 Bm7", B = "Cmaj9 D Bm7 Em9 Cmaj9 D Gadd9 Gadd9", D = "Am9 Am9 Em9 Em9 Cmaj9 Cmaj9 Bm7 D";
  const s = compose({ bpm: 110, seed: 4404, room: [3.8, 3800], echo: 3, human: .005 }, [["intro", 8, A], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "Am9 Cmaj9 Em9 Gadd9 Am9 Cmaj9 Bm7 D"], ["play", 16, D], ["b2", 16, B]]);
  const pad = s.voices(57, 4), mid = s.voices(64, 4);
  const first = tune("b4.6 g4.2 f#4.8 | e4.4 g4.4 b4.8 | -.4 a4.4 b4.4 d5.4 | a4.12 -.4 | b4.6 d5.2 e5.8 | d5.4 b4.4 g4.8 | -.4 g4.2 a4.2 b4.4 c5.4 | b4.10 -.6");
  const second = tune("-.4 e5.6 d5.2 b4.4 | g4.8 -.8 | -.4 d5.6 b4.2 a4.4 | f#4.8 -.8 | -.4 g5.6 f#5.2 d5.4 | e5.6 d5.2 b4.8 | c5.4 b4.2 a4.2 g4.4 e4.4 | f#4.8 -.8");
  const rise = tune("e5.8 d5.4 b4.4 | a4.6 d5.2 f#5.8 | d5.8 b4.4 f#4.4 | g4.6 b4.2 e5.8 | g5.8 e5.4 d5.4 | f#5.6 e5.2 d5.4 a4.4 | b4.16 | -.16");
  const far = tune("-.8 e5.4 g5.4 | f#5.8 d5.8 | -.8 d5.4 f#5.4 | e5.10 -.6 | -.8 e5.4 g5.4 | a5.6 f#5.2 d5.8 | g5.6 d5.2 b4.8 | a4.8 b4.8");
  const signal = tune("-.4 c5.3 e5.3 b4.6 | -.16 | -.4 b4.3 d5.3 g4.6 | -.16 | -.4 g4.3 b4.3 e5.6 | -.8 d5.4 b4.4 | a4.3 b4.3 d5.2 f#5.8 | -.16");
  const wheel = ["0.2.4.1.3.5.2.4.", "0.2.4.3.5.4.2.1."];
  for (const here of s.list) {
    const { part, i, left, bar, at, turn } = here, still = part === "rest" || part === "intro" && i < 4, chorus = part === "b" || part === "b2", full = !["intro", "rest"].includes(part);
    s.comp("cloud", pad(bar), at, "0.16", chorus ? .06 : .052, { roll: 0, wide: 1.5, room: .5 });
    if (chorus) s.comp("strings", mid(bar).slice(0, 3), at, "0.16", .016, { roll: 0, wide: 1.3, room: .6 });
    s.arp("dot", mid(bar), at, still ? "0...2...1...3..." : full && turn ? [...wheel[i % 2]].map((c, k) => c === "." ? String((k * 3 + 1) % 5) : c).join("") : wheel[i % 2], 1, 1.2, still ? .075 : .05, { echo: .45, room: .4, sway: .75 });
    if (still) { s.bass("sub", here, "0R14", .19); if (part === "rest" && i % 2 === 0) s.hit("softkick", at, .2, { room: .5 }); s.row("shaker", here, "....,.......,...", .05, { side: .3, room: .4 }); if (left < 3) s.row("softhat", here, "..o...o...o.o.oo", .05, { side: .3 }); continue; }
    s.bass(chorus ? "funk" : "round", here, chorus ? i % 4 === 3 ? "0R2 2R1o 4R2 6R1o 8R2 10F2 12O2 14A2" : "0R2 2R1o 4R2 6R1o 8R2 10R1o 12R2 14O1" : i % 4 === 3 ? "0R3 3R3 6R2 10F3 14A2" : "0R3 3R3 6R2 11R3", chorus ? .16 : .19);
    [0, 4, 8, 12].forEach(k => { if (part === "intro" && k % 8) return; s.hit("softkick", at + k, k ? .3 : .34); s.pump.push(at + k); });
    if (full) { s.row("snap", here, "....x.......x...", .1, { room: .5 }); s.row("softsnare", here, left === 1 ? "....o.......o.ox" : "....o.......o...", .07, { room: .5 }); }
    s.row("softhat", here, i % 2 ? "..x...x...x..,x." : "..x...x...x...x,", .075, { side: .3, room: .15 }); s.row("rim", here, i % 2 ? "...o.......o..o." : "...o..o.........", .045, { side: -.5, room: .4, echo: .5 });
    if (chorus || part === "play") s.row("shaker", here, "o,o,o,o,o,o,o,o,", .05, { side: -.3 }); if (part === "play") s.row("conga", here, i % 2 ? "......o..o....o." : "..o......o..o...", .07, { side: .45, room: .5, echo: .2 });
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("fm", first, at("a"), .15, { room: .5, echo: .3 }); s.sing("fm", second, at("a") + 8, .15, { room: .5, echo: .3 });
  s.sing("warmlead", first, at("a2"), .12, { room: .5, echo: .3 }); s.sing("fm", below(first, a), at("a2"), .055, { side: .4, room: .5 }); s.sing("warmlead", second, at("a2") + 8, .12, { room: .5, echo: .3 }); s.sing("tongue", second, at("a2") + 8, .05, { side: -.3, room: .5 });
  s.sing("warmlead", rise, at("b"), .125, { room: .5, echo: .3 }); s.sing("warmlead", rise, at("b") + 8, .115, { room: .5, echo: .3 }); s.sing("fm", below(far, b), at("b") + 8, .09, { side: .35, room: .55, echo: .3 });
  s.sing("tongue", signal, at("rest"), .12, { room: .7, echo: .4 });
  for (const k of [0, 8]) s.sing(k ? "fm" : "tongue", signal, at("play") + k, .15, { room: .5, echo: .4, side: k ? .2 : -.2 }); s.sing("warmlead", tune("-.16 | e5.8 c5.8 | -.16 | d5.8 b4.8 | -.16 | -.8 e5.4 d5.4 | -.16 | -.8 f#4.4 a4.4"), at("play") + 8, .08, { side: -.3, room: .6, echo: .3 });
  s.sing("fm", far, at("b2"), .13, { room: .55, echo: .3 }); s.sing("warmlead", rise, at("b2") + 8, .12, { room: .5, echo: .3 }); s.sing("fm", below(rise, b), at("b2") + 8, .055, { side: -.35, room: .55 });
  s.sweep("cloud", [[0, 500], [8, 1500], [40, 2000], [56, 3000], [64, 700], [80, 1800], [88, 3000], [96, 500]]); s.sweep("dot", [[0, 800], [24, 1800], [40, 2800], [56, 1200], [80, 2800], [96, 800]]);
  const [left, right] = s.mix({ pump: s.pump, under: ["cloud", "round", "funk", "strings", "dot"], depth: .32, warm: .35, shape: { cloud: { low: 170 }, strings: { low: 320, high: 3600 }, warmlead: { low: 200, high: 3800 }, fm: { low: 200, high: 4600 }, funk: { high: 1500 } } });
  return { s, left, right, kit: { balance: [3, -9, -9], groove: [["shaker", "..x...x...x...xo", .5], ["bongo", "...x..o....x..o.", .5], ["softhat", "x.oox.oox.oox.oo", .45], ["conga", "x.....o..o....o.", .5]], shine: ["fm", "0.2.1.3.2.4.3.1.", 64], pulse: ["funk", "x.x.x.x.x.x.x.x."] } };
}
