import * as THREE from "three";

/** How something changes while it lives: how large it is, how much of it is seen, how hot it is, and how far its second colour has come. */
type Point = [at: number, size: number, seen: number, heat: number, tone: number];
const CURVES = {
  plain: [[0, 0.6, 0, 1, 0], [0.08, 1, 1, 1, 0], [0.7, 1, 0.9, 1, 0.6], [1, 1, 0, 1, 1]],
  /** Very bright and quick at first, then red and small. */
  ember: [[0, 0.7, 1, 2.6, 0], [0.12, 1, 1, 1.9, 0.1], [0.45, 0.8, 0.95, 1, 0.6], [0.8, 0.45, 0.7, 0.55, 1], [1, 0.1, 0, 0.3, 1]],
  spark: [[0, 1, 1, 3, 0], [0.2, 0.9, 1, 1.8, 0.25], [0.6, 0.6, 0.8, 1, 0.8], [1, 0.15, 0, 0.5, 1]],
  /** Small and thick at first, then wide and thin. */
  smoke: [[0, 0.25, 0, 1, 0], [0.08, 0.45, 0.9, 1, 0.05], [0.35, 1, 0.62, 1, 0.5], [0.7, 1.45, 0.28, 1, 0.9], [1, 1.75, 0, 1, 1]],
  blast: [[0, 0.3, 1, 3.2, 0], [0.1, 0.8, 1, 2.4, 0.1], [0.4, 1.1, 0.95, 1.1, 0.5], [1, 1.35, 0, 0.35, 1]],
  flame: [[0, 0.2, 0, 1.4, 0], [0.15, 0.8, 0.9, 1.5, 0], [0.5, 1, 0.9, 1, 0.4], [1, 0.35, 0, 0.5, 1]],
  drop: [[0, 0.5, 0.9, 1, 0], [0.08, 1, 1, 1, 0], [0.8, 0.85, 1, 1, 0.4], [1, 0.6, 0.6, 1, 1]],
  /** Comes and goes slowly. */
  glow: [[0, 0.3, 0, 1, 0], [0.25, 0.9, 0.8, 1.2, 0.1], [0.55, 1, 1, 1.5, 0.4], [1, 0.3, 0, 0.6, 1]],
  /** Flashes once in the middle of its life. */
  flash: [[0, 0.1, 0, 1, 0], [0.35, 0.35, 0.3, 1, 0], [0.5, 1, 1, 2.6, 0], [0.65, 0.4, 0.4, 1, 0.5], [1, 0.1, 0, 1, 1]],
  ring: [[0, 0.1, 0, 1.4, 0], [0.06, 0.25, 1, 1.4, 0], [0.5, 0.75, 0.55, 1, 0.5], [1, 1, 0, 1, 1]],
  /** Stays as it is and is gone at the end. */
  solid: [[0, 0.6, 1, 1, 0], [0.06, 1, 1, 1, 0], [0.85, 1, 1, 1, 1], [1, 0.7, 0, 1, 1]],
  /** Grows while it is drawn to its goal, and is swallowed there. */
  drawn: [[0, 0.3, 0, 0.8, 0], [0.2, 1, 0.9, 1, 0], [0.8, 0.8, 1, 1.5, 0.7], [1, 0.2, 0.2, 2.4, 1]],
} satisfies Record<string, Point[]>;
export type Curve = keyof typeof CURVES;
const names = Object.keys(CURVES) as Curve[], STEPS = 64;
export const curveRow = (curve: Curve) => (names.indexOf(curve) + 0.5) / names.length;

export function sample(curve: Curve, at: number): [number, number, number, number] {
  const points: Point[] = CURVES[curve], next = Math.max(1, points.findIndex(([when]) => when >= at)), a = points[next - 1], b = points[next] ?? a;
  const t = Math.min(1, Math.max(0, (at - a[0]) / Math.max(1e-6, b[0] - a[0]))), u = t * t * (3 - 2 * t);
  return [1, 2, 3, 4].map((i) => a[i] + (b[i] - a[i]) * u) as [number, number, number, number];
}
/** All of them in one small picture that the vertex shader reads. */
export function paintCurves() {
  const data = new Uint16Array(STEPS * names.length * 4);
  names.forEach((name, row) => { for (let x = 0; x < STEPS; x++) sample(name, x / (STEPS - 1)).forEach((value, i) => { data[(row * STEPS + x) * 4 + i] = THREE.DataUtils.toHalfFloat(value); }); });
  const texture = new THREE.DataTexture(data, STEPS, names.length, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
