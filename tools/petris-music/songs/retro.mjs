import { below, chords, compose, tune } from "../compose.mjs";

/** An old console on a warm amplifier: a tune to whistle, a triangle for a bass, and drums of today under the chip. */
export default function retro() {
  const A = "F C Dm A# F C Gm7 C7", B = "A#maj7 C Am7 Dm7 Gm7 C F F7", D = "Dm7 Dm7 G7 G7 Gm7 Gm7 C7 C7";
  const s = compose({ bpm: 116, swing: .12, seed: 5505, room: [1, 4200], echo: 3, human: .003 }, [["intro", 8, A], ["a", 16, A], ["a2", 16, A], ["b", 16, B], ["rest", 8, "A#maj7 Am7 Gm7 C7 A#maj7 Am7 Gm7 C7"], ["play", 16, D], ["a3", 16, A], ["home", 8, B]]);
  const mid = s.voices(60, 3), high = s.voices(67, 3), pad = s.voices(57, 3);
  const hook = tune("a4.3 a4.1 c5.2 f5.4 e5.2 c5.4 | g4.3 g4.1 c5.2 e5.4 d5.2 c5.4 | f4.3 f4.1 a4.2 d5.4 c5.2 a4.4 | a#4.4 a4.2 g4.2 f4.4 -.4 | a4.3 a4.1 c5.2 f5.4 g5.2 a5.4 | g5.4 e5.2 c5.2 d5.4 e5.4 | d5.3 a#4.1 g4.2 a#4.4 a4.2 g4.4 | g4.4 a4.2 a#4.2 c5.4 -.4");
  const skip = tune("a4.3 a4.1 c5.2 f5.4 e5.2 c5.4 | g4.3 g4.1 c5.2 e5.4 d5.2 c5.4 | -.2 f5.2 e5.2 d5.2 a4.4 d5.4 | c5.4 a#4.2 a4.2 f4.4 -.4 | -.2 c5.2 f5.2 a5.2 g5.4 f5.4 | e5.3 f5.1 e5.2 c5.2 g4.8 | a#4.2 d5.2 g5.4 f5.2 d5.2 a#4.4 | c5.4 e5.4 c5.4 -.4");
  const sky = tune("d5.6 f5.2 a5.4 f5.4 | e5.6 c5.2 g4.8 | c5.6 e5.2 g5.4 e5.4 | f5.6 d5.2 a4.8 | a#4.4 d5.2 f5.6 d5.4 | c5.4 d5.2 e5.6 g5.4 | f5.8 c5.4 a4.4 | c5.4 d#5.4 -.8");
  const quest = tune("-.2 d4.2 f4.2 a4.2 -.2 a4.2 g4.2 f4.2 | d4.4 f4.4 -.8 | -.2 b3.2 d4.2 g4.2 -.2 b4.2 a4.2 g4.2 | f4.4 d4.4 -.8 | -.2 g4.2 a#4.2 d5.2 -.2 d5.2 c5.2 a#4.2 | g4.4 a#4.4 -.8 | -.2 e4.2 g4.2 a#4.2 c5.4 a#4.2 g4.2 | e4.4 g4.4 c5.4 -.4");
  const echoes = tune("-.16 | -.8 a4.2 d5.2 f5.4 | -.16 | -.8 b4.2 d5.2 g5.4 | -.16 | -.8 a#4.2 d5.2 f5.4 | -.16 | -.12 c5.2 e5.2");
  const lines = ["0R3 4O1 6R2 8R3 11F1 12O2 14F2", "0R3 4O1 6R2 8F3 11F1 12R2 14A2"];
  for (const here of s.list) {
    const { part, i, left, bar, at, turn } = here, still = part === "rest" || part === "intro" && i < 4, full = !["intro", "rest"].includes(part), chorus = part === "b";
    s.bass("tri", here, still ? "0R4 8F4" : lines[i % 4 === 3 ? 1 : 0], still ? .16 : .2); if (full) s.bass("sub", here, "0R5 8R5", .1);
    s.comp("cloud", pad(bar), at, "0.16", chorus ? .045 : .028, { roll: 0, wide: 1.2, room: .3 });
    // The chords of an old machine, one note after the other, but softly
    if (still) s.arp("fm", high(bar), at, "0.1.2.1.3.2.1.2.", 1, 1.6, .055, { echo: .3, room: .25 });
    else if (part === "play") s.arp("warmchip", mid(bar), at, "0120120120120120".replace(/./g, (c, k) => (k % 4 === 3 ? "." : c)), 1, .8, .034, { sway: .5 });
    else s.comp("fm", mid(bar), at, chorus ? "2.1 6.1 10.1 13.2" : "2.1 6.1 10.1 14.1", .05, { roll: 0, side: -.25, room: .12 });
    if (still) { s.row("chiphat", here, "..x...x...x...x.", .035, { side: .2 }); if (left < 3 && part === "rest") s.row("softsnare", here, left === 1 ? "x...x...x.x.xxxx" : "x.......x.......", .09, { room: .2 }); continue; }
    s.row("softkick", here, chorus ? "x...x...x...x..." : i % 2 ? "x......xx......." : "x.....x.x.....o.", .38); if (full) { s.row("softsnare", here, left === 1 ? "....x.....x.x.xx" : i % 4 === 3 ? "....x..o....x.o." : "....x.......x...", .2, { room: .18 }); s.row("chipsnare", here, "....x.......x...", .035); }
    s.row("softhat", here, full ? "x.o.x.o.x.o.x.oo" : "x...x...x...x...", .07, { side: .2 }); if (full && turn) s.row("chiphat", here, "..x...x...x...x.", .035, { side: -.35 }); if (chorus) s.row("softopen", here, "..x...x...x...x.", .03, { side: .3 }); if (part === "play") s.row("bongo", here, i % 2 ? "...x..x....x..o." : "..x..x....o..x..", .11, { side: -.35, room: .15 });
  }
  const at = part => s.from[part][0], a = chords(A), b = chords(B);
  s.sing("warmchip", hook, at("a"), .17, { room: .12, echo: .1 }); s.sing("warmchip", skip, at("a") + 8, .17, { room: .12, echo: .1 }); s.sing("fm", below(skip, a), at("a") + 8, .07, { side: .35, room: .15 });
  s.sing("fm", hook, at("a2"), .17, { room: .18, echo: .15 }); s.sing("warmchip", hook, at("a2"), .05, { up: -12, side: -.3, room: .1 }); s.sing("warmchip", skip, at("a2") + 8, .16, { room: .12, echo: .1 }); s.sing("warmchip", below(skip, a), at("a2") + 8, .07, { side: -.35, room: .12 });
  s.sing("warmlead", sky, at("b"), .14, { room: .25, echo: .2 }); s.sing("warmchip", sky, at("b") + 8, .15, { room: .18, echo: .15 }); for (const k of [0, 8]) s.sing("fm", below(sky, b), at("b") + k, .075, { side: k ? .35 : -.35, room: .2 });
  for (const k of [0, 8]) { s.sing("warmchip", quest, at("play") + k, .17, { side: -.15, room: .12 }); s.sing("fm", echoes, at("play") + k, .12, { side: .35, room: .25, echo: .3 }); } s.sing("fm", below(quest, chords(D)), at("play") + 8, .06, { side: .3, room: .15 });
  s.sing("warmchip", skip, at("a3"), .16, { room: .12, echo: .1 }); s.sing("fm", hook, at("a3") + 8, .11, { side: .15, room: .18 }); s.sing("warmchip", hook, at("a3") + 8, .13, { room: .12, echo: .1 }); s.sing("warmchip", below(hook, a), at("a3") + 8, .06, { side: -.4, room: .12 });
  s.sing("fm", sky, at("home"), .14, { room: .25, echo: .2 });
  const [left, right] = s.mix({ warm: .4, shape: { cloud: { low: 180 }, warmchip: { low: 160, high: 4200 }, tri: { high: 2200 }, fm: { low: 160, high: 4800 }, warmlead: { low: 200, high: 3800 } } });
  return { s, left, right, kit: { balance: [0, -8, -13], groove: [["bongo", "x..x..x.x..x.oxo", .55], ["chiphat", "oxoxoxoxoxoxoxox", .3], ["tambour", "....x.......x...", .5], ["conga", "..x...xo..x...xx", .5]], shine: ["warmchip", "0.1.2.3.2.1.3.4.", 65], pulse: ["tri", "x.x.x.x.x.x.x.x."] } };
}
