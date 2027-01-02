import { YAKU } from "@/features/perabel/games/mahjong/yaku";
import { again, chord, line, note, type Cue } from "@/features/perabel/games/mahjong/sound/cue";
import { filmCues, filmNames } from "@/features/perabel/games/mahjong/cinematic/audio/films";
import { BEATS, TIMES } from "@/features/perabel/games/mahjong/timeline";

const tile = (at: number, name: string, db: number, pan = 0, how = {}): Cue => [at, name, db, { bus: "tile", pan, room: 0.25, ...how }];
/** What each yaku adds to its own two tones, so that nobody has to read to know that it was another one. */
const COLOURS: Record<string, Cue[]> = {
  riichi: [[0.02, "stick", -13, { bus: "tile" }]], doubleRiichi: [[0.02, "stick", -13, { bus: "tile" }], [0.2, "stick", -14, { bus: "tile", pan: 0.3 }]], ippatsu: [[0.06, "rush", -16], [0.3, "tap/66", -11]], tsumo: [[0.05, "flip", -10, { bus: "tile" }]], tanyao: [[0.1, "bamboo/63", -14]], pinfu: [[0.1, "ripple", -19, { long: 0.8 }]],
  iipeikou: [tile(0.1, "wall", -12, -0.3), tile(0.28, "wall", -12, 0.3)], ryanpeikou: [0, 1, 2, 3].map((i) => tile(0.08 + i * 0.12, "wall", -12, i % 2 ? 0.3 : -0.3)), haku: [[0.05, "brush", -13]], hatsu: [[0.05, "brush", -13], [0.2, "bamboo/60", -15]], chun: [[0.05, "brush", -13], [0.25, "flare", -19]], seatWind: [[0, "rush", -16]], roundWind: [[0, "rush", -15]],
  sanshoku: line("koto", "D4 G4 A4", 0.05, 0.12, -12), sanshokuDoukou: [0, 1, 2].map((i): Cue => [0.06 + i * 0.13, `tap/${58 + i * 4}`, -12, { pan: (i - 1) * 0.3 }]), ittsu: line("koto", "D4 E4 G4 A4 B4 D5 E5 G5 A5", 0.02, 0.055, -14), chiitoitsu: [0, 1, 2, 3, 4, 5, 6].map((i) => tile(0.04 + i * 0.07, "wall", -14, (i - 3) * 0.12)),
  toitoi: [0, 1, 2, 3].map((i) => tile(0.05 + i * 0.12, "heavy", -12 + i, (i - 1.5) * 0.2)), sanankou: [0, 1, 2].map((i): Cue => [0.06 + i * 0.14, `block/${52 + i * 3}`, -12]), sankantsu: [0, 1, 2].map((i) => tile(0.06 + i * 0.16, "heavy", -9 + i, (i - 1) * 0.3)), chanta: [[0.05, "jade/79", -15], [0.25, "jade/86", -16]], junchan: [[0.05, "jade/81", -14], [0.25, "jade/88", -16]],
  honroutou: [[0.05, "crack", -16], [0.1, "bell/57", -15]], honitsu: [[0.03, "brush", -12], [0.2, "ink", -18, { long: 0.7 }]], chinitsu: [[0, "wave", -13, { long: 1 }], ...line("koto", "D4 G4 B4 D5", 0.2, 0.08, -11)], shousangen: [[0, "roar/38", -19, { long: 0.9, hall: 0.4 }], ...chord("horn", "D3 A3", 0.05, -15, { long: 0.8 })], rinshan: [tile(0.02, "flip", -10), [0.3, "dust", -17]],
  chankan: [[0, "rush", -12], tile(0.24, "heavy", -8)], haitei: [[0, "wave", -16, { long: 0.9 }], [0.3, "drop", -13, { hall: 0.5 }]], houtei: [[0, "ripple", -16, { long: 0.9 }], [0.3, "drop", -13, { hall: 0.5 }]],
};
const CLIMB = ["D4 G4", "E4 A4", "G4 B4", "A4 D5", "B4 E5", "D5 G5", "E5 A5", "G5 B5"].map((two) => two.split(" ").map(note));
/** A yaku is laid down: wood, a soft stroke of the brush, and two tones of the string. Each further one begins a step higher. */
export function yakuCues(name: string, han: number, index: number): Cue[] {
  const [low, high] = CLIMB[Math.min(CLIMB.length - 1, index)], base: Cue[] = [[0, "petal", -19], [0.04, "block/58", -12, { room: 0.3 }], [0.06, `koto/${low}`, -9, { hall: 0.3, pan: -0.1 }], [0.2, `koto/${high}`, -10, { hall: 0.35, pan: 0.15 }]];
  if (name === "dora" || name === "ura" || name === "red") return [...base.slice(0, 2), ...again(Math.min(13, han), 0.06, Math.min(0.13, 0.7 / Math.max(1, han)), "", 0).map(([at], i): Cue => [at, `${name === "red" ? "rin" : name === "ura" ? "jade" : "koto"}/${CLIMB[Math.min(7, index + (i >> 1))][i % 2]}`, -11 + i * 0.3, { hall: 0.35, pan: Math.sin(i * 2) * 0.3 }]), ...again(Math.min(5, han), 0.06, 0.12, "wall", -16, () => ({ bus: "tile" }))];
  return [...base, ...(COLOURS[name] ?? []), ...(han >= 3 ? [[0.05, "tap/56", -10, { hall: 0.3 }] as const] : [])];
}
/** How the size of a hand is told. The larger it is, the more of the room answers. */
const TIERS: Record<string, Cue[]> = {
  "": [[0, "sticks", -10, { bus: "tile" }], [0.2, "block/56", -9], ...line("koto", "D4 A4 D5", 0.3, 0.13, -9)],
  만관: [[0.02, "rush", -12], [0.35, "taiko/58", -7, { hall: 0.5 }], [0.36, "seal", -9], ...chord("strings", "D3 A3 D4", 0.35, -12, { long: 2 }), ...line("koto", "D4 G4 A4 D5", 0.4, 0.11, -9), ...chord("bell", "D4", 1.1, -15)],
  하네만: [[0, "gather", -12], [0.9, "wing", -9], [1.1, "taiko/55", -5, { hall: 0.5 }], [1.1, "cloud", -10], ...chord("strings", "G2 D3 B3", 0.2, -12, { long: 2.8 }), ...chord("horn", "D3 G3", 1.12, -9), ...line("koto", "D4 G4 A4 B4 D5 G5", 1.15, 0.1, -9), ...line("flute", "D5", 1.5, 1, -17), ...chord("bell", "G3", 2, -14)],
  배만: [[0, "gather", -9], [0.3, "gale", -16, { long: 2 }], [1.1, "roar/34", -10, { hall: 0.5, long: 1.6 }], ...again(4, 0.3, 0.22, "taiko/62", -13, (i) => ({ db: i * 1.6 })), [1.35, "taiko/50", -3, { hall: 0.6 }], [1.35, "thud/60", -7, { hall: 0.5 }], ...chord("strings", "D2 A2 D3", 0.2, -11), ...chord("horn", "D3 A3 D4", 1.37, -7), ...chord("choir", "D4 G4 A4", 1.4, -13), ...line("koto", "D4 E4 G4 A4 B4 D5 E5", 1.45, 0.1, -10), ...chord("bell", "D3 A3", 2.5, -12)],
  삼배만: [[0, "rumble", -12, { long: 2.5 }], [0.4, "gather", -8], [1.2, "gather", -6], ...again(7, 0.5, 0.2, "taiko/62", -14, (i) => ({ db: i * 1.4, hall: 0.3 })), [2, "thud/50", -3, { hall: 0.6 }], [2, "taiko/46", -3, { hall: 0.6 }], [2.05, "flare", -10], [2.3, "dust", -13, { hall: 0.4 }], ...chord("strings", "D2 A2 F3", 0.3, -10), ...chord("tremble", "D3", 0.2, -12), ...chord("horn", "D2 A2 D3 F#3", 2.02, -5), ...chord("choir", "D4 F#4 A4", 2.05, -9), ...line("koto", "D4 F#4 A4 D5 E5 A5", 2.15, 0.12, -10), ...chord("bell", "D3 A3", 3.2, -11)],
  역만: [[0.1, "rush", -10], [0.4, "taiko/48", -4, { hall: 0.6 }], [0.4, "seal", -6, { hall: 0.4 }], ...chord("horn", "D3 F#3 A3", 0.42, -9, { long: 2 }), ...chord("strings", "D3 A3 D4 F#4", 0.4, -10, { long: 2.4 }), ...line("koto", "D4 F#4 A4 D5", 0.5, 0.12, -9), ...chord("bell", "D3 A3", 0.9, -11)],
};
const { chi, pon, kan, riichi, ron, tsumo } = BEATS, sides = [-0.14, 0, 0.14, 0.05];
const quad = (weight: number): Cue[] => [[0, "pull", -10, { bus: "tile" }], ...kan.slice(0, 3).map((at, i) => tile(at, "river", -5, sides[i])), [0.55, "gather", -17], tile(kan[3], "heavy", 2), [kan[3], `taiko/${weight}`, -8, { hall: 0.35 }], [kan[3] + 0.02, "gravel", -24, { long: 0.5 }], ...chord("horn", "D3 A3", kan[3] + 0.02, -17, { long: 0.9 })];
/** Everything that is heard on the table and after a hand, by its name. */
export const SCORES = {
  start: [[0, "bell/62", -14, { hall: 0.5 }], [0.3, "tap/60", -9, { hall: 0.3 }], [0.62, "taiko/56", -8, { hall: 0.45 }], ...line("koto", "D4 A4 B4 D5", 0.65, 0.17, -10)],
  round: [[0.25, "block/60", -9], [0.5, "tap/58", -9, { hall: 0.3 }], ...line("koto", "A4 D5", 0.55, 0.16, -11)],
  south: [[0.2, "wind/50", -17, { long: 1.6 }], [0.4, "bell/57", -12, { hall: 0.5 }], ...line("koto", "D5 B4 A4 E4", 0.7, 0.2, -11)],
  shuffle: [[0.55, "shuffle", -6, { bus: "tile", room: 0.3 }], [1.0, "dice", -10, { bus: "tile", room: 0.25 }]],
  deal: [...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => tile(1.25 + i * 0.14, "stack", i % 4 ? -13 : -8, [0, 0.45, 0, -0.45][i % 4])), tile(2.42, "sort", -7)],
  pickUp: [tile(0, "pull", -14), tile(BEATS.draw - 0.06, "hand", -11)],
  ownPickUp: [tile(0, "pull", -9, 0.15), tile(BEATS.draw, "hand", -5, 0.1)],
  discard: [tile(0.02, "pull", -17), tile(BEATS.discard, "river", 0)],
  drawnDiscard: [tile(BEATS.drawnDiscard, "river", -3, 0, { soft: 5200 })],
  sort: [tile(0.05, "sort", -12)], choose: [[0, "hand", -6, { bus: "ui" }]],
  ownTurn: [[0.05, "ready", -5, { bus: "ui", room: 0.3 }]],
  lastTile: [tile(0, "pull", -9), tile(0.28, "river", -4), ...chord("bell", "D4", 0.3, -17)],
  heart: [[0, "heart", -12]],
  ready: [...line("koto", "A4 D5 E5", 0.06, 0.1, -12), [0.3, "jade/86", -19, { hall: 0.4 }]],
  furiten: [...line("koto", "Eb4 D4", 0, 0.16, -11)],
  dora: [tile(BEATS.dora - 0.235, "flip", -3), ...chord("rin", "A4", BEATS.dora + 0.03, -16, { hall: 0.45 }), ...line("koto", "D5", BEATS.dora + 0.12, 1, -14)],
  chi: [[0, "pull", -10, { bus: "tile" }], [0.05, "petal", -19], ...chi.map((at, i) => tile(at, "river", -5 + i * 1.5, sides[i])), ...line("koto", "D5 E5 A5", chi[0], chi[1] - chi[0], -17)],
  pon: [[0, "pull", -10, { bus: "tile" }], ...pon.map((at, i) => tile(at, i === 2 ? "heavy" : "river", -3 + i * 1.5, sides[i])), [pon[2], "tap/60", -10, { hall: 0.25 }], ...chord("koto", "D4 A4", pon[2] + 0.01, -14)],
  kan: quad(54), ankan: quad(50), kakan: [[0, "pull", -9, { bus: "tile" }], tile(0.5, "heavy", 1), [0.5, "taiko/54", -9, { hall: 0.35 }], [0.52, "gravel", -24, { long: 0.5 }], ...chord("horn", "D3 A3", 0.52, -17, { long: 0.9 })],
  riichi: [[0, "gather", -17], tile(riichi.land, "heavy", 0), [riichi.land, "taiko/58", -11, { hall: 0.35 }], [riichi.edge, "rush", -14, { rate: 0.8 }], ...chord("tremble", "D3", 0.5, -15, { long: 1.5 }), [riichi.hit, "taiko/54", -7, { hall: 0.5 }], [riichi.word, "brush", -11], ...line("lute", "D4 Eb4 A4", riichi.hit, 0.14, -12)],
  doubleRiichi: [[0, "gather", -14], tile(riichi.land, "heavy", 1), [riichi.land, "taiko/54", -8, { hall: 0.4 }], [riichi.edge, "rush", -12, { rate: 0.75 }], ...chord("tremble", "D3 A3", 0.5, -14, { long: 1.6 }), [riichi.hit - 0.18, "taiko/58", -9, { hall: 0.5 }], [riichi.hit, "taiko/50", -5, { hall: 0.5 }], [riichi.word, "brush", -10], [riichi.word + 0.2, "brush", -11], ...line("lute", "D4 Eb4 A4 D5", riichi.hit, 0.13, -11)],
  stick: [[0, "stick", -4, { bus: "tile", room: 0.25 }]],
  ron: [[0, "gather", -12, { rate: 1.9 }], tile(ron.hit, "heavy", 3), [ron.hit, "block/52", -6, { hall: 0.3 }], [ron.hit, "taiko/56", -6, { hall: 0.45 }], [ron.trail, "rush", -15], ...chord("koto", "D4 A4 D5", ron.hit + 0.01, -8), ...chord("strings", "D3 A3", ron.hit + 0.1, -15, { long: 1.3 })],
  ronAgain: [tile(ron.hit, "heavy", 1), [ron.hit, "block/56", -7, { hall: 0.3 }], [ron.hit, "tap/56", -8, { hall: 0.4 }], ...chord("koto", "E4 B4 E5", ron.hit + 0.01, -9)],
  tsumo: [tile(tsumo.turn, "flip", -3), ...chord("strings", "G2 D3 B3", 0.35, -13, { long: 1.6 }), tile(tsumo.land, "river", 0), ...line("koto", "D4 G4 A4 B4 D5 G5", tsumo.land, 0.09, -9), ...chord("rin", "D5", tsumo.word, -14, { hall: 0.5 }), [tsumo.word, "tap/58", -9, { hall: 0.4 }], [tsumo.word, "dust", -18]],
  drawn: [[0, "cloud", -14], ...chord("strings", "D3 A3", 0.1, -15, { long: 1.6 }), ...chord("bell", "D4", 0.4, -13), ...line("koto", "B4 A4 E4 D4", 0.7, 0.24, -12)],
  nine: [...again(9, 0, 0.075, "wall", -11, (i) => ({ bus: "tile", pan: Math.sin(i * 0.7) * 0.4 })), ...chord("bell", "A3", 0.8, -13)],
  lampsOut: [[0, "cloud", -15], ...line("koto", "D5 A4 D4", 0.1, 0.24, -12)], placed: [[0, "brush", -10], [0.27, "block/56", -8], ...line("koto", "D4 A4", 0.3, 0.14, -11)],
  crowned: [[0, "gather", -12, { rate: 1.5 }], [0.5, "taiko/50", -4, { hall: 0.6 }], [0.5, "cloud", -11], ...chord("strings", "G2 D3 G3 B3", 0.45, -9), ...chord("horn", "D3 G3", 0.52, -10), ...line("koto", "D4 G4 A4 B4 D5 E5 G5", 0.55, 0.11, -9), ...chord("bell", "G3 D4", 1.3, -12), [0.8, "dust", -14, { hall: 0.4 }]],
  hand: [tile(0.1, "sort", -6), tile(0.5, "sort", -8), ...again(4, 0.2, 0.13, "wall", -13, (i) => ({ bus: "tile", pan: (i - 1.5) * 0.2 })), tile(1.1, "river", -3)],
  tenpai: [tile(0, "sort", -7), ...chord("rin", "A4", 0.4, -16)],
  total: TIERS[""],
  gains: [[0, "sticks", -7, { bus: "tile" }], ...again(9, 0.25, 0.13, "sticks", -12, (i) => ({ bus: "tile", pan: Math.sin(i * 2) * 0.45, db: -i * 0.4 })), ...again(8, 0.3, 0.14, "", -17).map(([at], i): Cue => [at, `koto/${CLIMB[i % 8][0]}`, -19, { pan: Math.sin(i) * 0.3 }]), tile(1.6, "hand", -5), ...chord("koto", "D4 A4", 1.62, -13)],
  ...Object.fromEntries(Object.entries(TIERS).filter(([name]) => name).map(([name, cues]) => [`tier_${name}`, cues])) as Record<"tier_만관" | "tier_하네만" | "tier_배만" | "tier_삼배만" | "tier_역만", Cue[]>,
  ...Object.fromEntries(Object.keys(YAKU).filter((name) => !filmNames.includes(name)).map((name) => [`yaku_${name}`, yakuCues(name, name === "dora" ? 3 : name === "ura" ? 2 : 1, 2)])) as Record<`yaku_${string}`, Cue[]>,
  ...Object.fromEntries(filmNames.map((name) => [name, filmCues([name], [])])) as Record<string, Cue[]>,
  counted: filmCues(["counted"], [1, 1, 1, 6, 1, 3].map((han) => ({ han }))),
} as const satisfies Record<string, readonly Cue[]>;
/** How long a picture of one great hand lets its sounds run. */
export const FILM_LONG = TIMES.great[0] / 1000;
