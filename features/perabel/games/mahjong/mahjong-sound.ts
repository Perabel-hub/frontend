import { EACH, SCENES, STAMP } from "@/features/perabel/games/mahjong/yakuman-scenes";
import type { TableSound } from "@/features/perabel/games/table-game/table-sound";

/** The sound of one great hand: what its picture shows, and then a beat for each sign of its name. */
export function playYakuman({ synth, bell, coin, drum, ready }: TableSound, name: string) {
  if (!ready()) return;
  const { strike, rush } = synth;
  const string = (hz: number, delay: number, long = 0.7, loud = 0.11, side = 0) => { strike(hz, hz * 0.997, long, loud, { type: "triangle", delay, side }, 0.5); strike(hz * 2, hz * 1.99, long * 0.5, loud * 0.35, { delay, side }, 0.4); };
  const run = (notes: number[], from: number, gap: number, long?: number, loud?: number) => notes.forEach((hz, i) => string(hz, from + i * gap, long, loud, Math.sin(i * 1.7) * 0.5));
  const choir = (notes: number[], delay: number, long = 1.8, loud = 0.05) => { for (const hz of notes) { strike(hz, hz * 1.003, long, loud, { delay, side: -0.3 }, 0.9); strike(hz * 1.004, hz, long, loud, { delay: delay + 0.03, side: 0.3 }, 0.9); } };
  const thunder = (delay: number, side = 0) => { rush(0.12, [5200, 3400, 900], 0.42, 0.5, { delay, side }, 0.5); rush(1.3, [420, 180, 60], 0.55, 0.5, { delay: delay + 0.05, side }, 0.7); };
  const wind = (delay: number, long: number, high = 1, loud = 0.2) => { rush(long, [260 * high, 1200 * high, 320 * high], loud, 1.6, { delay, side: -0.5 }, 0.5); rush(long, [420 * high, 760 * high, 1500 * high], loud * 0.7, 2.4, { delay: delay + 0.15, side: 0.5 }, 0.5); };
  const water = (delay: number, high = 1, side = 0) => strike(520 * high, 1250 * high, 0.16, 0.12, { delay, side }, 0.7);
  const intro: Record<string, () => void> = {
    tenhou() { choir([523, 659, 784, 1047], 0.1, 2.6); run([1047, 1319, 1568, 2093, 2637, 3136], 0.35, 0.11, 0.8, 0.06); wind(0.1, 1.4, 2, 0.1); },
    chiihou() { for (const at of [0.25, 0.6, 0.95]) { drum(at, 0.7, 0.6); rush(0.5, [900, 260, 70], 0.4, 0.5, { delay: at }, 0.4); } strike(55, 34, 2.4, 0.4, { delay: 0.3 }, 0.4); },
    tsuuiisou() { [392, 440, 523, 587, 659, 784, 880].forEach((hz, i) => bell(hz, 0.1 + i * 0.17, 1, 0.12, Math.sin(i * 0.9) * 0.7)); wind(0, 1.6, 1, 0.12); },
    kokushi() { for (let i = 0; i < 13; i++) { strike(1500 + i * 60, 700, 0.05, 0.16, { delay: 0.1 + i * 0.055, side: Math.sin(i) * 0.6 }); rush(0.03, [4200, 2600, 1200], 0.16, 0.9, { delay: 0.1 + i * 0.055 }); } rush(0.36, [1800, 9000, 5200], 0.42, 2.6, { delay: 1.08 }, 0.6); strike(3100, 2950, 1.1, 0.1, { delay: 1.18 }, 0.8); strike(4650, 4500, 0.9, 0.06, { delay: 1.18 }, 0.8); },
    chinroutou() { thunder(0.35, -0.5); thunder(0.75, 0.5); thunder(1.15); thunder(2.2, 0.4); rush(3, [2600, 3000, 2400], 0.05, 0.6); },
    suuankou() { strike(82, 78, 2.2, 0.26, {}, 0.6); [0, 1, 2, 3].forEach((i) => { const at = 0.42 + i * 0.27; rush(0.14, [500, 1700, 420], 0.2, 1, { delay: at }); strike(220 * 2 ** (i * 3 / 12), 218 * 2 ** (i * 3 / 12), 0.9, 0.12, { type: "triangle", delay: at + 0.13, side: i % 2 ? 0.5 : -0.5 }, 0.8); }); },
    suukantsu() { [0, 1, 2, 3].forEach((i) => { const at = 0.42 + i * 0.28; drum(at, 0.85, 0.75 - i * 0.05); for (let j = 0; j < 4; j++) rush(0.04, [3000, 1900, 800], 0.24, 0.9, { delay: at + j * 0.012, side: i % 2 ? 0.4 : -0.4 }); }); },
    daisangen() { [[196, -0.5], [247, 0.5], [294, 0]].forEach(([hz, side], i) => { const at = 0.05 + i * 0.35; strike(hz * 0.5, hz * 1.5, 0.9, 0.12, { type: "sawtooth", delay: at, side }, 0.6); rush(0.8, [300, 1500, 400], 0.2, 1.4, { delay: at, side }, 0.5); }); [523, 659, 784].forEach((hz, i) => bell(hz, 0.75 + i * 0.17, 0.9, 0.15)); },
    daisuushii() { wind(0, 1.7, 1, 0.42); wind(0.5, 2.2, 1.5, 0.3); [0, 1, 2, 3].forEach((i) => drum(0.3 + i * 0.25, 0.6, 1 + i * 0.12)); },
    shousuushii() { run([659, 784, 880, 1047, 880, 1047, 1319], 0.1, 0.17, 0.9, 0.09); wind(0, 2.4, 1.3, 0.07); },
    ryuuiisou() { [523, 587, 659, 784, 880, 1047].forEach((hz, i) => strike(hz, hz * 0.99, 0.2, 0.2, { delay: 0.1 + i * 0.12, side: Math.sin(i * 2) * 0.6 }, 0.6)); for (let i = 0; i < 7; i++) strike(3200 + i % 3 * 500, 4300, 0.06, 0.07, { delay: 0.75 + i * 0.09 + (i > 3 ? 0.3 : 0), side: i < 4 ? -0.4 : 0.4 }, 0.3); wind(0, 1.6, 2, 0.1); },
    chuuren() { for (let i = 0; i < 9; i++) { const at = 0.15 + i * 0.12; water(at, 0.8 + i * 0.07, (i - 4) / 6); bell([523, 587, 659, 784, 880, 1047, 1175, 1319, 1568][i], at + 0.05, 1.2, 0.08, (i - 4) / 6); } choir([392, 523, 659], 0.9, 2.4); },
    counted() { for (let i = 0; i < 13; i++) { strike(330 * 2 ** (i / 12), 331 * 2 ** (i / 12), 0.22, 0.13, { type: "triangle", delay: 0.1 + i * 0.09 }, 0.3); coin(0.1 + i * 0.09, 0.9 + i * 0.03); } },
  };
  const scene = SCENES[name] ? name : "counted", signs = [...SCENES[scene].title].length;
  intro[scene]();
  for (let i = 0; i < signs; i++) { drum(STAMP + i * EACH, 0.75, 0.9); strike(1200, 420, 0.06, 0.2, { type: "triangle", delay: STAMP + i * EACH }); }
  const end = STAMP + signs * EACH + 0.06;
  // A great gong under a full chord
  for (const [hz, loud, long] of [[98, 0.3, 2.2], [147, 0.16, 2], [233, 0.09, 1.7], [311, 0.06, 1.4]]) strike(hz, hz * 0.985, long, loud, { delay: end }, 0.8);
  for (const [i, hz] of [262, 392, 523, 659, 784, 1047].entries()) strike(hz, hz * 1.002, 1.5, 0.075, { type: "triangle", delay: end + i * 0.014, side: i % 2 ? 0.4 : -0.4 }, 0.7);
  for (let i = 0; i < 8; i++) coin(end + 0.15 + i * 0.07, 0.9 + i * 0.05, Math.sin(i * 2) * 0.6);
}
