export const clamp = (t: number, low = 0, high = 1) => Math.min(high, Math.max(low, t));
/** Which part of the time between two moments has passed, from 0 to 1. */
export const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number, power = 3) => 1 - (1 - t) ** power;
export const easeIn = (t: number, power = 3) => t ** power;
/** Goes a little too far and comes back. */
export const overshoot = (t: number, much = 1.7) => 1 + (much + 1) * (t - 1) ** 3 + much * (t - 1) ** 2;
/** Up at once and down slowly, between two moments. */
export const flash = (t: number, at: number, length: number, rise = 30) => t < at ? clamp(1 - (at - t) / rise) : Math.exp(-(t - at) / length * 3.2) * Number(t < at + length * 1.6);
/** Up, held, and down again. */
export const held = (t: number, from: number, full: number, until: number, end: number) => smooth(part(t, from, full)) * (1 - smooth(part(t, until, end)));
/** Falls from 1 to 0 and bounces twice, lower each time. */
export function bounce(t: number) {
  if (t >= 1) return 0;
  if (t < 0.5) return 1 - (t / 0.5) ** 2;
  if (t < 0.8) { const u = (t - 0.5) / 0.3; return 0.16 * 4 * u * (1 - u); }
  const u = (t - 0.8) / 0.2;
  return 0.04 * 4 * u * (1 - u);
}
export type Cue = [at: number, run: () => void];
/** Runs each cue once, as soon as its moment has come. Cues that a slow picture has skipped all run in their order. */
export function createTimeline(cues: Cue[]) {
  const left = [...cues].sort((a, b) => a[0] - b[0]);
  return { to(t: number) { while (left.length && left[0][0] <= t) left.shift()![1](); }, get over() { return !left.length; } };
}
