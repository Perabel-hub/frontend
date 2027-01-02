import type { Full, Stage } from "@/features/perabel/solo/blocks/arcade/fx/fx";

export const TAU = Math.PI * 2;
/** The height of the middle of some rows, or a place low on the board when there are none. */
export const midOf = (rows: readonly Full[]) => (rows.length ? rows.reduce((sum, { y }) => sum + y + .5, 0) / rows.length : 3);
/** A number of things, by how many the device can take. At least one is always there. */
export const many = ({ share }: Stage, count: number) => Math.max(1, Math.round(count * share));
/** Calls `make` with an angle for each of `count` things: around in order, but never evenly. */
export function around(stage: Stage, count: number, make: (angle: number, i: number) => void) {
  const all = many(stage, count);
  for (let i = 0; i < all; i++) make((i + stage.luck.span(-.45, .45)) / all * TAU, i);
}
export const fade = (from: number, to: number, x: number) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
