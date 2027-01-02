import { chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** Silence first. Then soft clouds, slow wings, and one warm and wide chord. Nothing bursts here. Scale: c d e g a. */
export const tenhou: Cue[] = [
  [0, "hand", -8, { bus: "tile" }], [1.28, "rin/79", -14, { hall: 0.7 }], [1.3, "dust", -19, { hall: 0.5 }], [1.5, "petal", -17], [2.0, "cloud", -11], [2.5, "wind/62", -16], [3.4, "cloud", -14, { pan: 0.4 }],
  ...[3.3, 4.15, 5.05, 6.0].map((at, i): Cue => [at, "wing", -14 + i, { pan: [0.5, 0.25, -0.1, 0][i], hall: 0.2 }]), [4.0, "call/71", -17, { pan: 0.3, hall: 0.8 }], [5.2, "sort", -14, { bus: "tile", room: 0.4 }], [5.9, "sort", -13, { bus: "tile", room: 0.4 }], [6.66, "wing", -7], [6.7, "cloud", -6], [6.9, "dust", -14, { hall: 0.6 }],
  ...line("piano", "G4", 1.3, 1, -15, { hall: 0.6 }), ...line("piano", "C4+G4 . E5 . D5 . G4 . A4+E5 . G5 . E5", 2.55, 0.34, -12, { hall: 0.5, grow: 2 }), ...chord("strings", "C3 G3 E4", 2.3, -14), ...chord("strings", "F2 C3 A3", 4.0, -12), ...chord("choir", "A4 C5", 4.2, -17), ...chord("strings", "G2 D3 B3", 5.3, -11), ...chord("swell", "G4 D5", 4.35, -12),
  ...chord("strings", "C2 C3 G3 E4", 6.7, -7), ...chord("choir", "C4 E4 G4 C5", 6.74, -8), ...chord("horn", "C3 G3", 6.75, -11), ...chord("bell", "C4", 6.72, -13), ...line("koto", "C4 E4 G4 A4 C5 E5 G5", 7.85, 0.12, -13), ...line("piano", "C5+E5 G5 C6", 8.0, 0.22, -11, { hall: 0.6 }), ...chord("rin", "C5", 8.1, -14, { hall: 0.6 }),
];
