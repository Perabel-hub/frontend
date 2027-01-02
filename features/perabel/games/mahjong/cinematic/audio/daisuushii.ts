import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** Dragon, bird, tiger and tortoise are heard one after another, each where it is seen and never together. Scale: d e f sharp g a c. */
export const daisuushii: Cue[] = [
  [0, "river", -4, { bus: "tile" }], [0.35, "grind", -18], [0.5, "bell/62", -13, { hall: 0.5 }], [0.8, "ripple", -19], [1.4, "gather", -9],
  [2.15, "cloud", -8, { pan: 0.3 }], [2.3, "wave", -15], [2.4, "roar/36", -9, { pan: 0.35, hall: 0.55 }],
  [3.35, "flare", -6], [3.45, "wing", -9], [3.62, "call/69", -12, { pan: 0.1, hall: 0.6 }], [3.9, "wing", -11, { pan: 0.2 }], [3.5, "fire", -16, { long: 1 }],
  [4.45, "rush", -10, { pan: -0.3 }], ...again(3, 4.55, 0.27, "thud/66", -13, (i) => ({ pan: -0.5 + i * 0.3, db: i })), [4.85, "growl/40", -8, { pan: -0.2, hall: 0.45 }], [4.5, "wind/56", -16, { long: 1.2 }],
  [5.5, "wave", -6], [5.65, "roar/29", -10, { hall: 0.5 }], [5.9, "ripple", -14], [5.95, "gather", -7],
  [6.55, "grind", -14], [7.05, "thud/50", -3, { hall: 0.6 }], [7.05, "taiko/46", -3, { hall: 0.6 }], [7.1, "dust", -12, { hall: 0.4 }], [7.2, "cloud", -7], [7.95, "taiko/54", -9, { hall: 0.6 }],
  ...chord("strings", "D2 A2", 0.9, -13), ...chord("horn", "D3 A3", 2.2, -9), ...line("koto", "A3 D4 E4 F#4", 2.3, 0.2, -12), ...chord("horn", "G3 B3", 3.4, -10), ...line("flute", "B4 D5", 3.45, 0.5, -14, { hall: 0.5, long: 0.5 }), ...chord("horn", "A2 E3", 4.5, -9), ...again(4, 4.5, 0.25, "tap/60", -12, () => ({ hall: 0.3 })), ...chord("horn", "C3 G3", 5.55, -9), ...chord("tremble", "A2", 5.5, -12), ...chord("swell", "A3 C4 E4", 4.55, -10), ...again(5, 6.1, 0.18, "taiko/62", -13, (i) => ({ db: i * 1.8, hall: 0.4 })),
  ...chord("horn", "D2 D3 F#3 A3", 7.07, -5), ...chord("choir", "D4 F#4 A4", 7.1, -9), ...chord("strings", "D3 A3 D4 F#4", 7.08, -8), ...line("koto", "D4 F#4 A4 D5 E5", 7.95, 0.12, -11), ...chord("bell", "D3 A3", 7.98, -10),
];
