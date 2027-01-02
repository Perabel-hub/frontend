import * as THREE from "three";

const WAVES = 4;
/** Waves that run over the finished picture, a place that draws it in, hot air, and water above it. It is part of the last pass that is there anyway. */
export const BEND = /* glsl */ `
#define BEND
uniform vec4 fxWaves[${WAVES}], fxPull, fxHaze, fxWater; uniform float fxTime, fxSplit;
vec2 bendAt(vec2 at, out float part) {
  vec2 size = vec2(textureSize(picture, 0)), wide = vec2(size.x / size.y, 1.0), to = at; part = fxSplit;
  for (int i = 0; i < ${WAVES}; i++) {
    if (fxWaves[i].w <= 0.0) continue;
    vec2 off = (at - fxWaves[i].xy) * wide; float far = length(off), front = (far - fxWaves[i].z) / 0.045, hill = exp(-front * front);
    to -= off / max(far, 1e-3) / wide * hill * front * fxWaves[i].w * 0.02; part += hill * fxWaves[i].w * 0.5;
  }
  if (fxPull.w != 0.0) { vec2 off = (at - fxPull.xy) * wide; float far = length(off) / fxPull.z, in1 = max(0.0, 1.0 - far); in1 *= in1; float a = in1 * fxPull.w * 1.6, s = sin(a), c = cos(a); to += (mat2(c, s, -s, c) * off - off) / wide + off / wide * in1 * fxPull.w * 0.25; part += in1 * abs(fxPull.w) * 0.25; }
  if (fxHaze.w > 0.0) { vec2 off = (at - fxHaze.xy) * wide; float near = exp(-dot(off, off) / (fxHaze.z * fxHaze.z)); to += vec2(sin(at.y * 190.0 - fxTime * 15.0 + sin(at.x * 70.0) * 2.0), cos(at.x * 150.0 + fxTime * 11.0)) * near * fxHaze.w * 0.0022; }
  if (fxWater.w > 0.0) { vec2 off = (at - fxWater.xy) * wide; float near = smoothstep(fxWater.z, fxWater.z * 0.75, length(off)); to += vec2(sin(off.y * 46.0 + fxTime * 4.2 + sin(off.x * 31.0 - fxTime * 2.0) * 1.4), sin(off.x * 41.0 - fxTime * 3.6 + sin(off.y * 27.0 + fxTime * 2.6) * 1.4)) * near * fxWater.w * 0.0035; }
  return clamp(to, 0.001, 0.999);
}
`;
const spot = new THREE.Vector3();
type Place = { x: number; y: number; z: number };
/** Says where the picture is bent now. Without a last pass nothing happens, and the rings of a show have to do. */
export function createBend() {
  const four = () => new THREE.Vector4(0, 0, 1, 0), uniforms = { fxWaves: { value: Array.from({ length: WAVES }, four) }, fxPull: { value: four() }, fxHaze: { value: four() }, fxWater: { value: four() }, fxTime: { value: 0 }, fxSplit: { value: 0 } };
  let camera: THREE.PerspectiveCamera | null = null, parent: THREE.Object3D | null = null, used = 0;
  function put(to: THREE.Vector4, at: Place, radius: number, strength: number) {
    if (!camera || !strength) return;
    spot.set(at.x, at.y, at.z);
    parent?.localToWorld(spot);
    const far = spot.distanceTo(camera.position);
    spot.project(camera);
    to.set(spot.x / 2 + 0.5, spot.y / 2 + 0.5, Math.max(1e-3, radius * camera.projectionMatrix.elements[5] / 2 / far), strength);
  }
  return {
    uniforms,
    begin(by: THREE.PerspectiveCamera | null, on: THREE.Object3D, now: number) {
      camera = by; parent = on; used = 0;
      uniforms.fxTime.value = now; uniforms.fxSplit.value = 0;
      for (const one of [uniforms.fxPull, uniforms.fxHaze, uniforms.fxWater]) one.value.w = 0;
      for (const wave of uniforms.fxWaves.value) wave.w = 0;
    },
    /** The front of a wave that has come this far. */
    wave(at: Place, radius: number, strength: number) { if (used < WAVES && strength > 0.01) put(uniforms.fxWaves.value[used++], at, radius, strength); },
    /** Draws the picture in and turns it. */
    pull(at: Place, radius: number, strength: number) { put(uniforms.fxPull.value, at, radius, strength); },
    haze(at: Place, radius: number, strength: number) { if (strength > uniforms.fxHaze.value.w) put(uniforms.fxHaze.value, at, radius, strength); },
    water(at: Place, radius: number, strength: number) { if (strength > uniforms.fxWater.value.w) put(uniforms.fxWater.value, at, radius, strength); },
    split(strength: number) { uniforms.fxSplit.value = Math.max(uniforms.fxSplit.value, strength); },
  };
}
export type Bend = ReturnType<typeof createBend>;
