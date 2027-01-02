import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** Low air, stone that opens, grains that fall, and four calm tones, one for each pair of eyes. Scale: d e flat g a b flat. */
export const suuankou: Cue[] = [
  [0, "river", -4, { bus: "tile" }], ...again(4, 0.62, 0.36, "lock", -17, (i) => ({ pan: [-0.6, -0.2, 0.2, 0.6][i], rate: 0.9 - i * 0.05 })), [1.8, "air", -6, { long: 7 }], [2.0, "rumble", -14, { hall: 0.3 }],
  ...[3.55, 4.25, 4.9, 5.5].flatMap((at, i): Cue[] => [[at - 0.14, "crack", -11, { pan: [-0.6, -0.25, 0.25, 0.6][i], hall: 0.4 }], [at + 0.1, "gravel", -19, { pan: [-0.6, -0.25, 0.25, 0.6][i] }], [at, `bell/${[50, 51, 55, 57][i]}`, -9 + i, { hall: 0.6, pan: [-0.5, -0.2, 0.2, 0.5][i] }]]),
  [5.95, "grind", -9, { hall: 0.3 }], [6.05, "gather", -4], [6.85, "thud/48", -1, { hall: 0.6 }], [6.87, "taiko/44", -4, { hall: 0.7 }], [6.9, "crack", -6, { hall: 0.5 }], [6.95, "cloud", -7], [7.3, "gravel", -14, { hall: 0.3 }], [7.95, "taiko/50", -10, { hall: 0.6 }], [8, "ink", -13],
  ...chord("strings", "D2 A2", 2.1, -12), ...chord("tremble", "D3", 3.4, -15), ...chord("tremble", "Eb3", 4.6, -14), ...line("flute", "D4 Eb4 D4", 3.9, 0.95, -19, { hall: 0.7 }), ...chord("choir", "D4 G4", 4.7, -17),
  ...chord("horn", "D2 G2 D3", 6.88, -7), ...chord("choir", "D4 G4 Bb4", 7.0, -12), ...chord("strings", "G2 D3 Bb3", 7.1, -11), ...line("koto", "D4 Eb4 G4 A4", 7.95, 0.2, -11), ...chord("bell", "D3 A3", 8, -11),
];
