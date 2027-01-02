import * as THREE from "three";
import { v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

/** A way through space that is walked at an even pace, whatever its shape. */
export function rail(path: (s: number, to: THREE.Vector3) => void, from: number, to: number, steps = 240) {
  const spots = Array.from({ length: steps + 1 }, (_, i) => { const at = v3(); path(from + (to - from) * i / steps, at); return at; }), far = new Float32Array(steps + 1);
  for (let i = 1; i <= steps; i++) far[i] = far[i - 1] + spots[i].distanceTo(spots[i - 1]);
  const length = far[steps];
  return { length, at(way: number, into: THREE.Vector3) {
    if (way <= 0) return into.copy(spots[0]).addScaledVector(into.clone().subVectors(spots[0], spots[1]).normalize(), -way);
    if (way >= length) return into.copy(spots[steps]);
    let low = 0, high = steps; while (high - low > 1) { const mid = (low + high) >> 1; if (far[mid] <= way) low = mid; else high = mid; }
    return into.lerpVectors(spots[low], spots[high], (way - far[low]) / (far[high] - far[low] || 1));
  } };
}
