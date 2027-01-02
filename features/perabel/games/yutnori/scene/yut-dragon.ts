import * as THREE from "three";
import { GOLD, MIDDLE } from "@/features/perabel/games/yutnori/yut-config";
import type { Signs } from "@/features/perabel/games/yutnori/scene/yut-signs";
import { clamp, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { fxNoise } from "@/features/perabel/games/yacht/effects/shaders/noise";

const MANY = 84, TAU = Math.PI * 2;
const fragment = /* glsl */ `
varying vec2 at; varying float far; uniform float gone, alpha, time; uniform vec3 gold; ${fxNoise}
void main() {
  // Painted, not modelled: washes of ink, rows of scales in gold leaf, a pale belly and a mane of flames along the back
  float u = at.x, v = at.y, s = far; float body = 1.0 - smoothstep(0.66, 0.7, abs(v)), comb = smoothstep(0.02, -0.02, v - 0.66 - 0.3 * (1.0 - fract(s * 1.25)) * smoothstep(0.03, 0.2, u)) * step(0.62, v);
  vec2 cell = vec2(s * 2.5, v * 2.6); float row = floor(cell.y); cell.x += 0.5 * mod(row, 2.0); vec2 f = vec2(fract(cell.x) - 0.5, fract(cell.y)); float arc = length(vec2(f.x, f.y - 0.1)), scale_ = smoothstep(0.13, 0.03, abs(arc - 0.56)) * step(0.0, f.y);
  float belly = smoothstep(-0.28, -0.42, v), bars = smoothstep(0.34, 0.42, abs(fract(s * 2.9) - 0.5)), wash = fxFbm(vec2(s * 1.5, v * 2.0 + 4.0)), round_ = 1.0 - v * v * 1.7, glint = pow(max(0.0, sin(s * 1.9 - time * 5.0)), 12.0);
  vec3 ink = mix(vec3(0.05, 0.02, 0.012), vec3(0.36, 0.1, 0.035), wash * round_), c = mix(ink, gold * (0.75 + 0.6 * wash + 1.4 * glint), scale_ * (0.65 + 0.35 * round_)); c = mix(c, mix(gold * vec3(1.0, 0.86, 0.62) * (0.55 + 0.5 * wash), ink, bars * 0.75), belly); c = mix(c, gold * (0.7 + 0.8 * fxNoise(vec2(s * 9.0, v * 5.0)) + glint), comb * 0.92);
  float edge = smoothstep(0.55, 0.66, abs(v)) * body; c = mix(c, gold * (0.9 + glint), edge * 0.8);
  float burn = fxFbm(vec2(s * 1.7, v * 1.6)) * 0.8 + 0.2 * fxNoise(vec2(s * 17.0, v * 9.0)) + 0.25 * (u - 0.5), left = smoothstep(gone * 1.5 - 0.2, gone * 1.5 - 0.08, burn), rim = left * (1.0 - smoothstep(0.0, 0.16, burn - gone * 1.5 + 0.08)) * step(0.001, gone); c += gold * rim * 3.0;
  float a = max(body, comb) * left * alpha * smoothstep(0.0, 0.06, u); if (a < 0.01) discard; gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** The golden dragon of a mo: a ribbon that is painted like a folk picture and winds upwards round the sticks. */
export function createDragon(parent: THREE.Object3D) {
  const shape = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(new Float32Array(MANY * 6), 3).setUsage(THREE.DynamicDrawUsage), way = new THREE.BufferAttribute(new Float32Array(MANY * 4), 2).setUsage(THREE.DynamicDrawUsage), far = new THREE.BufferAttribute(new Float32Array(MANY * 2), 1).setUsage(THREE.DynamicDrawUsage), index: number[] = [];
  for (let i = 1; i < MANY; i++) { const a = i * 2; index.push(a - 2, a - 1, a, a - 1, a + 1, a); }
  shape.setAttribute("position", place); shape.setAttribute("way", way); shape.setAttribute("length_", far); shape.setIndex(index);
  const uniforms = { gone: { value: 0 }, alpha: { value: 1 }, time: { value: 0 }, gold: { value: new THREE.Color(GOLD) } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: "attribute vec2 way; attribute float length_; varying vec2 at; varying float far; void main() { at = way; far = length_; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: fragment, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(shape, material); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.userData.unlit = mesh.userData.moves = true; parent.add(mesh);
  const points = Array.from({ length: MANY }, () => new THREE.Vector3()), along = new THREE.Vector3(), eye = new THREE.Vector3(), side = new THREE.Vector3(), tip = new THREE.Vector3(), turn = new THREE.Quaternion(), right = new THREE.Vector3(), up = new THREE.Vector3(), base = new THREE.Vector3();
  /** Its way: out of the sticks, round them in growing turns, and up towards the one who looks. */
  function wayAt(s: number, out: THREE.Vector3, seconds: number) {
    const a = -0.6 - s * TAU * 1.5, r = 0.55 + 2.55 * smooth(clamp(s * 1.05)) - 0.5 * smooth(clamp((s - 0.86) / 0.14)), wave = 0.09 * Math.sin(s * 23 - seconds * 6);
    return out.set(Math.cos(a) * (r + wave), 0.35 + 1.5 * s + 0.22 * Math.sin(a * 2 + 0.8), MIDDLE + 0.1 + Math.sin(a) * (r + wave) * 0.86);
  }
  return {
    begin() { mesh.visible = false; },
    /** `head` and `tail` are how far both ends have come along the way. */
    draw(camera: THREE.Camera, signs: Signs, { head, tail, gone = 0, alpha = 1, seconds }: { head: number; tail: number; gone?: number; alpha?: number; seconds: number }) {
      if (head - tail < 0.03 || alpha <= 0.01 || gone >= 1) return;
      mesh.visible = true; uniforms.gone.value = gone; uniforms.alpha.value = alpha; uniforms.time.value = seconds; base.setFromMatrixPosition(camera.matrixWorld);
      for (let i = 0; i < MANY; i++) wayAt(tail + (head - tail) * i / (MANY - 1), points[i], seconds);
      for (let i = 0; i < MANY; i++) {
        const u = i / (MANY - 1), half = 0.56 * Math.min(1, 0.05 + u * 1.9) * (1 - 0.3 * smooth(clamp((u - 0.72) / 0.28))) * Math.min(1, 0.35 + (head - tail) * 1.4);
        along.subVectors(points[Math.min(MANY - 1, i + 1)], points[Math.max(0, i - 1)]); side.crossVectors(along, eye.subVectors(base, points[i])).normalize().multiplyScalar(-half);
        for (const k of [0, 1]) { const s = k ? 1 : -1; place.setXYZ(i * 2 + k, points[i].x + side.x * s, points[i].y + side.y * s, points[i].z + side.z * s); way.setXY(i * 2 + k, u, s); far.setX(i * 2 + k, (tail + (head - tail) * u) * 14); }
      }
      place.needsUpdate = way.needsUpdate = far.needsUpdate = true;
      // The head faces the viewer and looks where the dragon flies.
      tip.copy(points[MANY - 1]); along.subVectors(tip, points[MANY - 5]); right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); const x = along.dot(right), y = along.dot(up), angle = Math.atan2(y, x), left = Math.abs(angle) > Math.PI / 2, size = 1.16 * Math.min(1, 0.4 + (head - tail) * 1.3);
      turn.setFromRotationMatrix(camera.matrixWorld); const dir = Math.hypot(x, y) || 1; tip.addScaledVector(right, x / dir * size * 0.5).addScaledVector(up, y / dir * size * 0.5 + size * 0.05);
      signs.draw("art", tip, { art: "head", size, color: 0xe6a63c, alpha, turn, spin: left ? -angle : angle, flip: left, gone, dark: 0.95, over: true });
    },
    /** A place on its body, for what falls off it. */
    at: (s: number, out: THREE.Vector3) => wayAt(s, out, 0),
    dispose() { mesh.removeFromParent(); shape.dispose(); material.dispose(); },
  };
}
export type Dragon = ReturnType<typeof createDragon>;
