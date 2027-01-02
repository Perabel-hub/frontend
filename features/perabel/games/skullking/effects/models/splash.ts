import * as THREE from "three";
import { FINISH, FX_NOISE } from "@/features/perabel/games/skullking/effects/core/glsl";
import type { Spot3 } from "@/features/perabel/games/skullking/effects/core/particles";

const AROUND = 72, UP = 14;
export type Splash = { /** Radius at its foot. */ size: number; /** How high it stands. */ high: number; /** How far it leans out. */ out: number; /** How far it has torn into drops, from 0 to 1. */ torn: number; color: THREE.Color; foam: THREE.Color; alpha?: number; seed?: number; /** Only this side stands, such as the front of a wave: its direction and how wide it is. */ side?: [way: number, wide: number] };
/** The wall of water that stands up around something which breaks through the surface: thin, with teeth that grow into jets and tear off. */
export function createSplashes(parent: THREE.Object3D, count: number) {
  const shape = new THREE.PlaneGeometry(1, 1, AROUND, UP);
  const pool = Array.from({ length: count }, () => {
    const uniforms = { size: { value: 1 }, high: { value: 1 }, flare: { value: 0 }, torn: { value: 0 }, time: { value: 0 }, seed: { value: 0 }, alpha: { value: 1 }, tone: { value: new THREE.Color() }, foam: { value: new THREE.Color() }, side: { value: new THREE.Vector2(0, 9) } };
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float size, high, flare, torn, time, seed; uniform vec2 side; varying vec2 at; varying float stands; varying vec3 look, face; ${FX_NOISE}
vec3 placeAt(float a, float v, out float h) {
  vec2 way = vec2(cos(a), sin(a)); float off = abs(mod(a - side.x + 9.42477796, 6.28318531) - 3.14159265), part = side.y > 4.0 ? 1.0 : smoothstep(side.y, side.y * 0.25, off);
  float tooth = pow(0.5 + 0.5 * simplex(way * 3.1 + seed), 1.5) * 1.15 + 0.25 * simplex(way * 7.0 - seed); h = high * part * (0.42 + 0.75 * tooth);
  float r = size * (1.0 + 0.1 * simplex(way * 1.7 + seed)) + flare * v * v * (0.55 + 0.6 * tooth) * part; float y = h * (v - 0.18 * v * v * flare);
  return vec3(way.x * r, y, way.y * r);
}
void main() { float a = uv.x * 6.28318531, h, none; at = vec2(a, uv.y); vec3 p = placeAt(a, uv.y, h), q = placeAt(a + 0.05, uv.y, none), s = placeAt(a, uv.y + 0.05, none); stands = h; face = normalize(normalMatrix * cross(q - p, s - p)); vec4 seen = modelViewMatrix * vec4(p, 1.0); look = seen.xyz; gl_Position = projectionMatrix * seen; }`,
      fragmentShader: `uniform float torn, time, seed, alpha, high; uniform vec3 tone, foam; varying vec2 at; varying float stands; varying vec3 look, face; ${FX_NOISE}
void main() {
  vec2 way = vec2(cos(at.x), sin(at.x)); float v = at.y, n = mist(vec2(at.x * 4.0, v * 2.4 - time * 2.6) + seed), fine = mist(vec2(at.x * 11.0, v * 5.0 - time * 4.0) - seed);
  float body = smoothstep(1.0, 0.82, v + (fine - 0.5) * 0.25) * smoothstep(0.02, 0.1, stands), hole = smoothstep(torn * 1.15 - 0.15, torn * 1.15, n * 0.8 + fine * 0.3 + (1.0 - v) * 0.15 + 0.04);
  vec3 side = normalize(face); if (!gl_FrontFacing) side = -side; vec3 eye = normalize(-look); float rim = pow(1.0 - abs(dot(side, eye)), 2.2), sun = pow(clamp(dot(reflect(-normalize(vec3(-0.35, 0.75, 0.55)), side), eye), 0.0, 1.0), 26.0), edge = smoothstep(0.62, 0.98, v + (fine - 0.5) * 0.3), lace = smoothstep(0.1, 0.0, abs(n * 0.8 + fine * 0.3 - torn * 1.15 - 0.08)) * step(0.02, torn);
  vec3 color = mix(tone * (0.45 + 0.6 * n), foam, clamp(edge * 0.85 + lace + rim * 0.35, 0.0, 1.0)) + sun * 1.5; float a = body * hole * clamp(0.3 + 0.28 * n + rim * 0.5 + edge * 0.6 + lace * 0.5 + sun, 0.0, 0.95) * alpha;
  if (a < 0.01) discard; gl_FragColor = vec4(color, a);${FINISH}}`,
    });
    const mesh = new THREE.Mesh(shape, material);
    mesh.frustumCulled = mesh.visible = false;
    mesh.renderOrder = 4;
    mesh.userData.unlit = mesh.userData.moves = true;
    parent.add(mesh);
    return { mesh, material, uniforms };
  });
  let used = 0, now = 0;
  return {
    meshes: pool.map(({ mesh }) => mesh),
    begin(time: number) { used = 0; now = time; for (const { mesh } of pool) mesh.visible = false; },
    draw(at: Spot3, { size, high, out, torn, color, foam, alpha = 1, seed = 0, side }: Splash) {
      const one = pool[used];
      if (!one || alpha <= 0.01 || high <= 0.01) return;
      used++;
      const { mesh, uniforms } = one;
      mesh.visible = true;
      mesh.position.set(at.x, at.y, at.z);
      uniforms.size.value = size; uniforms.high.value = high; uniforms.flare.value = out; uniforms.torn.value = torn; uniforms.time.value = now; uniforms.seed.value = seed; uniforms.alpha.value = alpha;
      uniforms.tone.value.copy(color); uniforms.foam.value.copy(foam); uniforms.side.value.set(side?.[0] ?? 0, side?.[1] ?? 9);
    },
    dispose() { shape.dispose(); for (const { mesh, material } of pool) { mesh.removeFromParent(); material.dispose(); } },
  };
}
