import * as THREE from "three";
import { WAVES } from "@/features/perabel/games/yacht/effects/shaders/distortion";

/** Bends the finished picture. Without a last pass nothing happens, and the rings of a show have to do. */
export function createWarp(still: boolean) {
  const uniforms = { fxWaves: { value: Array.from({ length: WAVES }, () => new THREE.Vector4()) }, fxPull: { value: new THREE.Vector4(0, 0, 1, 0) }, fxHaze: { value: new THREE.Vector4(0, 0, 1, 0) }, fxTime: { value: 0 }, fxSplit: { value: 0 } };
  const spot = new THREE.Vector3();
  let camera: THREE.PerspectiveCamera | null = null, parent: THREE.Object3D | null = null, used = 0;
  /** Where a place on the table is in the picture, and how long one unit is there. */
  function see(at: { x: number; y: number; z: number }) {
    spot.set(at.x, at.y, at.z);
    parent?.localToWorld(spot);
    const far = spot.distanceTo(camera!.position);
    spot.project(camera!);
    return { x: spot.x / 2 + 0.5, y: spot.y / 2 + 0.5, unit: camera!.projectionMatrix.elements[5] / 2 / far };
  }
  return {
    uniforms, see,
    begin(by: THREE.PerspectiveCamera, on: THREE.Object3D, now: number) {
      camera = by; parent = on; used = 0;
      uniforms.fxTime.value = now;
      uniforms.fxSplit.value = uniforms.fxPull.value.w = uniforms.fxHaze.value.w = 0;
      for (const wave of uniforms.fxWaves.value) wave.w = 0;
    },
    /** The front of a wave that has come this far. */
    wave(at: { x: number; y: number; z: number }, radius: number, strength: number) {
      if (still || used >= WAVES || strength <= 0) return;
      const { x, y, unit } = see(at);
      uniforms.fxWaves.value[used++].set(x, y, radius * unit, strength);
    },
    /** A positive strength draws the picture in. */
    pull(at: { x: number; y: number; z: number }, radius: number, strength: number) { if (still) return; const { x, y, unit } = see(at); uniforms.fxPull.value.set(x, y, radius * unit, strength); },
    haze(at: { x: number; y: number; z: number }, radius: number, strength: number) { if (still) return; const { x, y, unit } = see(at); uniforms.fxHaze.value.set(x, y, radius * unit, strength); },
    split(strength: number) { if (!still) uniforms.fxSplit.value = Math.max(uniforms.fxSplit.value, strength); },
  };
}
export type Warp = ReturnType<typeof createWarp>;
