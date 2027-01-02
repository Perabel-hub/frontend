import { chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** Drops and ripples, petals that open, warm bells and the air of a wide lake. Nine flowers climb nine steps. Scale: f g a c d. */
export const chuuren: Cue[] = [
  [0, "river", -4, { bus: "tile" }], [0.5, "drop", -10, { hall: 0.6 }], [0.9, "ripple", -14], [1.25, "drop", -12, { hall: 0.6, pan: -0.4 }], [1.7, "wave", -13], [2.3, "ripple", -12], [2.4, "wind/56", -17], [4.6, "ripple", -14],
  ...Array.from({ length: 9 }, (_, i): Cue[] => { const at = 3.15 + i * 0.3, pan = (i - 4) * 0.15; return [[at, "petal", -13, { pan }], [at + 0.06, `rin/${[65, 67, 69, 72, 74, 77, 79, 81, 84][i]}`, -13 + i * 0.3, { hall: 0.5, pan }], ...(i % 3 ? [] : [[at + 0.2, "drop", -16, { hall: 0.6, pan: -pan }] as const])]; }).flat(),
  [5.9, "gather", -10], [6.95, "petal", -5], [7, "cloud", -7], [7.02, "wave", -12], [7.1, "dust", -12, { hall: 0.5 }],
  ...chord("strings", "F2 C3 A3", 2.1, -13), ...chord("choir", "F4 C5", 3.0, -17), ...chord("strings", "Bb2 F3 D4", 4.1, -12), ...line("koto", "F4 A4 C5 D5 C5 A4 G4 A4", 3.2, 0.42, -13), ...chord("swell", "C4 G4 D5", 4.5, -11), ...chord("choir", "G4 D5", 5.0, -15),
  ...chord("strings", "F2 C3 F3 A3", 7.0, -8), ...chord("choir", "F4 A4 C5", 7.02, -9), ...chord("bell", "F3 C4", 7.02, -8, { hall: 0.6 }), ...line("koto", "F4 A4 C5 D5 F5 A5 C6", 7.15, 0.1, -12), ...line("piano", "F4 C5 G5 A5", 7.95, 0.14, -11, { hall: 0.5 }), ...chord("rin", "F5", 8.05, -13, { hall: 0.6 }),
];
