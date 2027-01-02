import * as THREE from "three";
import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

/** Rough stone whose cracks can fill with light. */
export function createStone({ tone = "#57524a", dark = "#15130f", light = "#ffb648", rim = "#8a97a8", key = "#ffe2b8", scale = 1.6 } = {}) {
  const uniforms = { tone: { value: new THREE.Color(tone) }, dark: { value: new THREE.Color(dark) }, light: { value: new THREE.Color(light) }, rim: { value: new THREE.Color(rim) }, key: { value: new THREE.Color(key) }, scale: { value: scale }, crack: { value: 0 }, glow: { value: 1 }, shown: { value: 1 }, time: { value: 0 }, fog: { value: 0 }, air: { value: new THREE.Color("#0c0d12") } };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: /* glsl */ `varying vec3 here, facing, seen; void main() { vec4 p = vec4(position, 1.0); mat4 m = modelViewMatrix; here = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)) + modelMatrix[3].xyz * 0.6;
#ifdef USE_INSTANCING
  m = modelViewMatrix * instanceMatrix; here += instanceMatrix[3].xyz * 0.0 + vec3(float(gl_InstanceID) * 3.7);
#endif
  p = m * p; seen = -p.xyz; facing = normalize(mat3(m) * normal); gl_Position = projectionMatrix * p; }`,
    fragmentShader: /* glsl */ `varying vec3 here, facing, seen; uniform vec3 tone, dark, light, rim, key, air; uniform float scale, crack, glow, shown, time, fog; ${fxNoise}
float rock(vec3 p) { return fxFbm(p.xy * 1.3 + p.z * 0.9) * 0.6 + fxFbm(p.zy * 2.9 + p.x * 1.7 + 4.0) * 0.4; }
void main() { vec3 p = here * scale; float h = rock(p); if (shown < 0.999 && fxFbm(p.xy * 1.7 + p.z) > shown * 1.2 - 0.05) discard;
  vec3 dx = dFdx(-seen), dy = dFdy(-seen), n = normalize(facing), v = normalize(seen); float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); n = normalize(abs(det) * n - 0.34 * sign(det) * (hx * r1 + hy * r2) / max(scale, 0.1));
  float lit = max(0.0, dot(n, normalize(vec3(-0.45, 0.75, 0.5)))), lines = abs(fxFbm(p.xy * 0.9 + p.z * 1.1 + 9.0) - 0.5), fine = abs(fxFbm(p.yz * 2.1 + p.x * 1.3) - 0.5), open = smoothstep(0.008 + 0.022 * crack, 0.0, lines) * step(0.01, crack) + 0.6 * smoothstep(0.02 * crack, 0.0, fine) * step(0.3, crack);
  vec3 color = mix(dark, tone, h * 1.3) * (0.16 + lit * 1.15) * mix(vec3(1.0), key, lit) + rim * pow(1.0 - max(0.0, dot(n, v)), 3.0) * 0.5; color *= 1.0 - 0.7 * smoothstep(0.03, 0.0, lines);
  color += light * open * glow * (1.0 + 0.4 * sin(time * 9.0 + p.y * 3.0)) + light * smoothstep(0.16, 0.0, lines) * crack * glow * 0.2; gl_FragColor = vec4(mix(color, air, fog), 1.0); ${fxOut} }` });
  return { material, uniforms, dispose() { material.dispose(); } };
}
/** One broken piece of rock. */
export function rockShape(seed = 1, detail = 2) {
  const shape = new THREE.IcosahedronGeometry(1, detail), at = shape.getAttribute("position") as THREE.BufferAttribute, p = new THREE.Vector3();
  const cuts = Array.from({ length: 9 }, (_, i) => { const a = Math.sin(seed * 12.9 + i * 78.2) * 43758.5, b = Math.sin(seed * 4.1 + i * 37.7) * 24634.6; return new THREE.Vector3(a - Math.floor(a) - 0.5, b - Math.floor(b) - 0.5, ((a * 7) % 1) * 0.5).normalize(); });
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); for (const [n, cut] of cuts.entries()) { const over = p.dot(cut) - (0.62 + 0.03 * n); if (over > 0) p.addScaledVector(cut, -over); } p.y *= 0.82; at.setXYZ(i, p.x, p.y, p.z); }
  shape.computeVertexNormals(); return shape;
}
/** Many rocks that are placed anew in every picture. */
export function createRocks(parent: THREE.Object3D, stone: ReturnType<typeof createStone>, most: number, seed = 1) {
  const shape = rockShape(seed), mesh = new THREE.InstancedMesh(shape, stone.material, most), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(); mesh.frustumCulled = false; mesh.count = 0; parent.add(mesh);
  return { mesh, begin() { mesh.count = 0; }, put(at: THREE.Vector3, x: number, y: number, z: number, size: number) { if (mesh.count < most && size > 0.001) mesh.setMatrixAt(mesh.count++, m.compose(at, q.setFromEuler(e.set(x, y, z)), s.setScalar(size))); }, end() { mesh.instanceMatrix.needsUpdate = true; }, dispose() { mesh.removeFromParent(); mesh.dispose(); shape.dispose(); } };
}
