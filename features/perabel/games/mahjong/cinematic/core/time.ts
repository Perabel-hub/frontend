import type * as THREE from "three";
import { clamp } from "@/features/perabel/games/mahjong/effects/engine/kit";
/** The time of what moves stands nearly still for a moment when something heavy hits, and is made up for right after it, so that the show keeps its length. */
export function beats(holds: [at: number, long: number][]) {
  return (t: number) => { for (const [at, long] of holds) if (t > at) { const since = t - at; t = since < long ? at + since * 0.06 : since < long * 4 ? at + long * 0.06 + (since - long) * (long * 3.94) / (long * 3) : t; } return Math.max(0, t); };
}
/** A value that goes through these places softly: [time, value], … */
export function track(...keys: [t: number, value: number][]) { return (t: number) => { let i = keys.findLastIndex(([at]) => at <= t); if (i < 0) return keys[0][1]; if (i === keys.length - 1) return keys[i][1]; const [a, from] = keys[i], [b, to] = keys[i + 1], u = clamp((t - a) / (b - a)); i = u * u * (3 - 2 * u); return from + (to - from) * i; }; }
/** A way through these places that does not stop in any of them: [time, x, y, z], … */
export function path(...keys: [t: number, x: number, y: number, z: number][]) {
  return (t: number, to: THREE.Vector3) => {
    const i = keys.findLastIndex(([at]) => at <= t); if (i < 0) return to.set(keys[0][1], keys[0][2], keys[0][3]); if (i === keys.length - 1) return to.set(keys[i][1], keys[i][2], keys[i][3]);
    const a = keys[i], b = keys[i + 1], before = keys[i - 1], after = keys[i + 2], gap = b[0] - a[0], u = (t - a[0]) / gap, u2 = u * u, u3 = u2 * u;
    const at = (k: 1 | 2 | 3) => { const from = before ? (b[k] - before[k]) / (b[0] - before[0]) : 0, on = after ? (after[k] - a[k]) / (after[0] - a[0]) : 0; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * gap * from + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * gap * on; };
    return to.set(at(1), at(2), at(3));
  };
}
