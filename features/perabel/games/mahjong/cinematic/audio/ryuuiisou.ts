import { chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** Stalks that knock against each other, wind in a wood, single drops, and the ring of jade. Scale: a b c sharp e f sharp. */
export const ryuuiisou: Cue[] = [
  [0, "river", -4, { bus: "tile" }], [0.3, "leaves", -16], [0.7, "petal", -14], [1.1, "drop", -13, { hall: 0.5, pan: 0.3 }], [1.6, "rush", -13], [2.3, "wind/66", -12], [2.4, "leaves", -12],
  ...[[2.5, 54], [2.95, 66], [3.3, 60], [3.95, 72], [4.35, 56], [5.2, 63], [5.95, 69]].map(([at, size], i): Cue => [at, `bamboo/${size}`, -11, { pan: Math.sin(i * 2.3) * 0.6, hall: 0.35 }]), [3.05, "drop", -14, { hall: 0.6, pan: -0.4 }], [4.1, "drop", -15, { hall: 0.6, pan: 0.5 }], [4.7, "drop", -16, { hall: 0.6 }], [3.2, "birds", -18, { hall: 0.6 }],
  [4.9, "dust", -13, { hall: 0.5 }], [5.6, "gather", -11], [5.7, "dust", -12, { hall: 0.5 }], [6.68, "wing", -3], [6.72, "cloud", -6], [6.75, "leaves", -8], [6.95, "call/73", -14, { hall: 0.7 }], [7.3, "wing", -8], [7.9, "leaves", -14],
  ...line("koto", "A3 E4 F#4 A4 B4 . C#5 B4 . A4 F#4 E4", 2.35, 0.27, -12), ...chord("strings", "A2 E3 C#4", 2.1, -14), ...line("flute", "E5 F#5 C#5 B4", 3.1, 0.8, -15, { hall: 0.6, long: 0.85 }), ...chord("strings", "F#2 C#3 A3", 4.3, -13), ...line("jade", "A5 C#6 E6 F#6 A5 C#6 E6", 4.95, 0.2, -16, { hall: 0.5 }), ...chord("swell", "E4 B4", 4.25, -12),
  ...chord("strings", "A2 E3 A3 C#4", 6.72, -8), ...chord("choir", "A4 E5", 6.85, -15), ...line("jade", "E6 C#6 B5 A5", 7.1, 0.17, -13, { hall: 0.6 }), ...line("koto", "A4 B4 C#5 E5 F#5 A5", 7.9, 0.11, -10), ...chord("rin", "A4 E5", 8, -12, { hall: 0.6 }),
];
