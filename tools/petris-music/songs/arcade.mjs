import { below, chords, compose, tune } from "../compose.mjs";

/** The song of PETRIS itself. Neon after midnight: an electric piano, a bass that talks, and a guitar that is only brushed. */
export default function arcade() {
  const A = "Fmaj9 G13 Em7 Am9 Fmaj9 G13 Em7 Am9", B = "Dm9 G13 Cmaj9 Am9 Dm9 G13 Em7 A7b9", D = "Fmaj9 Em7 Dm9 Em7 Fmaj9 G13 Am9 C9";
  const s = compose({ bpm: 115, swing: .08, seed: 1101, room: [1.5, 3800], echo: 3, human: .006 }, [["intro", 8, A], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "Dm9 Em7 Fmaj9 G9sus Dm9 Em7 Fmaj9 G9sus"], ["play", 16, D], ["a3", 16, A], ["home", 8, A]]);
  const piano = s.voices(60, 4), high = s.voices(66, 3), pad = s.voices(57, 4);
  const hook = tune("-.2 a4.2 c5.2 e5.4 d5.2 c5.4 | -.2 b4.2 d5.4 c5.2 b4.2 g4.4 | -.2 g4.2 b4.2 d5.4 b4.2 g4.4 | a4.6 -.10 | -.2 a4.2 c5.2 e5.4 g5.4 e5.2 | d5.4 b4.2 d5.4 e5.6 | d5.2 b4.2 g4.4 b4.4 d5.4 | c5.6 -.10");
  const again = tune("-.2 a4.2 c5.2 e5.4 d5.2 c5.4 | -.2 b4.2 d5.4 f5.2 e5.2 d5.4 | -.2 b4.2 d5.2 g5.4 d5.2 b4.4 | c5.4 a4.4 -.8 | -.2 c5.2 e5.2 g5.4 e5.2 c5.4 | d5.2 e5.2 d5.2 b4.2 g4.8 | -.2 g4.2 b4.4 d5.2 e5.2 d5.4 | a4.8 -.8");
  const open = tune("a5.6 f5.2 e5.4 d5.4 | e5.6 d5.2 b4.8 | g5.6 e5.2 d5.4 c5.4 | e5.8 -.8 | a5.4 a5.2 g5.2 f5.4 e5.4 | g5.4 f5.2 e5.2 d5.8 | e5.4 g5.2 e5.2 d5.4 b4.4 | c#5.6 -.10");
  const wide = tune("-.4 f5.4 a5.4 e5.4 | f5.4 e5.2 d5.2 b4.8 | -.4 e5.4 g5.4 d5.4 | c5.6 b4.2 a4.4 -.4 | f5.3 e5.3 d5.2 a5.8 | g5.3 f5.3 d5.2 b4.8 | d5.4 e5.2 d5.2 b4.4 g4.4 | a4.6 -.10");
  const riff = tune("-.4 c5.1 -.1 c5.2 a4.2 -.6 | -.4 b4.1 -.1 b4.2 g4.2 -.2 e4.2 g4.2 | -.4 a4.1 -.1 a4.2 f4.2 -.6 | -.6 g4.2 b4.2 d5.2 -.4 | -.4 c5.1 -.1 c5.2 e5.2 -.6 | -.4 d5.1 -.1 d5.2 b4.2 -.2 g4.2 b4.2 | c5.3 b4.3 a4.2 e4.4 -.4 | -.16");
  const reply = tune("-.16 | -.10 d5.2 e5.2 d5.2 | -.16 | -.16 | -.16 | -.10 g5.2 e5.2 d5.2 | -.16 | -.4 g4.2 a#4.2 c5.4 -.4");
  const lines = ["0R2 3R1 4O1o 6R1 7F1 8R2 11R1 12O1o 14A2", "0R2 3R1 6O1 7R1o 8F2 10R1 11O1 14B1 15A1", "0R3 4O1o 6F1 7S1 8R2 10O1 12R1 13R1o 14A2"];
  for (const here of s.list) {
    const { part, i, left, bar, at, turn } = here, drums = part !== "rest", full = part !== "intro" && part !== "rest" && part !== "home", chorus = part === "b";
    // The bass and the drums alone must be enough to nod to.
    if (part === "rest") s.bass("funk", here, i % 2 ? "0R6 10F3 14A2" : "0R8 12O2", .17);
    else if (part !== "intro" || i > 3) s.bass("funk", here, lines[chorus ? i % 4 === 3 ? 2 : 1 : i % 4 === 3 ? 1 : i % 2 * 2], .2);
    else s.bass("sub", here, "0R6 8R6", .17);
    if (drums) {
      const fill = left === 1 || (i % 8 === 7 && turn === 0);
      [0, 4, 8, 12].forEach(k => { if (part === "intro" && i < 2) return; if (fill && k === 12 && left === 1) return; s.hit("softkick", at + k, k % 8 ? .36 : .4); s.pump.push(at + k); });
      if (full || i > 3) s.row("snap", here, "....x.......x...", .17, { room: .22 }); if (full) s.row("softsnare", here, fill ? "....x..,....x.ox" : "....x..,.,..x...", .12, { room: .18 });
      s.row("softhat", here, full ? i % 2 ? ",.xo,.x.,.xo,.xo" : ",.xo,.x.,.x.,oxo" : "..x...x...x...x.", .085, { side: .25 });
      if (chorus || part === "a3") s.row("softopen", here, "..x...x...x...x.", .035, { side: -.25 });
      if (part === "play" || part === "a3") s.row("conga", here, i % 2 ? "..o..x....o..xo." : "...x..o...,x..o.", .1, { side: -.4, room: .2 });
      if (fill && left === 1) s.row("softsnare", here, "............x.xx", .12, { room: .25 });
    } else { s.row("snap", here, "....x.......x...", .14, { room: .35 }); s.row("shaker", here, "..x...x...x...x.", .05, { side: .3 }); if (left === 1) s.row("softsnare", here, "........o.x.x.xx", .1, { room: .3 }); }
    // Chords: an electric piano with room in between, a guitar in the other ear
    if (part === "rest") s.comp("rhodes", piano(bar), at, "0.10", .06, { roll: .3, room: .35, echo: .15 }); else if (part !== "intro") s.comp("rhodes", piano(bar), at, chorus ? "0.5 6.3 11.3" : i % 2 ? "3.3 10.2 14.2" : "0.3 6.2 11.3", .042, { room: .2, side: -.15 });
    if (full && part !== "a") s.comp("cut", high(bar), at, i % 2 ? "2.1 3.1 7.1 10.1 11.1 14.1" : "2.1 3.1 6.1 10.1 13.1 14.1", .12, { roll: .07, wide: .2, side: .5, room: .1 });
    s.comp("cloud", pad(bar), at, "0.16", part === "intro" || part === "rest" ? .05 : chorus ? .046 : .03, { roll: 0, wide: 1.3, room: .3 });
    if (part === "intro" || part === "home" || part === "a2") s.arp("dot", high(bar), at, part === "a2" ? "0.2.1.3.2.1.4.2." : "012.1.3.021.3.2.", 1, 1, .055, { echo: .35, room: .25 });
    if (chorus) s.arp("dot", high(bar), at, "0.1.2.3.4.3.2.1.", 1, 1.4, .034, { echo: .4, room: .3, sway: .7 });
    if (chorus && turn) s.comp("strings", high(bar), at, "0.16", .022, { roll: 0, wide: 1.2, room: .4 });
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("rhodes", hook, at("a"), .15, { room: .25, echo: .12 }); s.sing("rhodes", again, at("a") + 8, .15, { room: .25, echo: .12 });
  s.sing("warmlead", hook, at("a2"), .14, { room: .25, echo: .2 }); s.sing("warmlead", again, at("a2") + 8, .14, { room: .25, echo: .2 }); s.sing("rhodes", below(again, a), at("a2") + 8, .07, { side: .35, room: .25 });
  s.sing("warmlead", open, at("b"), .145, { room: .35, echo: .25 }); s.sing("warmlead", wide, at("b") + 8, .14, { room: .35, echo: .25 }); s.sing("rhodes", below(open, b), at("b"), .055, { side: -.35, room: .3 }); s.sing("warmlead", below(wide, b), at("b") + 8, .045, { side: .4, room: .35 });
  for (const k of [0, 8]) { s.sing("key", riff, at("play") + k, .13, { side: -.2, room: .2, echo: .15 }); s.sing("rhodes", reply, at("play") + k, .12, { side: .35, room: .3, echo: .3 }); } s.sing("key", below(riff, chords(D)), at("play") + 8, .06, { side: .3, room: .2 });
  s.sing("rhodes", hook, at("a3"), .13, { room: .25, echo: .12 }); s.sing("warmlead", hook, at("a3"), .05, { side: .2, room: .3 }); s.sing("warmlead", again, at("a3") + 8, .14, { room: .25, echo: .2 }); s.sing("rhodes", below(hook, a), at("a3"), .05, { side: -.4, room: .25 });
  s.sweep("cloud", [[0, 500], [8, 2400], [56, 3200], [64, 900], [72, 2600], [96, 2400], [104, 500]]); s.sweep("dot", [[0, 700], [8, 2600], [96, 2600], [104, 700]]);
  const [left, right] = s.mix({ pump: s.pump, under: ["cloud", "funk", "strings", "dot", "rhodes"], depth: .34, warm: .3, shape: { cloud: { low: 170 }, rhodes: { low: 130, high: 5200 }, funk: { high: 1900 }, warmlead: { low: 180, high: 4200 }, cut: { low: 380, high: 4200 }, key: { low: 180 }, strings: { low: 300, high: 4000 } } });
  return { s, left, right, kit: { balance: [3, -10, -10], groove: [["tambour", "....x.......x...", .35], ["shaker", "x.oxx.oxx.oxx.ox", .5], ["conga", "..o..x....ox..x.", .7], ["bongo", "x..o..x.o..x..oo", .5]], shine: ["rhodes", "..0.2..1..3..2..", 64], pulse: ["funk", "x.,.x.,.x.,.x.,."], wide: .35 } };
}
