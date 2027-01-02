import type { TableSound } from "@/features/perabel/games/table-game/table-sound";
import { arrival, COUNTS, COUNT_STEP, LEAD, leaveAt, FLIGHT } from "@/features/perabel/games/yacht/effects/presets/timings";

type Note = [at: number, play: () => void];
/** What is heard with the show of a line, each sound at its own moment. `start` and `points` are those of the show. All of them are made on the spot and never twice the same. */
export function soundsOf({ synth, bell, coin, drum }: TableSound, category: string, points: number): Note[] {
  const { strike, rush } = synth, luck = 1 + (Math.random() - 0.5) * 0.05, soft = 0.9 + Math.random() * 0.2;
  const glass = (hz: number, loud = 0.12, long = 0.6, side = 0) => { strike(hz * luck, hz * luck * 1.001, long, loud * soft, { side }, 0.6); strike(hz * 2.41 * luck, hz * 2.4 * luck, long * 0.5, loud * 0.3, { side }, 0.5); strike(hz * 4.07 * luck, hz * 4 * luck, long * 0.22, loud * 0.16, { side }, 0.4); };
  const shatter = (count: number, loud: number) => { rush(0.16, [5200, 8200, 3600], loud * 1.6, 0.9, {}, 0.3); for (let i = 0; i < count; i++) { const hz = 2200 + Math.random() * 4200; strike(hz, hz * 0.97, 0.07 + Math.random() * 0.2, loud * (0.3 + Math.random() * 0.4), { delay: Math.random() * 0.26, side: Math.random() * 1.4 - 0.7 }, 0.4); } };
  const spark = (loud: number, side = 0) => { for (let i = 0; i < 4; i++) rush(0.022 + Math.random() * 0.02, [3000 + Math.random() * 3000, 7000, 2200], loud, 2.2, { delay: i * 0.018 + Math.random() * 0.012, side }); strike(1700 * luck, 240, 0.07, loud * 0.5, { type: "sawtooth", side }, 0.2); };
  const blast = (loud: number, deep = 1) => { strike(118 * deep * luck, 30 * deep, 0.9, loud, {}, 0.5); strike(64 * deep, 26, 1.3, loud * 0.8, {}, 0.6); rush(0.12, [3600, 2000, 420], loud * 0.9, 0.6); rush(1, [760, 320, 80], loud * 0.6, 0.6, { delay: 0.03 }, 0.7); };
  const chord = (notes: number[], loud: number, long: number, type: OscillatorType = "triangle") => notes.forEach((hz, i) => strike(hz * luck, hz * luck * 1.002, long, loud, { type, delay: i * 0.012, side: (i - (notes.length - 1) / 2) * 0.2 }, 0.7));
  if (category === "zero" || (!points && category !== "bonus")) return [[30, () => { strike(190 * luck, 92, 0.24, 0.2); rush(0.07, [900, 620, 260], 0.12, 0.8); }], [200, () => { strike(640, 410, 0.09, 0.09, { type: "triangle" }); strike(130, 74, 0.2, 0.2); }]];
  const at = (ms: number, play: () => void): Note => [(category === "bonus" ? 0 : LEAD) + ms, play];
  const own: Record<string, Note[]> = {
    ones: [at(110, () => glass(1976, 0.16, 0.9))],
    twos: [at(30, () => glass(1175, 0.12, 0.5, -0.5)), at(140, () => glass(1568, 0.12, 0.5, 0.5)), at(330, () => { glass(1175, 0.07, 0.5, -0.2); glass(1760, 0.1, 0.6, 0.2); })],
    threes: [at(60, () => glass(1319, 0.1, 0.5, -0.4)), at(140, () => glass(1661, 0.1, 0.5)), at(220, () => glass(1976, 0.1, 0.6, 0.4)), at(300, () => shatter(7, 0.05))],
    fours: [at(70, () => strike(330 * luck, 900, 0.24, 0.07, { type: "triangle" }, 0.3)), at(300, () => { shatter(16, 0.1); strike(210, 80, 0.14, 0.24); })],
    fives: [at(60, () => rush(0.3, [1600, 5200, 7000], 0.07, 1.2, {}, 0.5)), at(210, () => [1047, 1319, 1568, 2093, 2637].forEach((hz, i) => strike(hz * luck, hz * luck, 0.55, 0.06, { delay: i * 0.035, side: Math.sin(i * 2) * 0.6 }, 0.8)))],
    sixes: [...Array.from({ length: 6 }, (_, i): Note => at(i * 45, () => strike((330 + i * 74) * luck, (330 + i * 74) * luck * 1.01, 0.12, 0.08, { type: "square" }, 0.2))), at(370, () => { strike(150, 44, 0.45, 0.46); rush(0.1, [3000, 1700, 500], 0.34, 0.7); for (const hz of [523, 1240, 2110, 3340]) strike(hz * luck, hz * luck * 0.99, 0.7, 0.05, {}, 0.5); })],
    choice: [at(60, () => { rush(0.34, [500, 2600, 4200], 0.15, 1.1, {}, 0.4); strike(300, 920, 0.34, 0.07, { type: "triangle" }, 0.4); }), at(395, () => { glass(880, 0.1, 0.8); glass(1319, 0.08, 0.8); })],
    fourKind: [at(0, () => { strike(44, 62, 0.62, 0.34, {}, 0.4); strike(66, 118, 0.56, 0.07, { type: "sawtooth" }, 0.4); rush(0.5, [120, 700, 1500], 0.24, 0.9, {}, 0.3); }), ...[130, 260, 400].map((ms) => at(ms, () => spark(0.07, Math.random() - 0.5))), at(550, () => { blast(0.72); for (const hz of [310, 742, 1190]) strike(hz, hz * 0.98, 1, 0.07, { type: "triangle" }, 0.6); }), at(850, () => { drum(0, 0.36, 0.8); strike(392, 389, 0.7, 0.07, { type: "sawtooth" }, 0.5); strike(588, 586, 0.7, 0.05, { type: "sawtooth" }, 0.5); })],
    fullHouse: [at(60, () => { chord([392], 0.09, 0.9); }), at(170, () => chord([587], 0.08, 0.8)), at(300, () => { strike(392, 784, 0.42, 0.06, { type: "triangle", side: -0.6 }, 0.6); strike(1175, 587, 0.42, 0.05, { type: "triangle", side: 0.6 }, 0.6); rush(0.4, [700, 2600, 5200], 0.1, 1, {}, 0.4); }), at(680, () => { drum(0, 0.42); chord([392, 494, 587, 784, 988], 0.085, 1.7); shatter(9, 0.05); }), at(950, () => { bell(1568, 0, 0.9, 0.06); bell(1976, 0.08, 0.9, 0.05); })],
    smallStraight: [...Array.from({ length: 4 }, (_, i): Note => at(210 + i * 85, () => { spark(0.2 + i * 0.03, (i - 1.5) * 0.35); strike(440 * 1.19 ** i, 440 * 1.19 ** i, 0.16, 0.09, { type: "square" }, 0.3); })), at(470, () => { rush(0.3, [5600, 2400, 500], 0.3, 0.7, {}, 0.4); strike(170, 46, 0.34, 0.36); }), ...[590, 650, 720].map((ms) => at(ms, () => spark(0.06, Math.random() - 0.5))), at(820, () => chord([659, 880, 1109], 0.06, 0.6))],
    largeStraight: [at(20, () => rush(0.5, [300, 900, 1700], 0.14, 0.8, {}, 0.5)), ...[523, 587, 659, 784, 988].map((hz, i) => at(440 + i * 62, () => { glass(hz * 1.5, 0.1, 0.9, (i - 2) * 0.3); strike(hz, hz, 0.6, 0.06, { type: "triangle", side: (i - 2) * 0.3 }, 0.6); })), at(560, () => rush(0.2, [1400, 6200, 7800], 0.16, 1, {}, 0.5)), at(720, () => { blast(0.42, 1.2); shatter(18, 0.07); chord([523, 659, 784, 988, 1319, 1568], 0.06, 2); }), at(1000, () => [1568, 1760, 1976, 2349, 2637].forEach((hz, i) => bell(hz, i * 0.05, 0.8, 0.045, (i - 2) * 0.3))), ...Array.from({ length: 5 }, (_, i): Note => at(1430 + i * 55, () => { strike(230, 90, 0.08, 0.13); glass(784 * 1.12 ** i, 0.04, 0.3); }))],
    yacht: [
      at(0, () => { strike(41, 39, 1.1, 0.34, {}, 0.5); rush(0.35, [2400, 700, 180], 0.1, 0.8, {}, 0.5); }), at(350, () => { strike(55, 110, 0.8, 0.22, { type: "sawtooth" }, 0.6); rush(0.8, [160, 900, 2600], 0.24, 0.8, {}, 0.5); [523, 659, 784, 988, 1175].forEach((hz, i) => strike(hz, hz * 1.5, 0.5, 0.035, { delay: i * 0.09, side: Math.sin(i * 2.4) * 0.6 }, 0.9)); }),
      at(900, () => { strike(130, 1040, 0.28, 0.14, { type: "sawtooth" }, 0.4); rush(0.27, [900, 4200, 7600], 0.34, 0.9, {}, 0.3); }),
      // Before the blow there is nothing at all.
      at(1250, () => { blast(0.95, 0.9); drum(0.02, 0.7, 0.7); rush(1.7, [2600, 1100, 160], 0.34, 0.5, {}, 0.8); for (const hz of [220, 523, 1318, 2093]) strike(hz, hz * 0.985, 1.5, 0.05, { type: "triangle" }, 0.8); }),
      at(1780, () => { drum(0, 0.75, 0.9); chord([262, 392, 523, 659, 784, 1047], 0.095, 2, "triangle"); chord([131, 196, 262], 0.07, 1.5, "sawtooth"); }), at(1960, () => [1047, 1319, 1568, 2093, 2637, 3136].forEach((hz, i) => bell(hz, i * 0.06, 1, 0.05, Math.sin(i * 2) * 0.6))), at(2050, () => { for (let i = 0; i < 14; i++) coin(i * 0.05, 0.85 + Math.random() * 0.4, Math.sin(i * 2) * 0.7); }),
      ...Array.from({ length: 5 }, (_, i): Note => at(2520 + i * 70, () => { strike(190, 70, 0.1, 0.2); glass(1047 * 1.12 ** i, 0.04, 0.3); })),
    ],
    bonus: [...Array.from({ length: 6 }, (_, i): Note => [i * 45 + 20, () => glass(784 * 1.122 ** i, 0.07, 0.3, (i - 2.5) * 0.2)]), ...[320, 410, 500].map((ms): Note => [ms, () => { strike(900, 420, 0.05, 0.16, { type: "square" }); rush(0.03, [3800, 2200, 900], 0.24, 1); strike(170, 90, 0.08, 0.2); }]), [600, () => { drum(0, 0.6, 0.8); strike(240, 130, 0.5, 0.1, { type: "sawtooth" }, 0.5); rush(0.5, [420, 900, 260], 0.22, 1.4, {}, 0.4); }], [660, () => { for (let i = 0; i < 20; i++) coin(i * 0.035, 0.85 + Math.random() * 0.45, Math.random() * 1.4 - 0.7); }], [820, () => chord([392, 523, 659, 784, 1047], 0.085, 1.4)]],
  };
  const landed = category === "bonus" ? leaveAt("bonus") + FLIGHT : arrival(category, points), notes = own[category] ?? own.choice;
  return [
    ...category === "bonus" ? [] : [[0, () => rush(0.18, [900, 3400, 1500], 0.1, 1, {}, 0.2)] as Note],
    ...notes,
    [landed - FLIGHT, () => rush(FLIGHT / 1000, [700, 2400, 5200], 0.09, 1.1, { side: 0.3 }, 0.3)],
    [landed, () => { bell(1319 * luck, 0, 0.5, 0.1, 0.4); strike(330, 180, 0.09, 0.14); }],
    ...Array.from({ length: COUNTS }, (_, i): Note => [landed + (i + 1) * COUNT_STEP, () => strike((880 + i * 92) * luck, (880 + i * 92) * luck, 0.045, 0.04, { type: "triangle", side: 0.4 })]),
  ];
}
/** A die is taken out of the tray and locked in its place, or let go again. */
export function keepSound({ ready, synth: { strike, rush } }: TableSound, kept: boolean) {
  if (!ready()) return;
  const luck = 1 + (Math.random() - 0.5) * 0.08;
  rush(0.09, [1200, 2600, 900], 0.07, 0.9);
  if (!kept) { strike(620 * luck, 430, 0.07, 0.09, { type: "triangle" }); return; }
  strike(240 * luck, 96, 0.1, 0.26, { delay: 0.3 }); strike(1480 * luck, 1470 * luck, 0.16, 0.08, { type: "triangle", delay: 0.31 }, 0.3); rush(0.03, [4200, 2600, 1200], 0.16, 1, { delay: 0.3 });
}
/** A line is pressed. */
export function pressSound({ ready, synth: { strike, rush } }: TableSound) {
  if (!ready()) return;
  strike(1250, 820, 0.04, 0.1, { type: "triangle" }); rush(0.02, [4200, 3000, 1500], 0.1, 1);
}
