import { lineOf } from "@/features/perabel/games/skullking/skull-voice";
import { BURN, ENTRY_MS, SIREN_HIT, STRIKE_HIT, STRIKE_MS } from "@/features/perabel/games/skullking/effects/timings";
import type { Score } from "@/features/perabel/games/skullking/sound/scores";
import { createScorePlayer, instruments, type Note } from "@/features/perabel/games/table-game/score";
import { createTableSound } from "@/features/perabel/games/table-game/table-sound";
import { loudness } from "@/features/perabel/shared/use-effects-volume";

/** How far the old sounds step back for the announcer. */
const DUCK = 0.42;
const fall = (ms: number, loud = 0.14): Note => [0, (s) => s.air(ms, [500, 1900, 800], loud, 0.8)];
const HIT = ENTRY_MS.slam - 30, FLY = ENTRY_MS.number, CAUGHT = STRIKE_HIT * STRIKE_MS, C = [523, 659, 784, 1047, 1319, 1568];
/** What every show sounds like. The times are those of its pictures. */
export const SCORES = {
  red: [[FLY, (s) => { s.card(0.3); s.crack(0.24); s.flame(520, 0.17, 20); s.boom(0.2, 1.2); }]],
  blue: [[FLY, (s) => { s.card(0.26); s.splash(0.17, 1.25); s.drops(6, 420, 0.06, 90); s.tone(430, 190, 90, 0.16); }]],
  yellow: [[FLY, (s) => { s.card(0.26); s.bell(988, 0.07, 480); s.bell(1480, 0.045, 420, 50); s.coins(4, 260, 0.7, 40); }]],
  black: [[FLY, (s) => { s.card(0.34); s.crack(0.3, 0.8); s.steel(0.055, 420, 0, 0.8); s.boom(0.38, 0.85); }]],
  fourteen: [[FLY + 60, (s) => { s.harp([784, 988, 1175, 1568], 62, 0.06); }], [FLY + 360, (s) => { s.bell(1568, 0.1, 800); s.coins(5, 300, 0.8); }]],
  sword: [fall(HIT), [HIT - 150, (s) => s.swish(170, 0.34)], [HIT, (s) => { s.crack(0.6, 1.2); s.steel(0.13, 700); s.boom(0.62); s.wood(0.42, 8); s.splinters(6, 0.13, 50); }], [HIT + 160, (s) => s.steel(0.035, 900, 0, 1.33)]],
  powder: [[0, (s) => { s.air(60, [3000, 5200, 2400], 0.16, 2); s.many(12, HIT - 60, (t) => s.air(20, [4200, 6200, 3000], 0.09, 2, { at: t })); }], [HIT, (s) => { s.crack(0.85, 0.9); s.boom(0.95, 0.78); s.air(520, [1500, 700, 150], 0.6, 0.45, { far: 0.7 }); s.wood(0.34, 20); }], [HIT + 90, (s) => { s.flame(900, 0.22); s.splinters(9, 0.12, 60); s.coins(3, 380, 0.3, 120); }], [HIT + 260, (s) => s.tone(62, 31, 520, 0.28, { far: 0.8 })]],
  anchor: [fall(HIT, 0.1), [70, (s) => s.links(13, HIT - 110, 0.085)], [HIT, (s) => { s.crack(0.6, 0.65); s.boom(1, 0.7); s.wood(0.62, 6); for (const [hz, part] of [[196, 1], [317, 0.7], [523, 0.5], [871, 0.3]]) s.tone(hz, hz * 0.99, 780 * part + 160, 0.16 * part, { far: 0.5 }); }], [HIT + 70, (s) => { s.splinters(10, 0.15); s.links(7, 420, 0.07, 130); s.creak(420, 0.05, 190); }]],
  twin: [[330, (s) => s.swish(150, 0.3, 0, -0.35)], [420, (s) => s.swish(150, 0.32, 0, 0.35)], [470, (s) => s.steel(0.07, 320, 0, 1.18)], [555, (s) => s.steel(0.09, 460, 0, 0.94)], [HIT + 10, (s) => { s.crack(0.5, 1.25); s.steel(0.12, 820, 0, 1.06); s.boom(0.5, 1.05); s.wood(0.3, 8); s.splinters(5, 0.1, 40); }]],
  curse: [[0, (s) => s.souls(HIT + 200, 0.17, 0, 0.8)], [HIT, (s) => { s.crack(0.52, 0.8); s.air(620, [3200, 1500, 400], 0.18, 0.8, { far: 0.5 }); s.boom(0.66, 0.72); s.souls(1000, 0.24, 30); s.tone(233, 110, 700, 0.1, { type: "sawtooth", far: 0.8 }); s.wood(0.24, 10); }], [HIT + 420, (s) => s.souls(700, 0.1, 0, 1.4)]],
  mermaid: [[40, (s) => s.bubbles(10, 320, 0.07)], [300, (s) => { s.splash(0.48); s.surf(620, 0.24, 30); s.harp([587, 784, 988, 1175, 1568], 78, 0.06, 60); }], [ENTRY_MS.splash, (s) => { s.splash(0.3, 1.2); s.card(0.2); s.drops(13, 900, 0.07, 120); s.boom(0.3, 1.1); }], [ENTRY_MS.splash + 260, (s) => { for (const hz of [880, 1109, 1319]) s.tone(hz, hz * 1.01, 900, 0.035, { far: 0.9 }); }]],
  king: [[0, (s) => { s.growl(1500, 0.1, 0, 0.72); s.souls(1500, 0.13, 120, 0.62); s.creak(600, 0.05, 260); }], [560, (s) => { s.air(1000, [90, 420, 2200], 0.34, 0.7, { far: 0.6 }); s.souls(900, 0.18, 100, 0.9); }], [1010, (s) => s.tone(74, 196, 560, 0.2, { type: "sawtooth", far: 0.6 })], [ENTRY_MS.abyss - 55, (s) => { s.crack(0.8, 0.8); s.boom(1.1, 0.6); s.boom(0.6, 0.45, 130); s.wood(0.6, 10); s.splinters(11, 0.15, 60); s.air(900, [900, 360, 80], 0.44, 0.5, { far: 0.9 }); s.brass([98, 147, 196, 233], 1500, 0.075, 30); }], [ENTRY_MS.abyss + 260, (s) => { s.souls(1300, 0.17); s.bell(147, 0.14, 1700); }]],
  flag: [[90, (s) => s.many(4, 560, (t, i) => s.air(130, [500, 1500 + i % 2 * 500, 420], 0.2 - i * 0.03, 0.8, { at: t, pan: i % 2 ? 0.25 : -0.25 }))], [ENTRY_MS.flag, (s) => { s.card(0.16); s.tone(660, 440, 420, 0.045, { type: "triangle", far: 0.6 }); }], [ENTRY_MS.flag + 240, (s) => s.air(700, [700, 1100, 500], 0.06, 0.7, { far: 0.6 })]],
  loot: [[FLY, (s) => { s.wood(0.5); s.boom(0.36, 1.1); }], [FLY + 190, (s) => { s.tone(1900, 900, 50, 0.16, { type: "triangle" }); s.links(3, 120, 0.1, 20); }], [FLY + 300, (s) => { s.creak(300, 0.07); s.harp(C, 52, 0.055, 90); s.coins(16, 900, 1, 90); }], [FLY + 900, (s) => s.coins(9, 700, 0.8)]],
  kraken: [[0, (s) => { s.growl(1250, 0.13); s.bubbles(13, 900, 0.1, 60, 0.7); }], [320, (s) => s.splash(0.34, 0.6)], [700, (s) => { s.creak(520, 0.08); s.growl(640, 0.12, 0, 1.25); }], [ENTRY_MS.kraken - 50, (s) => { s.crack(0.7, 0.6); s.boom(1.1, 0.62); s.splash(0.6, 0.6); s.wood(0.5, 12); s.splinters(8, 0.13, 70); }], [ENTRY_MS.kraken + 260, (s) => { s.drops(14, 1100, 0.07); s.tone(52, 29, 900, 0.25, { far: 0.7 }); }]],
  whale: [[0, (s) => { s.tone(196, 494, 820, 0.17, { far: 1 }); s.tone(392, 988, 820, 0.05, { far: 1 }); }], [180, (s) => { s.splash(0.5, 0.8); s.surf(900, 0.3); }], [620, (s) => { s.tone(587, 247, 760, 0.13, { far: 1 }); s.air(620, [300, 900, 260], 0.22, 0.6, { far: 0.5 }); }], [1210, (s) => { s.crack(0.5, 0.6); s.boom(1.25, 0.55); s.splash(0.7, 0.55); s.surf(1500, 0.56, 40); }], [ENTRY_MS.whale + 200, (s) => { s.drops(18, 1300, 0.07); s.boom(0.4, 0.45, 60); }]],
  tigressPirate: [[BURN.wait, (s) => { s.flame(BURN.ms, 0.26); s.growl(460, 0.09, 40, 2); }], [BURN.wait + 400, (s) => { s.swish(150, 0.3); s.swish(150, 0.28, 60); s.swish(150, 0.26, 120); }], [ENTRY_MS.burn - 30, (s) => { s.crack(0.6); s.boom(0.72); s.wood(0.4, 8); s.flame(700, 0.2, 40); s.splinters(7, 0.13, 50); }]],
  tigressFlag: [[BURN.wait, (s) => s.flame(BURN.ms, 0.18)], [BURN.wait + 330, (s) => { s.air(700, [5200, 2600, 700], 0.14, 0.9, { far: 0.5 }); s.harp([1568, 1175, 880, 784], 90, 0.04); }], [ENTRY_MS.furl, (s) => { s.card(0.16); s.many(3, 380, (t) => s.air(120, [500, 1600, 420], 0.15, 0.8, { at: t })); }]],
  net: [[0, (s) => { s.air(260, [500, 2600, 700], 0.3, 0.8); s.many(6, 260, (t) => s.tone(s.some(700, 1100), 500, 40, 0.05, { at: t, type: "triangle" })); }], [CAUGHT, (s) => { s.crack(0.34, 0.7); s.boom(0.42, 1.1); s.splash(0.26, 1.1, 20); s.many(6, 320, (t) => s.air(40, [2400, 1500, 800], 0.17, 1.6, { at: t }), 40); }], [CAUGHT + 260, (s) => { s.creak(220, 0.05); s.drops(5, 300, 0.05); }]],
  claw: [[0, (s) => s.souls(420, 0.15, 0, 0.8)], [CAUGHT - 70, (s) => [0, 42, 84].forEach((at, i) => { s.swish(150, 0.32, at, (i - 1) * 0.35); s.tone(1500 + i * 260, 420, 100, 0.07, { at, type: "sawtooth" }); })], [CAUGHT, (s) => { s.crack(0.56, 0.9); s.boom(0.72, 0.8); s.splinters(5, 0.12, 30); s.souls(620, 0.16, 60, 1.1); }]],
  clawEnd: [[0, (s) => { s.crack(0.34, 0.7); s.air(420, [2600, 1400, 300], 0.16, 0.7, { far: 0.5 }); s.boom(0.42, 0.6); s.souls(1000, 0.2, 0, 0.6); s.bell(117, 0.1, 1100); }]],
  swirl: [[0, (s) => { s.air(900, [260, 1500, 180], 0.36, 1.1, { far: 0.5 }); s.bubbles(11, 760, 0.09, 40); }], [CAUGHT, (s) => { s.splash(0.5, 0.9); s.boom(0.6, 0.9); s.souls(700, 0.14, 40, 1.2); s.steel(0.05, 500, 20, 0.7); }], [CAUGHT + 90, (s) => { s.air(620, [5200, 3000, 1200], 0.2, 0.7); s.harp([784, 988, 1319, 1568], 74, 0.06, 90); }]],
  siren: [[0, (s) => { for (const [i, hz] of [587, 740, 880, 1109, 988].entries()) for (const part of [1, 2.003]) s.tone(hz * part, hz * part * (i === 4 ? 0.89 : 1.03), 500, part === 1 ? 0.12 : 0.03, { at: i * 200, type: "triangle", far: 0.9, pan: Math.sin(i * 1.7) * 0.5 }); for (const hz of [220, 277, 330]) s.tone(hz, hz * 1.004, 1200, 0.045, { type: "triangle", far: 0.9 }); }], [380, (s) => s.surf(860, 0.24)], [SIREN_HIT, (s) => { s.crack(0.5, 0.7); s.boom(1, 0.65); s.splash(0.62, 0.7); s.surf(1200, 0.5, 30); }], [SIREN_HIT + 160, (s) => { s.coins(6, 420, 0.5); s.souls(700, 0.12); s.drops(10, 800, 0.07, 100); }]],
  swallow: [[0, (s) => { s.air(1450, [200, 1300, 120], 0.46, 1, { far: 0.6 }); s.growl(1100, 0.11); s.bubbles(15, 1100, 0.09, 80, 0.8); s.creak(700, 0.07, 150); }], [1330, (s) => { s.boom(1, 0.6); s.splash(0.5, 0.6); s.tone(70, 29, 900, 0.34, { far: 0.7 }); }], [1720, (s) => s.bubbles(6, 500, 0.08, 0, 0.6)]],
  washed: [[60, (s) => s.surf(1100, 0.34)], [420, (s) => { s.air(700, [4200, 5600, 1500], 0.15, 0.8, { far: 0.3 }); s.souls(520, 0.09, 60, 0.7); s.drops(10, 700, 0.06); }]],
  rivalWhale: [[300, (s) => { s.growl(900, 0.12); s.bubbles(8, 600, 0.08); }], [1350, (s) => { s.surf(1300, 0.44); s.boom(0.8, 0.6); s.tone(494, 210, 900, 0.1, { far: 1 }); }]],
  rivalKraken: [[200, (s) => { s.growl(1300, 0.14, 0, 0.9); s.air(1500, [900, 420, 120], 0.36, 1, { far: 0.5 }); s.bubbles(16, 1200, 0.09, 0, 0.7); }]],
  cut: [[FLY + 20, (s) => { s.swish(130, 0.2); s.steel(0.05, 320, 50, 0.9); }]],
  start: [[0, (s) => { s.surf(1900, 0.12); s.creak(520, 0.05, 200); }], ...[220, 520, 800, 1060].map((at, i): Note => [at, (s) => { s.air(46, [4200, 2600, 1200], 0.16, 1.2, { pan: i % 3 ? 0.5 : -0.5 }); s.flame(320, 0.1, 30); s.tone(392 * [1, 1.25, 1.5, 2][i], 392 * [1, 1.25, 1.5, 2][i], 520, 0.035, { type: "triangle", far: 0.7 }); }]), [900, (s) => s.many(8, 560, (t, i) => s.tone(2300 + i * 40, 1900, 18, 0.06, { at: t }))], [1480, (s) => { s.bell(1175, 0.09, 700); s.creak(260, 0.04, 90); }]],
  shuffle: [[0, (s) => s.air(150, [1700, 3600, 1300], 0.14, 0.8)], [230, (s) => s.many(20, 290, (t, i) => s.air(16, [3000 + i * 60, 2100, 900], 0.15, 1, { at: t, pan: i % 2 ? 0.25 : -0.25 }))], [520, (s) => { s.card(0.3); s.card(0.2, 60); }]],
  dealt: [[0, (s) => { s.air(120, [1500, 4200, 1600], 0.09, 0.9); s.card(0.11, 110); }]],
  round: [[0, (s) => { s.paper(380, 0.17); s.air(420, [700, 2100, 900], 0.13, 0.7); }], [240, (s) => s.many(9, 560, (t) => s.air(44, [1800, 3000, 1500], 0.07, 2.4, { at: t, far: 0.05 }))], [760, (s) => { s.many(4, 220, (t) => s.tone(2200, 1900, 18, 0.06, { at: t })); s.bell(880, 0.09, 620, 260); s.boom(0.2, 1.2, 260); }]],
  seal: [[0, (s) => s.air(220, [700, 2200, 900], 0.1, 0.9)], [230, (s) => { s.crack(0.24, 0.6); s.wood(0.3); s.boom(0.26, 1.2); s.air(110, [900, 500, 240], 0.2, 1); s.paper(60, 0.12, 20); }], [470, (s) => { s.air(70, [1400, 2600, 1800], 0.12, 1.4); s.bell(1568, 0.05, 420, 60); }]],
  unseal: [[0, (s) => { s.many(6, 240, (t) => { s.air(18, [3200, 2200, 900], 0.2, 1.3, { at: t, pan: s.some(-0.5, 0.5) }); s.tone(s.some(700, 1300), 420, 30, 0.07, { at: t, type: "triangle" }); }); s.paper(160, 0.1, 160); s.bell(784, 0.08, 620, 220); s.bell(1175, 0.06, 620, 290); }]],
  won: [[0, (s) => { s.air(420, [1400, 5200, 2600], 0.11, 1.1, { far: 0.4 }); s.brass([392, 523, 659], 520, 0.045, 70); s.bell(1047, 0.09, 700, 320); s.boom(0.26, 1, 60); }]],
  wonPirate: [[120, (s) => { s.flame(460, 0.15); s.steel(0.06, 480, 70); s.air(200, [500, 1500, 500], 0.16, 0.8, { at: 160 }); }]],
  wonMermaid: [[60, (s) => { s.drops(9, 620, 0.07); s.harp([784, 988, 1175, 1568, 1976], 74, 0.05, 80); }]],
  wonKing: [[60, (s) => { s.souls(1000, 0.18); s.brass([98, 117, 147], 1000, 0.06, 180); s.bell(196, 0.11, 1200, 260); }]],
  wonFlag: [[60, (s) => { s.many(3, 420, (t) => s.air(130, [500, 1700, 420], 0.15, 0.8, { at: t })); s.harp([659, 784, 988], 90, 0.04, 160); }]],
  lost: [[0, (s) => { s.surf(1000, 0.26); s.tone(220, 98, 620, 0.13, { type: "triangle", far: 0.6 }); }]],
  gather: [[0, (s) => s.many(4, 200, (t) => s.air(160, [1700, 4200, 1300], 0.12, 0.8, { at: t }))], [400, (s) => { s.card(0.3); s.card(0.24, 55); s.card(0.2, 105); }], [560, (s) => { s.tone(1320, 1316, 300, 0.06, { far: 0.4 }); s.tone(2640, 2630, 190, 0.03); }]],
  miss: [[170, (s) => { s.many(7, 300, (t) => { s.air(22, [3000, 1700, 700], 0.22, 1.1, { at: t }); s.tone(s.some(420, 760), 240, 42, 0.09, { at: t, type: "triangle" }); }); s.boom(0.24, 1); }], [420, (s) => { s.tone(330, 294, 260, 0.1, { type: "triangle", far: 0.4 }); s.tone(262, 208, 620, 0.1, { at: 210, type: "triangle", far: 0.5 }); s.splinters(5, 0.08, 60); }]],
  hit: [[40, (s) => s.air(300, [900, 4200, 2000], 0.13, 1)], [330, (s) => { s.bell(784, 0.1, 620); s.bell(1175, 0.08, 620, 40); }], [430, (s) => { s.crack(0.3, 0.8); s.boom(0.44, 1); s.wood(0.24); s.brass([523, 659, 784, 1047], 900, 0.05, 40); }], [800, (s) => { s.coins(12, 760, 0.9); s.harp(C, 62, 0.05); }]],
  zero: [[0, (s) => { s.surf(1000, 0.17); s.creak(560, 0.05, 160); s.bell(587, 0.06, 900, 320); }], [860, (s) => s.many(5, 300, (t) => s.tone(2300, 1900, 18, 0.06, { at: t }))], [950, (s) => { s.crack(0.26, 0.8); s.boom(0.4, 1); s.brass([440, 554, 659, 880], 1100, 0.05, 40); s.bell(1319, 0.1, 900, 60); }], [1330, (s) => { s.coins(10, 620, 0.9); s.harp([880, 1109, 1319, 1760], 74, 0.05); }]],
  pact: [[0, (s) => { s.creak(360, 0.05); s.air(420, [900, 2600, 1200], 0.1, 1); s.harp([523, 659, 784, 1047], 80, 0.05, 260); s.coins(4, 360, 0.6, 420); }]],
  pactPaid: [[440, (s) => { s.tone(1900, 900, 50, 0.14, { type: "triangle" }); s.creak(200, 0.06, 50); }], [560, (s) => { s.harp(C, 56, 0.05); s.coins(18, 1300, 1); }]],
  pactLost: [[300, (s) => s.creak(440, 0.09)], [760, (s) => { s.crack(0.5, 0.8); s.tone(420, 90, 210, 0.2, { type: "triangle" }); s.many(7, 300, (t) => s.air(24, [3000, 2000, 900], 0.13, 1.6, { at: t })); s.wood(0.3, 110); }]],
  climb: [[0, (s) => { s.air(360, [900, 3200, 1400], 0.1, 0.9); s.harp([659, 784, 988, 1175], 60, 0.045, 60); }]],
  final: [[0, (s) => { s.surf(1500, 0.14); s.brass([98, 147], 900, 0.05, 60); s.many(7, 420, (t) => s.tone(2200, 1900, 18, 0.05, { at: t })); }], [560, (s) => s.air(440, [400, 1800, 500], 0.24, 0.7)], [1000, (s) => { s.crack(0.6, 0.7); s.boom(1.1, 0.62); s.wood(0.7, 8); s.links(6, 300, 0.08, 60); }], [1260, (s) => { s.crack(0.5, 1.1); s.links(14, 620, 0.12); s.steel(0.08, 500, 0, 0.7); }], [1700, (s) => { s.creak(340, 0.08); s.boom(0.5, 0.9, 80); s.coins(34, 1700, 1, 60); s.brass([392, 523, 659, 784], 620, 0.07, 80); }], [2250, (s) => { s.harp([...C, 2093], 84, 0.055); s.brass([440, 587, 740, 880], 640, 0.065, 60); }], [2950, (s) => { s.air(600, [900, 4600, 2200], 0.18, 1, { far: 0.5 }); s.brass([494, 659, 784, 988], 520, 0.06, 60); }], [3550, (s) => { s.crack(0.4, 1); s.boom(0.8, 0.8); s.brass([262, 392, 523, 659, 784, 1047], 1500, 0.075); for (const [i, hz] of [1047, 1319, 1568, 2093].entries()) s.bell(hz, 0.09, 1100, 60 + i * 100); s.coins(12, 900, 0.8, 200); }]],
} satisfies Record<string, Note[]>;
type Old = keyof typeof SCORES;
/** Sounds that Skull King shared with the other tables. */
const SHARED = { purse: "coins", bonus: "bonus", count: "count", total: "stamp", slide: "slide", rank: "count", podium: "step", crown: "crown" } as const;
/** How loud each of them felt at the usual volume, measured like the new ones, so that both can be heard equally loud. */
const FELT: Partial<Record<Score, number>> = {
  red: -21.3, blue: -21.5, yellow: -22.2, black: -18.7, fourteen: -19.8, sword: -13.6, powder: -14.8, anchor: -14.2, twin: -13.3, curse: -16.6, mermaid: -15.9, king: -14.2, flag: -29.3, loot: -17.9, kraken: -15.9, whale: -14.5,
  tigressPirate: -16.2, tigressFlag: -24.7, net: -17.2, claw: -16.6, clawEnd: -24.5, swirl: -15, siren: -15, swallow: -13.7, washed: -20.4, rivalWhale: -15.1, rivalKraken: -18.8, cut: -25.4, start: -23.9, shuffle: -24.1, dealt: -34.9, round: -21.5,
  seal: -19.8, unseal: -23, won: -22.1, wonPirate: -22.5, wonMermaid: -25.8, wonKing: -20.5, wonFlag: -28.8, lost: -23.5, gather: -22.9, miss: -21.7, hit: -16.1, zero: -16.2, pact: -26.3, pactPaid: -22.4, pactLost: -21.5, climb: -27.8, final: -13.9,
  bonus: -19.7, count: -30.3, purse: -19.2, total: -27.5, slide: -37.3, rank: -30.3, podium: -14.2, crown: -10.1,
};
export const hadBefore = (name: Score) => name in FELT;

/** The sounds as they were before they were made anew. Only the sound bench of the administrators loads them. */
export function createBefore() {
  const sound = createTableSound(), player = createScorePlayer(sound, SCORES as Record<Old, Note[]>, instruments);
  let words: AudioBuffer | null = null;
  void fetch("/audio/skullking/cards.mp3").then((answer) => answer.arrayBuffer()).then((data) => new OfflineAudioContext(1, 1, 24000).decodeAudioData(data)).then((recording) => { words = recording; }, () => {});
  return {
    /** `felt` is how loud it should feel, or nothing to hear it as loud as it was. */
    play(name: Score, { step = 0, felt }: { step?: number; felt?: number } = {}) {
      if (!hadBefore(name)) return;
      sound.unlock();
      sound.synth.loud(loudness() * (felt === undefined ? 1 : 10 ** ((felt - FELT[name]!) / 20)));
      if (name in SHARED) sound.play(SHARED[name as keyof typeof SHARED], step); else player.play(name as Old);
    },
    say(play: Parameters<typeof lineOf>[0]) { if (words) { const line = lineOf(play); sound.synth.clip(words, ...line, 0.9, 0.12); sound.synth.aside(DUCK, line[1]); } },
    stop: player.stop,
    dispose() { player.stop(); sound.dispose(); },
  };
}
