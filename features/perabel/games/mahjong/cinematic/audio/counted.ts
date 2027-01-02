import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

const STEPS = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91];
/** Every plate brings a clear tone. It climbs by as many steps as the hand has won han, until thirteen are reached and all of it becomes one deep, warm sound. */
export function counted(yaku: { han: number }[]): Cue[] {
  const gap = Math.min(0.48, 3 / Math.max(1, yaku.length)), total = Math.max(1, yaku.reduce((sum, { han }) => sum + han, 0)); let sum = 0;
  const plates = yaku.flatMap(({ han }, i): Cue[] => { const at = 2.45 + i * gap, from = sum; sum += han; const top = Math.min(12, Math.round(sum * 12 / Math.max(13, total))), pan = Math.sin(i * 2.4) * 0.4; return [[at, "petal", -16, { pan }], [at + 0.36, "lock", -17 + i * 0.4, { pan, hall: 0.3, rate: 1.15 }], [at + 0.38, `rin/${STEPS[top]}`, -10 + i * 0.2, { pan, hall: 0.45 }], [at + 0.44, `koto/${STEPS[Math.max(0, Math.min(top - 1, Math.round(from * 12 / Math.max(13, total))))]}`, -14, { pan: -pan, hall: 0.4 }]]; });
  return [
    [0, "river", -4, { bus: "tile" }], [0.9, "air", -10, { long: 5 }], [1.5, "rush", -14], [2.2, "bell/50", -13, { hall: 0.6 }], ...plates, ...chord("strings", "D2 A2 D3", 1.9, -14), ...chord("strings", "G2 D3 B3", 3.9, -12), ...chord("swell", "A3 D4 E4", 4.1, -11),
    [5.8, "gather", -5], [6.0, "dust", -12, { hall: 0.4 }], ...again(4, 6.05, 0.2, "taiko/62", -13, (i) => ({ db: i * 2, hall: 0.4 })), [7.0, "taiko/48", -3, { hall: 0.6 }], [7.0, "seal", -4, { hall: 0.5 }], [7.1, "dust", -10, { hall: 0.5 }], [7.3, "rush", -12], [7.95, "taiko/54", -10, { hall: 0.6 }],
    ...chord("horn", "D2 D3 F#3 A3", 7.02, -6), ...chord("choir", "D4 F#4 A4", 7.05, -9), ...chord("bell", "D3 A3 D4", 7.0, -9, { hall: 0.6 }), ...chord("strings", "D3 A3 D4 F#4", 7.02, -9), ...line("koto", "D4 F#4 A4 B4 D5 F#5 A5", 7.9, 0.1, -11),
  ];
}
