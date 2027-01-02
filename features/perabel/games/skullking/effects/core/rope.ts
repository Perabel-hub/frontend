import * as THREE from "three";

/** Points that remember where they were, and ties that keep them apart as far as they belong. It serves ropes, nets and cloth. */
export function createVerlet(count: number) {
  const at = Array.from({ length: count }, () => new THREE.Vector3()), old = at.map((one) => one.clone()), held = new Uint8Array(count), ties: { a: number; b: number; far: number }[] = [], gap = new THREE.Vector3(), before = new THREE.Vector3();
  let rest = 0;
  const STEP = 1 / 120;
  return {
    at, held, ties,
    put(i: number, place: THREE.Vector3, way?: THREE.Vector3) { at[i].copy(place); old[i].copy(place); if (way) old[i].addScaledVector(way, -STEP); },
    tie(a: number, b: number, far: number) { ties.push({ a, b, far }); },
    /** Cuts every tie that touches one of these points. */
    cut(points: number[]) { for (let i = ties.length - 1; i >= 0; i--) if (points.includes(ties[i].a) || points.includes(ties[i].b)) ties.splice(i, 1); },
    step(seconds: number, { fall = 9, drag = 0.01, floor = 0.04, rounds = 4, push }: { fall?: number; drag?: number; floor?: number; rounds?: number; push?: (i: number, at: THREE.Vector3) => THREE.Vector3 | null } = {}) {
      rest = Math.min(0.05, rest + seconds);
      while (rest >= STEP) {
        rest -= STEP;
        for (let i = 0; i < count; i++) if (!held[i]) {
          before.copy(at[i]);
          at[i].addScaledVector(gap.subVectors(at[i], old[i]), 1 - drag);
          at[i].y -= fall * STEP * STEP;
          const by = push?.(i, at[i]);
          if (by) at[i].addScaledVector(by, STEP * STEP);
          if (at[i].y < floor) { at[i].y = floor; at[i].x += (before.x - at[i].x) * 0.35; at[i].z += (before.z - at[i].z) * 0.35; }
          old[i].copy(before);
        }
        for (let n = 0; n < rounds; n++) for (const { a, b, far } of ties) {
          const long = gap.subVectors(at[b], at[a]).length() || 1e-4, by = (long - far) / long;
          if (held[a] && held[b]) continue;
          if (held[a]) at[b].addScaledVector(gap, -by); else if (held[b]) at[a].addScaledVector(gap, by); else { at[a].addScaledVector(gap, by * 0.5); at[b].addScaledVector(gap, -by * 0.5); }
        }
      }
    },
  };
}
export type Verlet = ReturnType<typeof createVerlet>;
