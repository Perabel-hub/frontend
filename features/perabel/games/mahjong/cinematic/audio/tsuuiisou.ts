import { chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** A brush on paper, ink that spreads, fibres that move, and the weight of the seal. The flute and the lute leave much air. Scale: d e flat g a b flat. */
export const tsuuiisou: Cue[] = [
  [0, "river", -4, { bus: "tile" }], [0.6, "ink", -15], [1.3, "paper", -13], [2.0, "paper", -10], [2.1, "air", -8, { long: 7 }],
  ...Array.from({ length: 7 }, (_, i): Cue[] => { const at = 2.5 + i * 0.43, pan = (i - 3) * 0.17; return [[at, "brush", -8, { pan }], [at + 0.2, "brush", -11, { pan: pan + 0.1, rate: 1.06 }], [at + 0.37, `jade/${[74, 75, 79, 81, 82, 86, 87][i]}`, -17, { hall: 0.5, pan }], [at + 0.3, "ink", -21, { pan, long: 0.6 }]]; }).flat(),
  [5.6, "paper", -13], [5.75, "gather", -7], [6.72, "seal", 1, { hall: 0.5 }], [6.73, "taiko/46", -6, { hall: 0.6 }], [6.8, "paper", -10], [6.85, "ink", -11], [7.2, "paper", -14], [7.25, "dust", -13, { hall: 0.4 }], [7.95, "brush", -8, { pan: -0.2 }], [8.15, "brush", -9, { pan: 0.2 }],
  ...chord("strings", "D2 A2", 1.8, -14), ...line("flute", "D4 Eb4 G4 A4 Bb4", 2.45, 0.78, -12, { hall: 0.6, long: 0.95 }), ...line("lute", "D3 . . A3 . G3 . . D3 . A3", 2.5, 0.33, -12), ...chord("tremble", "D3 A3", 4.6, -16),
  ...chord("strings", "G2 D3 G3 Bb3", 6.74, -10), ...chord("horn", "G2 D3", 6.74, -9), ...line("lute", "G4 Bb4 D5", 7.9, 0.14, -10), ...line("flute", "D5", 8.05, 1, -15, { hall: 0.7 }), ...chord("bell", "G3", 7.98, -13),
];
