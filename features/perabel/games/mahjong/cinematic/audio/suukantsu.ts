import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** Stone on stone, heavy locks, four blows that grow, silence before the last of them, and the echo of a wide space. Scale: d e f g a b flat, and f sharp at the end. */
export const suukantsu: Cue[] = [
  [0, "heavy", -4, { bus: "tile" }], ...again(3, 0.45, 0.3, "heavy", -6, (i) => ({ bus: "tile", pan: [-0.4, 0.4, 0][i], db: i })), [1.5, "rumble", -13, { hall: 0.3 }],
  ...[2.55, 3.65, 4.7].flatMap((at, i): Cue[] => [[at - 0.3, "lock", -10 + i * 1.5, { hall: 0.45 }], [at, "grind", -11 + i * 1.5, { hall: 0.3 }], [at + 0.06, `taiko/${[62, 57, 52][i]}`, -10 + i * 2.5, { hall: 0.5 + i * 0.1 }], [at + 0.15, "gravel", -19 + i * 2, { pan: i % 2 ? 0.4 : -0.4 }]]), [3.75, "dust", -16, { hall: 0.4 }], [4.75, "rumble", -9, { hall: 0.4, long: 0.7 }],
  [5.72, "lock", -5, { hall: 0.7 }], [5.95, "grind", -6, { hall: 0.5 }], [6.02, "taiko/46", -2, { hall: 0.8 }], [6.1, "thud/48", -3, { hall: 0.7 }], [6.15, "gather", -6], [7.1, "cloud", -3], [7.1, "thud/54", -5, { hall: 0.7 }], [7.15, "dust", -11, { hall: 0.5 }], [7.3, "gravel", -15, { hall: 0.3 }], [7.95, "lock", -8, { hall: 0.6, rate: 0.84 }],
  ...chord("strings", "D2 A2", 1.7, -13), ...chord("tremble", "D3", 2.6, -14), ...chord("horn", "D3 F3", 2.6, -13), ...chord("tremble", "E3", 3.7, -12), ...chord("horn", "E3 G3", 3.7, -11, { long: 0.9 }), ...chord("horn", "G3 Bb3", 4.75, -9, { long: 0.6 }), ...chord("horn", "A2 E3 A3", 6.04, -7, { long: 0.9 }),
  ...chord("horn", "D2 D3 F#3 A3", 7.1, -5), ...chord("choir", "D4 F#4 A4", 7.12, -8), ...chord("strings", "D3 A3 D4", 7.1, -8), ...chord("bell", "D3 A3", 7.98, -9), ...line("koto", "D4 A4 D5", 7.98, 0.16, -11),
];
