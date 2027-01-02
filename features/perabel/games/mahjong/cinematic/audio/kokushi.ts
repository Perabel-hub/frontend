import { again, chord, line, type Cue } from "@/features/perabel/games/mahjong/sound/cue";

/** Far drums, plates of armour that shift, a blade that leaves its sheath, and a cut that is heavy but never sharp. Scale: d e f a b flat. */
export const kokushi: Cue[] = [
  [0, "river", -3, { bus: "tile" }], [0.2, "gather", -17], [0.5, "rumble", -19, { hall: 0.3 }],
  ...again(13, 0.45, 0.135, "wall", -15, (i) => ({ pan: Math.sin(i * 0.9) * 0.7, room: 0.4, db: i * 0.4 })),
  [1.9, "rush", -9], [2.25, "taiko/50", -8, { hall: 0.6 }], [2.3, "gale", -16], [3.25, "taiko/50", -9, { hall: 0.6 }], [3.5, "taiko/58", -14, { hall: 0.5 }], [4.25, "taiko/50", -7, { hall: 0.6 }],
  [2.9, "armour", -9, { hall: 0.3, pan: -0.2 }], [3.7, "cloth", -12, { pan: 0.3 }], [4.05, "armour", -8, { hall: 0.3, pan: 0.25 }], [5.0, "armour", -10, { hall: 0.3 }], [5.35, "cloth", -9], [4.35, "unsheathe", -7, { hall: 0.35 }],
  ...again(5, 5.25, 0.25, "taiko/64", -15, (i) => ({ db: i * 1.7, hall: 0.4 })), [5.2, "gather", -7],
  [6.45, "slash", 0, { hall: 0.55 }], [6.62, "taiko/46", -3, { hall: 0.7 }], [6.75, "fire", -15], [6.9, "dust", -14, { hall: 0.3 }], [7.75, "brush", -9], [7.95, "taiko/54", -8, { hall: 0.6 }], [8.1, "ink", -14],
  ...chord("strings", "D2 A2", 1.6, -11), ...chord("tremble", "D3 F3", 3.1, -13), ...line("flute", "A4 Bb4 A4 F4", 2.7, 0.75, -15, { hall: 0.6, long: 0.7 }), ...chord("horn", "D3 A3", 4.3, -11), ...chord("swell", "Bb3 D4 F4", 4.25, -11),
  ...chord("horn", "D2 A2 D3", 6.64, -6), ...chord("choir", "D4 F4 A4", 6.7, -13), ...line("koto", "D4 A4 Bb4 D5", 7.95, 0.16, -10), ...chord("strings", "D3 A3 D4 E4", 7.3, -12), ...chord("bell", "D3", 7.98, -12),
];
