import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** White is wind, green is deep water, red is a fire that is held back. Their three voices become a single deep one. Scale: d e g a b. */
export const daisangen: Cue[] = [
  [0.05, "river", -6, { bus: "tile", pan: -0.3 }], [0.35, "river", -6, { bus: "tile", pan: 0.3 }], [0.72, "heavy", -3, { bus: "tile" }], [0.9, "cloud", -14, { pan: -0.4 }], [1.15, "ripple", -17, { pan: 0 }], [1.3, "fire", -17, { pan: 0.4, long: 2 }],
  [1.55, "rush", -8], [2.1, "wind", -12], [2.35, "cloud", -8, { pan: -0.5 }], [2.6, "roar/38", -15, { pan: -0.5, hall: 0.6 }], [3.3, "wave", -12, { pan: 0.4 }], [3.55, "roar/34", -14, { pan: 0.45, hall: 0.6 }], [4.2, "flare", -9, { pan: 0.1 }], [4.45, "roar/30", -12, { hall: 0.6 }], [4.3, "fire", -14],
  [5.1, "gather", -6], [5.3, "rush", -9, { pan: -0.4 }], [5.75, "rush", -9, { pan: 0.4 }], [6.0, "crystal/74", -14, { hall: 0.5 }],
  [6.72, "roar/33", -3, { hall: 0.55 }], [6.75, "roar/28", -4, { hall: 0.5 }], [6.75, "thud/50", -4, { hall: 0.6 }], [6.78, "taiko/48", -3, { hall: 0.6 }], [7.05, "cloud", -5], [7.1, "gale", -14], [7.3, "dust", -12, { hall: 0.4 }], [7.95, "taiko/54", -9, { hall: 0.6 }],
  ...chord("strings", "D2 D3 A3", 0.9, -13), ...line("koto", "D4 E4 G4 A4 B4 D5", 2.25, 0.17, -11), ...chord("strings", "G2 D3 B3", 3.2, -11), ...line("flute", "A4 B4 D5", 3.0, 0.8, -15, { hall: 0.6, long: 0.8 }), ...chord("horn", "D3 A3", 4.35, -11), ...again(6, 5.2, 0.24, "taiko/62", -15, (i) => ({ db: i * 1.6, hall: 0.4 })), ...chord("swell", "A3 D4 E4", 4.3, -9),
  ...chord("horn", "D3 G3 B3", 6.78, -6), ...chord("choir", "D4 G4 B4", 6.85, -10), ...chord("strings", "G2 D3 G3 B3", 6.8, -8), ...line("koto", "D4 G4 A4 B4 D5 G5", 7.9, 0.12, -10), ...chord("bell", "G3", 7.95, -10), ...chord("choir", "D4 A4", 8.1, -15),
];
