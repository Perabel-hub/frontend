/** Times are in milliseconds. `part` tells how far `t` has come from one time to another, from 0 to 1. */
export const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const easeOut = (x: number, power = 3) => 1 - (1 - x) ** power;
export const easeIn = (x: number, power = 3) => x ** power;
/** Comes, stays and goes. */
export const held = (t: number, from: number, on: number, off: number, to: number) => smooth(part(t, from, on)) * (1 - smooth(part(t, off, to)));
/** Overshoots its goal and settles there. */
export const spring = (x: number, beats = 2.2, calm = 5) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-calm * x) * Math.cos(beats * Math.PI * x);
/** The hands stop for a moment when something heavy hits. What follows comes later by as much. */
export const stopped = (raw: number, stop?: readonly [at: number, ms: number]) => !stop || raw < stop[0] ? raw : Math.max(stop[0], raw - stop[1]);
