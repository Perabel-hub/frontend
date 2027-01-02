import { chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** A snowstorm, crystals that grow, deep cracks inside the ice, and short clear tones of glass. Scale: e f sharp g b c sharp. */
export const chinroutou: Cue[] = [
  [0, "river", -4, { bus: "tile" }], [0.35, "frost", -10], [1.2, "frost", -9, { pan: 0.3 }], [1.7, "rush", -11], [2.25, "gale", -7], [2.4, "wind/50", -11], [3.1, "rumble", -14, { hall: 0.3 }],
  [4.35, "cloud", -10], [4.5, "air", -9, { long: 5 }], [4.75, "icebreak", -13, { pan: -0.5, hall: 0.6 }], [5.1, "drop", -15, { hall: 0.7, pan: 0.4 }], [5.45, "icebreak", -12, { pan: 0.45, hall: 0.6, rate: 0.9 }], [5.6, "gather", -9], [6.1, "crack", -11, { hall: 0.5 }], [6.35, "crack", -9, { hall: 0.5, pan: 0.2 }],
  [6.7, "icebreak", 0, { hall: 0.6 }], [6.7, "thud/56", -5, { hall: 0.6 }], [6.85, "frost", -11], [7.2, "dust", -11, { hall: 0.5 }], [7.6, "drop", -17, { hall: 0.7 }],
  ...chord("strings", "E2 B2", 1.9, -12), ...chord("strings", "E3 G3 B3", 3.0, -13), ...line("crystal", "B5 G5 F#5 E5 . B5 C#6", 2.6, 0.42, -16, { hall: 0.6 }), ...chord("choir", "E4 B4", 4.3, -14), ...line("piano", "E5 . B4 F#5 . G5", 4.55, 0.34, -13, { hall: 0.5 }), ...chord("swell", "C4 G4", 4.2, -13),
  ...chord("strings", "E3 B3 E4 G4", 6.72, -9), ...chord("choir", "E4 G4 B4", 6.8, -11), ...line("crystal", "E5 B5 F#5 G5 E6", 7.05, 0.19, -13, { hall: 0.6 }), ...line("piano", "E4 B4 E5 G5 B5", 7.95, 0.11, -11, { hall: 0.5 }), ...chord("bell", "E3", 7.98, -13),
];
