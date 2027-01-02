import * as THREE from "three";
import { FINISH, FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";
import type { Spot3 } from "@/features/perabel/games/skullking/effects/core/particles";

export type Arm = { /** Towards which side it bends, in radians. */ way: number; long: number; thick: number; /** How much of it has come out. */ grow: number; /** How much it is bent, in radians at its end; its tip rolls in by `roll` more. */ bend: number; roll: number; /** How far it lies down from upright at its foot. */ low?: number; seed: number };
/** Arms of a kraken. Each is a tube along a curve that bends more and more towards its tip, with a wave that runs up in it, and suckers on its inner side. */
export function createArms(parent: THREE.Object3D, most: number) {
  const tube = new THREE.CylinderGeometry(1, 1, 1, 14, 44, true).translate(0, 0.5, 0), shape = new THREE.InstancedBufferGeometry(), time = { value: 0 };
  shape.index = tube.index; shape.setAttribute("position", tube.attributes.position);
  const part = (name: string) => { const made = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); shape.setAttribute(name, made); return made; }, root = part("root"), make = part("make"), curve = part("curve");
  const material = new THREE.ShaderMaterial({
    uniforms: { time },
    vertexShader: `attribute vec4 root, make, curve; uniform float time; varying vec3 face, look; varying vec2 along; varying float inner, wide;
/** How far the arm leans at s. */
float leans(float s) { return curve.w + curve.x * s * s + curve.y * s * s * s * s * s + 0.16 * sin(time * 2.6 - s * 5.0 + curve.z) * s; }
void main() {
  float s = position.y * make.z, a = make.w, c = cos(a), d = sin(a); vec2 mid = vec2(0.0);
  for (int i = 0; i < 9; i++) { float l = leans(s * (float(i) + 0.5) / 9.0); mid += vec2(sin(l), cos(l)) * s / 9.0; }
  float l = leans(s), sway = sin(time * 2.1 - s * 6.0 + curve.z * 1.7) * 0.12 * s; mid *= make.x; float u = s / max(make.z, 0.01), t = make.y * (pow(1.0 - s * 0.97, 0.8) + 0.03) * smoothstep(0.0, 0.25, make.z) * (1.0 + 0.05 * sin(s * 70.0)) * smoothstep(1.0, 0.97, u);
  vec3 front = vec3(cos(l), -sin(l), 0.0), ring = front * position.x + vec3(0.0, 0.0, 1.0) * position.z, p = vec3(mid.x, mid.y, sway * make.x) + ring * t;
  mat3 turn = mat3(c, 0.0, d, 0.0, 1.0, 0.0, -d, 0.0, c); face = normalize(normalMatrix * turn * ring); inner = position.x; along = vec2(s, atan(position.z, position.x)); wide = t / max(make.x, 0.01);
  vec4 seen = modelViewMatrix * vec4(root.xyz + turn * p, 1.0); look = seen.xyz; gl_Position = projectionMatrix * seen;
}`,
    fragmentShader: `uniform float time; varying vec3 face, look; varying vec2 along; varying float inner, wide; ${FX_NOISE}
void main() {
  vec3 side = normalize(face), eye = normalize(-look); float belly = smoothstep(0.42, 0.68, inner), n = mist(vec2(along.x * 14.0, along.y * 2.2)), spots = smoothstep(0.62, 0.72, mist(vec2(along.x * 34.0, along.y * 5.0)));
  float k = along.x * 17.0 + step(0.0, along.y) * 0.5; vec2 cup = vec2(fract(k) - 0.5, (abs(along.y) - 0.36) * 2.1); float ring = length(cup), lip = smoothstep(0.42, 0.34, ring) * smoothstep(0.17, 0.25, ring), pit = smoothstep(0.22, 0.15, ring);
  vec3 skin = mix(vec3(0.07, 0.006, 0.03), vec3(0.3, 0.022, 0.05), n) * (1.0 - spots * 0.55), under = mix(vec3(0.5, 0.2, 0.17), vec3(0.95, 0.68, 0.5), lip); under = mix(under, vec3(0.1, 0.01, 0.02), pit); skin = mix(skin, under, belly);
  vec3 bent = normalize(side + (n - 0.5) * 0.5 * (1.0 - belly)); float lit = clamp(dot(side, normalize(vec3(-0.45, 0.65, 0.6))), 0.0, 1.0), rim = pow(1.0 - abs(dot(side, eye)), 2.6), wet = pow(clamp(dot(reflect(-normalize(vec3(-0.35, 0.6, 0.7)), bent), eye), 0.0, 1.0), 34.0);
  gl_FragColor = vec4(skin * (0.22 + 1.05 * lit) + vec3(0.1, 0.34, 0.55) * rim * 0.22 + vec3(0.85, 0.95, 1.0) * wet * 0.9, 1.0);${FINISH}}`,
  });
  const mesh = new THREE.Mesh(shape, material);
  mesh.frustumCulled = mesh.visible = false;
  mesh.userData.unlit = mesh.userData.moves = true;
  parent.add(mesh);
  return {
    mesh,
    begin(now: number) { time.value = now; shape.instanceCount = 0; mesh.visible = false; },
    draw(at: Spot3, { way, long, thick, grow, bend, roll, low = 0, seed }: Arm) {
      const i = shape.instanceCount;
      if (i >= most || grow <= 0.01) return;
      shape.instanceCount++;
      mesh.visible = true;
      root.setXYZW(i, at.x, at.y, at.z, 0); make.setXYZW(i, long, thick, grow, way); curve.setXYZW(i, bend, roll, seed, low);
    },
    end() { if (mesh.visible) root.needsUpdate = make.needsUpdate = curve.needsUpdate = true; },
    dispose() { mesh.removeFromParent(); tube.dispose(); shape.dispose(); material.dispose(); },
  };
}
