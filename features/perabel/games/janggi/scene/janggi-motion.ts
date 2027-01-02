import * as THREE from "three";
import { feels, kindOf, timeFor, type PieceKind } from "@/features/perabel/games/janggi/janggi-config";
import { clamp, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

/** How a piece stands at one moment of its way: where it is, how high, how it leans and how much it is pressed together. */
export type Pose = { at: THREE.Vector3; high: number; /** Leaning forward along its way, and to its right. */ nod: number; roll: number; scale: number; along: number };
/** Slow at both ends; `a` is how slowly it starts and `b` how late it brakes. */
const gait = (t: number, a: number, b: number) => { const u = clamp(t); return u ** a / (u ** a + (1 - u) ** b || 1); };
const speed = (run: (u: number) => number, u: number) => (run(Math.min(1, u + 0.02)) - run(Math.max(0, u - 0.02))) / 0.04;

/** The gait of each kind: how far along its way it is at each moment, and everything that goes with it. Heights are in cells. */
const gaits: Record<PieceKind, { run: (u: number) => number; high: (u: number, far: number) => number; nod: (u: number) => number; roll?: (u: number) => number; scale?: (u: number) => number }> = {
  // Crouches, then shoots off in a straight line and stands still at once.
  r: { run: (u) => gait((u - 0.17) / 0.83, 2.3, 1.15), high: (u) => 0.07 * Math.sin(Math.PI * clamp((u - 0.1) / 0.9)) ** 0.6, nod: (u) => -0.1 * Math.sin(Math.PI * part(u, 0, 0.26)) + 0.12 * Math.sin(Math.PI * part(u, 0.2, 0.72)) - 0.1 * Math.sin(Math.PI * part(u, 0.74, 1)) },
  // Sinks, and is thrown over the piece in its way.
  c: { run: (u) => gait((u - 0.2) / 0.8, 1.25, 1.2), high: (u, far) => { const s = gait((u - 0.2) / 0.8, 1.25, 1.2); return Math.min(1.45, 0.86 + far * 0.1) * (1 - (2 * s - 1) ** 2) ** 0.72; }, nod: (u) => -0.16 * Math.sin(Math.PI * part(u, 0.18, 0.55)) + 0.14 * Math.sin(Math.PI * part(u, 0.5, 1)), scale: (u) => 1 - 0.055 * Math.sin(Math.PI * part(u, 0, 0.22)) },
  // Two leaps: a short one straight ahead and a long one to the side.
  n: { run: (u) => (u < 0.42 ? 0.4 * smooth(u / 0.42) : 0.4 + 0.6 * smooth((u - 0.42) / 0.58)), high: (u) => (u < 0.42 ? 0.17 * Math.sin(Math.PI * u / 0.42) : 0.42 * Math.sin(Math.PI * (u - 0.42) / 0.58)), nod: (u) => 0.13 * Math.sin(Math.PI * 2 * part(u, 0.36, 1)) },
  // Leans its weight from one side to the other.
  e: { run: (u) => gait(u, 1.9, 1.7), high: (u) => 0.22 * Math.sin(Math.PI * u) ** 0.8, nod: (u) => 0.05 * Math.sin(Math.PI * u), roll: (u) => 0.1 * Math.sin(Math.PI * 2.5 * u) * Math.sin(Math.PI * u) },
  a: { run: (u) => gait(u, 2.2, 1.6), high: (u) => 0.13 * Math.sin(Math.PI * u), nod: (u) => 0.07 * Math.sin(Math.PI * 2 * u) },
  p: { run: (u) => gait(u, 1.7, 1.5), high: (u) => 0.12 * Math.sin(Math.PI * u), nod: (u) => 0.08 * Math.sin(Math.PI * u) },
  k: { run: (u) => gait(u, 2, 2), high: (u) => 0.15 * Math.sin(Math.PI * u) ** 0.7, nod: () => 0 },
};

/** The way of one move, told for each moment. `corners` are the places it goes through; `cell` is the size of a place. */
export function travel(code: string, corners: THREE.Vector3[], cell: number, fast = 1) {
  const kind = kindOf(code), from = corners[0], to = corners.at(-1)!, far = from.distanceTo(to) / cell, gaitOf = gaits[kind], bent = corners.length > 2;
  const long = timeFor(kind, far, false) * fast, strike = timeFor(kind, far, true) * fast;
  // The bend in the way of a horse or an elephant is rounded; the curve still goes close by the place it passes.
  const middle = bent ? corners[1].clone().lerp(from.clone().lerp(to, 0.5), -0.35) : from;
  const spot = (s: number) => { const at = from.clone(); if (!bent) return at.lerp(to, s); const q = 1 - s; return at.multiplyScalar(q * q).addScaledVector(middle, 2 * q * s).addScaledVector(to, s * s); };
  const ahead = to.clone().sub(bent ? corners[1] : from).setY(0).normalize();
  function pose(u: number): Pose {
    const s = gaitOf.run(u), at = spot(s), back = kind === "r" ? 0.07 * Math.sin(Math.PI * part(u, 0, 0.3)) * cell : 0;
    if (back) at.addScaledVector(ahead, -back);
    return { at, high: gaitOf.high(u, far) * cell, nod: gaitOf.nod(u), roll: gaitOf.roll?.(u) ?? 0, scale: gaitOf.scale?.(u) ?? 1, along: s };
  }
  /** The moment at which it touches what stands at the end of its way. */
  let touch = 1;
  for (let u = 0.3; u < 1; u += 0.01) { const { at, high } = pose(u); if (Math.hypot(at.distanceTo(to), high) < cell * (kind === "c" ? 0.34 : 0.6) && gaitOf.run(u) > 0.35) { touch = u; break; } }
  return { kind, from, to, ahead, far, long, strike, touch, pose, speed: (u: number) => speed(gaitOf.run, u), feel: feels[kind] };
}
export type Travel = ReturnType<typeof travel>;

/** The springs of a landing: it goes down a hair, comes up once and is still. */
export const rebound = (t: number, high: number, long: number) => (t <= 0 || t >= long ? 0 : high * Math.sin(Math.PI * t / long) * (1 - t / long));

/** The time of a blow. It slows down shortly before a heavy one, stands still when it lands and then goes on. */
export function blow(touch: number, heavy: number, stop: number) {
  const slow = heavy > 0.6 ? 70 * heavy : 0, begin = Math.max(0, touch - slow * 0.45), hit = begin + slow;
  return { hit, stop, over: hit - touch + stop, at: (t: number) => (t < begin ? t : t < hit ? begin + (t - begin) / (slow || 1) * (touch - begin) : t < hit + stop ? touch : touch + t - hit - stop) };
}
/** The way of a captured piece: pushed, lifted, and laid down where it is kept. */
export function carried(from: THREE.Vector3, push: THREE.Vector3, to: THREE.Vector3, high: number, u: number, pushed: number) {
  const start = from.clone().addScaledVector(push, pushed), s = smooth(u), at = start.lerp(to, s);
  at.y += high * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.85 * (1 - 0.15 * u);
  return at;
}
