import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** A breeze, leaves, small bells in the wind, birds from far away, and soft strings. Scale: g a b d e. */
export const shousuushii: Cue[] = [
  [0, "river", -4, { bus: "tile" }], ...again(3, 0.35, 0.28, "hand", -8, (i) => ({ bus: "tile", pan: [-0.4, 0, 0.4][i] })), [0.8, "wind/66", -14], [1.8, "petal", -11, { pan: -0.3 }], [2.2, "leaves", -14], [2.3, "birds", -13, { hall: 0.5 }],
  [3.0, "petal", -12, { pan: -0.5 }], [3.4, "leaves", -13, { pan: -0.2 }], [3.9, "petal", -12, { pan: 0.2 }], [4.3, "leaves", -11, { pan: 0.3 }], [5.0, "wind/50", -9, { pan: 0.5 }], [5.1, "frost", -18, { pan: 0.5 }], [5.3, "birds", -20, { hall: 0.7 }],
  ...[[2.45, 86], [2.9, 83], [3.75, 79], [4.6, 81], [5.45, 86]].map(([at, tone], i): Cue => [at, `jade/${tone}`, -15, { hall: 0.5, pan: Math.sin(i * 2) * 0.5 }]),
  [5.9, "gale", -12], [6.1, "gather", -8], [6.95, "cloud", -6], [6.95, "petal", -6], [7, "leaves", -12], [7.1, "block/60", -13, { hall: 0.5 }], [7.2, "birds", -15, { hall: 0.5 }],
  ...line("koto", "D4 G4 A4 B4 D5 . B4 A4 G4 . A4 B4", 2.3, 0.28, -11), ...chord("strings", "G2 D3 B3", 1.9, -13), ...chord("strings", "E3 G3 B3", 3.9, -13), ...chord("strings", "C3 E3 G3", 5.2, -12), ...line("flute", "B4 D5 E5 D5", 3.5, 0.72, -15, { hall: 0.6, long: 0.75 }), ...chord("swell", "D4 A4", 4.5, -11),
  ...chord("strings", "G2 D3 G3 B3", 6.95, -8), ...line("flute", "G5 E5 D5 B4", 7.0, 0.42, -14, { hall: 0.6, long: 0.5 }), ...line("koto", "G4 B4 D5 E5 G5 B5", 7.9, 0.11, -10), ...chord("choir", "G4 D5", 7.6, -17), ...chord("rin", "G5", 8, -15, { hall: 0.6 }),
];
