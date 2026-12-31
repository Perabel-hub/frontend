/** How the samurai moves, apart from how he looks. Heights count from the floor, and he faces +z; times are milliseconds. */
export type Point = readonly [x: number, y: number, z: number];
export type Pose = {
  /** Where the right hand holds the sword, and which way the blade points. */
  grip: Point;
  blade: Point;
  /** How far the hips sink, and how far the upper body leans forward and turns. */
  sink: number;
  lean: number;
  turn: number;
};
/** The cuts are over before the next block has come far: nobody waits for him. */
const FIRST = 30, SWEEP = 70, GAP = 82, HOLD = 420, HOME = 950;
/** The blade meets the row this long after the block has landed. */
export const meets = (cut: number) => FIRST + cut * GAP + SWEEP / 2;
/** After this time the halves are out of the way and the rows above come down. */
export const clearAfter = (cuts: number) => meets(cuts - 1) + 120;
export const whole = (cuts: number) => FIRST + (cuts - 1) * GAP + SWEEP + HOLD + HOME;

const unit = ([x, y, z]: Point): Point => { const long = Math.hypot(x, y, z) || 1; return [x / long, y / long, z / long]; };
const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ease = (t: number) => t * t * (3 - 2 * t), clamp = (t: number) => Math.min(1, Math.max(0, t));
export const mix = (a: Pose, b: Pose, t: number): Pose => ({
  grip: between(a.grip, b.grip, t), blade: unit(between(a.blade, b.blade, t)),
  sink: a.sink + (b.sink - a.sink) * t, lean: a.lean + (b.lean - a.lean) * t, turn: a.turn + (b.turn - a.turn) * t,
});

/** The way the sheath points on his left hip. */
export const SHEATH = unit([.62, -.3, -.72]);
export const rest: Pose = { grip: [2.1, 12.3, 3.1], blade: SHEATH, sink: .5, lean: .1, turn: .12 };
const raised: Pose = { grip: [-3, 14.5, 5], blade: unit([-.25, .9, .35]), sink: .6, lean: .08, turn: -.15 };
/** The point of the blade is at the mouth of the sheath. */
const ready: Pose = { ...rest, grip: [rest.grip[0] - SHEATH[0] * 8, rest.grip[1] - SHEATH[1] * 8, rest.grip[2] - SHEATH[2] * 8], turn: -.1 };

/** One level cut through a row at `height`, from one side to the other. Every second one comes back. */
export function sweep(cut: number, height: number, t: number): Pose {
  const side = cut % 2 ? -1 : 1, at = side * (1.9 - 3.8 * (1 - (1 - clamp(t)) ** 2.2)), hand = Math.min(18, Math.max(6.5, height)), low = clamp((15 - hand) / 8.5);
  return {
    grip: [Math.sin(at) * 4.6, hand - low * .4 * (1 - Math.cos(at)), 3 + low * 1.8 + Math.cos(at) * 3.6],
    blade: unit([Math.sin(at), (height - hand) / 9, Math.cos(at)]), sink: .8 + low * 4, lean: .14 + low * .34, turn: at * .42,
  };
}
/** The whole movement for the rows at `heights`, `now` after the landing. */
export function pose(heights: readonly number[], now: number): Pose {
  const cuts = heights.length, last = FIRST + (cuts - 1) * GAP + SWEEP;
  if (!cuts || now >= whole(cuts)) return rest;
  if (now < FIRST) return mix(rest, sweep(0, heights[0], 0), ease(now / FIRST));
  if (now < last) {
    const cut = Math.min(cuts - 1, Math.floor((now - FIRST) / GAP)), t = (now - FIRST - cut * GAP) / SWEEP;
    return t <= 1 ? sweep(cut, heights[cut], t) : mix(sweep(cut, heights[cut], 1), sweep(cut + 1, heights[cut + 1], 0), (t - 1) / (GAP / SWEEP - 1));
  }
  const end = sweep(cuts - 1, heights[cuts - 1], 1), t = (now - last - HOLD) / HOME;
  if (t <= 0) return { ...end, turn: end.turn * (1 + .06 * ease(clamp((now - last) / HOLD))) };
  if (t < .4) return mix(end, raised, ease(t / .4));
  return t < .7 ? mix(raised, ready, ease((t - .4) / .3)) : mix(ready, rest, ease((t - .7) / .3));
}
/** Which cut is under way, and how far. */
export function cutting(cuts: number, now: number): { cut: number; t: number } | null {
  const cut = Math.floor((now - FIRST) / GAP), t = (now - FIRST - cut * GAP) / SWEEP;
  return cut >= 0 && cut < cuts && t <= 1 ? { cut, t } : null;
}
