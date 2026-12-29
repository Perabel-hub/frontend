import { seatColor } from "@/features/perabel/shared/game-catalog";

/** The table is this wide and deep for every game. The middle is 0, 0 and z grows towards the viewer. */
export const ACROSS = 10, DEEP = 11;

export type PlateText = {
  title: string;
  /** Written at the right edge, such as points. */
  value?: string;
  /** A smaller second line. */
  sub?: string;
  /** A coloured dot, the edge of an active plate and so on. */
  tone?: string;
  active?: boolean;
  /** Without a background, for writing straight on the table. */
  bare?: boolean;
  faint?: boolean;
};
export type Thing = {
  /** Stays the same while something moves, so that it is seen moving. */
  id: string;
  kind: "card" | "tile" | "die" | "stick" | "disc" | "pawn" | "wall" | "plate" | "spot";
  /** What the art of the game paints on it. */
  face?: string;
  x: number;
  z: number;
  w: number;
  d: number;
  /** Higher ones lie on top. */
  layer?: number;
  /** Degrees clockwise. */
  turn?: number;
  /** Degrees by which the far edge is lifted in 3D, for tiles and cards that stand. */
  lean?: number;
  down?: boolean;
  tone?: string;
  text?: PlateText;
  /** Where it comes from when it first appears. */
  from?: [x: number, z: number];
  /** Another number makes a die or stick tumble. */
  roll?: number;
  /** Part of a pile that never moves on its own. */
  still?: boolean;
  /** Handed to the game when the player chooses it. */
  pick?: string;
  label?: string;
  selected?: boolean;
  glow?: boolean;
  dim?: boolean;
};

/** The seat `rel` places after the viewer, on an oval around the middle of the table. */
export function around(count: number, rel: number, rx: number, rz: number, z = -1.6): [x: number, z: number] {
  const angle = Math.PI / 2 + rel * 2 * Math.PI / count;
  return [Math.cos(angle) * rx, z + Math.sin(angle) * rz];
}
/** Where a seat keeps its name; the viewer's own is just above the hand. */
export const seatPlace = (count: number, rel: number, own = 1.65): [number, number] =>
  rel ? around(count, rel, 3.7, 3.3) : [0, own];
/** Where a seat plays its card. */
export const trickPlace = (count: number, rel: number): [number, number] => around(count, rel, count > 6 ? 2 : 1.75, count > 6 ? 1.5 : 1.25);

/** Rows of cards in front of the viewer. The rows behind show only the top of their cards. */
export function handPlaces(count: number, w: number, d: number, perRow = 7) {
  const rows = Math.max(1, Math.ceil(count / perRow)), step = Math.min(w + 0.06, (ACROSS - 0.3 - w) / Math.max(1, perRow - 1));
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow), inRow = row === rows - 1 ? count - row * perRow : perRow;
    return { x: (i % perRow - (inRow - 1) / 2) * step, z: DEEP / 2 - 0.12 - d / 2 - (rows - 1 - row) * d * 0.72, layer: 20 + i };
  });
}
/** Face-down cards held by somebody else. */
export function fan(id: string, count: number, [x, z]: [number, number], face = "back"): Thing[] {
  const shown = Math.min(count, 14), step = Math.min(0.2, 1.7 / Math.max(1, shown));
  return Array.from({ length: shown }, (_, i) => ({
    id: `${id}-${i}`, kind: "card", face, down: true, still: true, x: x + (i - (shown - 1) / 2) * step, z, w: 0.5, d: 0.7, layer: i,
  }));
}
export function namePlate(seat: number, [x, z]: [number, number], text: PlateText, w = 2.45): Thing {
  return { id: `name-${seat}`, kind: "plate", x, z, w, d: text.sub ? 0.86 : 0.56, layer: 18, text: { tone: seatColor(seat), ...text } };
}
