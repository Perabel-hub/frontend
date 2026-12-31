import * as THREE from "three";

export type ClothOptions = {
  /** Its size, and in how many squares it is divided. */
  w: number; h: number; across: number; down: number;
  /** Where the point at `u`, `v` starts, both from 0 to 1. */
  at: (u: number, v: number, to: THREE.Vector3) => void;
  held?: (u: number, v: number) => boolean;
  /** Pushes a point out of what the cloth lies on, and returns how much it rubs there, from 0 to 1. */
  push?: (point: THREE.Vector3) => number;
  /** What happens in a second, in units of the scene. */
  weight: number;
  /** The part of its pace that the air leaves to it with every step. */
  air?: number;
};
const STEP = 1 / 90;

/** A piece of cloth: points that keep their distance from their neighbours while weight, wind and other things push them about. */
export function createCloth({ w, h, across, down, at, held, push, weight, air = 0.985 }: ClothOptions) {
  const wide = across + 1, many = wide * (down + 1), now = new Float32Array(many * 3), old = new Float32Array(many * 3), firm = new Uint8Array(many), uv = new Float32Array(many * 2);
  const geometry = new THREE.BufferGeometry(), faces: number[] = [], ties: [a: number, b: number, long: number][] = [], p = new THREE.Vector3();
  const dx = w / across, dy = h / down, slant = Math.hypot(dx, dy);
  for (let y = 0; y <= down; y++) for (let x = 0; x <= across; x++) {
    const i = y * wide + x, u = x / across, v = y / down;
    at(u, v, p);
    p.toArray(now, i * 3);
    uv.set([u, 1 - v], i * 2);
    firm[i] = Number(held?.(u, v) ?? false);
    if (x < across) ties.push([i, i + 1, dx]);
    if (y < down) ties.push([i, i + wide, dy]);
    if (x < across && y < down) {
      ties.push([i, i + wide + 1, slant], [i + 1, i + wide, slant]);
      faces.push(i, i + wide, i + 1, i + 1, i + wide, i + wide + 1);
    }
    // Longer ties keep it from folding like paper.
    if (x < across - 1) ties.push([i, i + 2, dx * 2]);
    if (y < down - 1) ties.push([i, i + wide * 2, dy * 2]);
  }
  old.set(now);
  geometry.setAttribute("position", new THREE.BufferAttribute(now, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(faces);
  // Whoever wants less movement never lets it step, and it is lit all the same.
  geometry.computeVertexNormals();
  let left = 0;

  function once(wind: ((x: number, y: number, z: number, to: THREE.Vector3) => void) | undefined) {
    for (let i = 0; i < many; i++) {
      if (firm[i]) continue;
      const k = i * 3, [x, y, z] = [now[k], now[k + 1], now[k + 2]];
      p.set(0, 0, 0);
      wind?.(x, y, z, p);
      p.y -= weight;
      now[k] += (x - old[k]) * air + p.x * STEP * STEP;
      now[k + 1] += (y - old[k + 1]) * air + p.y * STEP * STEP;
      now[k + 2] += (z - old[k + 2]) * air + p.z * STEP * STEP;
      old[k] = x; old[k + 1] = y; old[k + 2] = z;
    }
    for (let round = 0; round < 4; round++) for (const [a, b, long] of ties) {
      const i = a * 3, j = b * 3, x = now[j] - now[i], y = now[j + 1] - now[i + 1], z = now[j + 2] - now[i + 2], far = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      const loose = 2 - firm[a] - firm[b];
      if (!loose) continue;
      const pull = (far - long) / far / loose, s = firm[a] ? 0 : pull, t = firm[b] ? 0 : pull;
      now[i] += x * s; now[i + 1] += y * s; now[i + 2] += z * s;
      now[j] -= x * t; now[j + 1] -= y * t; now[j + 2] -= z * t;
    }
    if (push) for (let i = 0; i < many; i++) {
      const k = i * 3, rub = push(p.fromArray(now, k));
      if (!rub) continue;
      p.toArray(now, k);
      for (let c = 0; c < 3; c++) old[k + c] += (now[k + c] - old[k + c]) * rub;
    }
  }
  return {
    geometry,
    /** Moves on by some seconds. */
    step(seconds: number, wind?: Parameters<typeof once>[0]) {
      left = Math.min(left + seconds, STEP * 5);
      if (left < STEP) return;
      for (; left >= STEP; left -= STEP) once(wind);
      geometry.getAttribute("position").needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    },
    /** Lets it fall until it lies still. */
    rest(steps = 260) {
      for (let i = 0; i < steps; i++) once(undefined);
      geometry.computeVertexNormals();
      return geometry;
    },
  };
}
