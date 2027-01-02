import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** The ground hums, grains of stone fall, rocks grind past each other, and the dragon answers low and short. Scale: c d e flat g a flat, e at the end. */
export const chiihou: Cue[] = [
  [0, "river", -4, { bus: "tile" }], [0.4, "rumble", -10, { hall: 0.3 }], ...again(6, 0.6, 0.22, "wall", -19, (i) => ({ bus: "tile", pan: Math.sin(i * 2) * 0.5 })), [1.2, "crack", -10, { pan: -0.3, hall: 0.3 }], [1.75, "crack", -7, { pan: 0.3, hall: 0.3 }], [2.0, "gravel", -12],
  [2.3, "wind/46", -14], [2.8, "rumble", -7, { hall: 0.3 }], [3.35, "thud/48", -3, { hall: 0.5 }], [3.37, "crack", -6, { hall: 0.4 }], [3.5, "gravel", -9], [3.75, "roar/29", -8, { hall: 0.5, long: 1.6 }], [4.3, "grind", -12, { pan: -0.4, hall: 0.3 }], [5.0, "gravel", -13, { pan: 0.4 }], [5.3, "grind", -12, { pan: 0.4, hall: 0.3 }], [5.8, "gather", -6],
  [6.7, "roar/31", -3, { hall: 0.5, long: 1.7 }], [6.7, "taiko/46", -4, { hall: 0.6 }], [6.75, "flare", -9], [6.9, "gravel", -12], [7.2, "dust", -14, { hall: 0.4 }], [7.9, "thud/58", -7, { hall: 0.5 }], [7.95, "grind", -17],
  ...chord("strings", "C2 G2", 1.5, -12), ...chord("tremble", "C3", 2.4, -13), ...chord("horn", "C3 G3", 3.37, -8), ...again(5, 4.3, 0.42, "taiko/60", -14, (i) => ({ db: i, hall: 0.4 })), ...chord("horn", "Ab2 Eb3", 4.7, -10), ...line("flute", "G4 Ab4 G4 Eb4", 4.0, 0.55, -18, { hall: 0.6, long: 0.6 }), ...chord("swell", "G3 D4", 4.3, -10),
  ...chord("horn", "C2 C3 E3 G3", 6.72, -5), ...chord("choir", "C4 E4 G4", 6.8, -10), ...chord("strings", "C3 G3 C4", 6.72, -8), ...line("koto", "C4 E4 G4 C5", 7.95, 0.16, -11), ...chord("bell", "C3 G3", 7.98, -10),
];
