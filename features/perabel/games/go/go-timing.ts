/** All times of Go in milliseconds. The page, the board and the sound follow the same clock. */

/** A stone is seen just above its crossing, touches it, presses on the wood and comes to rest; then it is marked as the last one. */
export const placeTiming = { land: 35, press: 65, rest: 140, mark: 220 };
/** A stone that is taken: its shade parts from it, it rises, it fades, and the prisoners are counted. */
export const takeTiming = { part: 60, lift: 160, one: 280, count: 300 };
/** Taken stones are only heard once the stone that took them has been heard. */
export const TAKE_AFTER = 70;

/** How many stones are taken at once decides how they leave: together, in a wave, or along the way they hang together. */
export type Tier = "one" | "few" | "some" | "many" | "great";
export const tierOf = (count: number): Tier => count < 2 ? "one" : count < 5 ? "few" : count < 10 ? "some" : count < 20 ? "many" : "great";
/** From the first stone that leaves to the last one that is gone. */
const spans: Record<Exclude<Tier, "few">, number> = { one: takeTiming.one, some: 480, many: 640, great: 800 };
export const takeLength = (count: number) => { const tier = tierOf(count); return tier === "few" ? takeTiming.one + (count - 1) * 28 : spans[tier]; };

/**
 * When each taken stone leaves, from 0 for the first to 1 for the last. The nearest one goes first. A great group is followed
 * from stone to stone as it hangs together, beginning beside the stone that took it.
 */
export function takeOrder(cells: number[], last: number, width: number): Map<number, number> {
  const order = new Map<number, number>(), left = new Set(cells), far = (i: number) => Math.hypot(i % width - last % width, Math.floor(i / width) - Math.floor(last / width));
  if (tierOf(cells.length) !== "great") {
    const sorted = [...cells].sort((a, b) => far(a) - far(b) || a - b);
    sorted.forEach((i, k) => order.set(i, sorted.length > 1 ? k / (sorted.length - 1) : 0));
    return order;
  }
  const beside = (i: number) => [i % width ? i - 1 : -1, i % width < width - 1 ? i + 1 : -1, i - width, i + width];
  let ring = beside(last).filter((i) => left.delete(i)), deep = 0;
  const steps = new Map<number, number>();
  while (ring.length || left.size) {
    // What does not touch the stone by itself follows from its nearest stone on.
    if (!ring.length) { const next = [...left].reduce((a, b) => (far(b) < far(a) ? b : a)); left.delete(next); ring = [next]; }
    for (const i of ring) steps.set(i, deep);
    deep++;
    ring = ring.flatMap(beside).filter((i) => left.delete(i));
  }
  for (const [i, step] of steps) order.set(i, deep > 1 ? step / (deep - 1) : 0);
  return order;
}

export const undoTiming = { one: 240, gap: 70 };
export const deadTiming = 170;
/** The sign of a pass: it comes, is read and fades. */
export const passTiming = { in: 90, until: 430, end: 680 };
/** The one light at the edge of the player whose turn it is. */
export const turnTiming = 440;
/** From the last pass to the land that is shown for the first time. */
export const closeTiming = 520;

/** Counting: dead stones leave, the land is laid in waves, stones and komi are added, and the margin is read. */
export const countTiming = { clear: 420, land: 980, sum: 700, told: 1400 };
export const countWaits = Object.values(countTiming);
export const countStep = { clear: 0, land: 1, sum: 2, told: 3 };
/** How long the board is left alone before the result of a match that was not counted. */
export const endWaits = [900];
/** The light that passes once over the wood for the winner. */
export const winTiming = 1300;

/** Lays connected land in waves: when each point is laid, from 0 to 1, and how many regions there are. The regions of both players go side by side. */
export function landWaves(land: readonly [number[], number[]], width: number): { order: Map<number, number>; regions: number } {
  const order = new Map<number, number>();
  let regions = 0;
  for (const points of land) {
    const left = new Set(points), found: number[][][] = [];
    for (const first of points) {
      if (!left.delete(first)) continue;
      const rings = [[first]];
      for (let ring = rings[0]; ring.length;) {
        ring = ring.flatMap((i) => [i % width ? i - 1 : -1, i % width < width - 1 ? i + 1 : -1, i - width, i + width]).filter((i) => left.delete(i));
        if (ring.length) rings.push(ring);
      }
      found.push(rings);
    }
    regions += found.length;
    found.forEach((rings, k) => {
      // Regions begin one after the other and overlap, so that even many of them are laid in time.
      const from = found.length > 1 ? k / (found.length - 1) * 0.55 : 0;
      rings.forEach((ring, step) => { for (const i of ring) order.set(i, from + (rings.length > 1 ? step / (rings.length - 1) : 0) * 0.45); });
    });
  }
  return { order, regions };
}
