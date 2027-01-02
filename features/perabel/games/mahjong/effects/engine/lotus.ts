import * as THREE from "three";
import { fxNoise, fxOut } from "@/features/perabel/games/yacht/effects/shaders/noise";

const LAYERS = [[7, 0.5, 1], [9, 0.75, 0.8], [11, 1, 0.56], [13, 1.22, 0.3]] as const;
/** A flower of many petals that opens from its heart. Each petal has its own place, size and moment. */
export function createLotus(parent: THREE.Object3D, { low = "#b06a14", high = "#fff0bc", rim = "#ffb648" } = {}) {
  const total = LAYERS.reduce((sum, [count]) => sum + count, 0), shape = new THREE.PlaneGeometry(1, 1, 6, 10), at = shape.getAttribute("position") as THREE.BufferAttribute, seed = new Float32Array(total), layerOf: [number, number, number, number][] = [];
  for (let i = 0; i < at.count; i++) { const x = at.getX(i) * 2, y = at.getY(i) + 0.5, wide = 0.42 * Math.sin(Math.PI * y ** 0.72) ** 0.85; at.setXYZ(i, x * wide, y, 0.2 * (x * wide * 2) ** 2 + 0.24 * y * y - 0.06 * Math.exp(-((y - 1) ** 2) * 60)); }
  shape.computeVertexNormals();
  LAYERS.forEach(([count, long, lift], n) => { for (let i = 0; i < count; i++) layerOf.push([n, (i + n * 0.5) / count * 6.283, long, lift]); });
  for (let i = 0; i < total; i++) seed[i] = (i * 0.618) % 1;
  shape.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 1));
  const uniforms = { low: { value: new THREE.Color(low) }, high: { value: new THREE.Color(high) }, rim: { value: new THREE.Color(rim) }, glow: { value: 0.5 }, gone: { value: 0 }, time: { value: 0 } };
  const material = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, transparent: true, vertexShader: /* glsl */ `attribute float seed; varying vec2 at; varying vec3 facing, seen; varying float luck; void main() { at = uv; luck = seed; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); seen = -p.xyz; facing = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * p; }`,
    fragmentShader: /* glsl */ `varying vec2 at; varying vec3 facing, seen; varying float luck; uniform vec3 low, high, rim; uniform float glow, gone, time; ${fxNoise}
void main() { float burn = fxFbm(at * 4.0 + luck * 20.0); if (burn < gone * 1.2 - 0.1) discard; vec3 n = normalize(facing), v = normalize(seen); if (!gl_FrontFacing) n = -n;
  float vein = fxNoise(vec2((at.x - 0.5) * 46.0 * (1.3 - at.y * 0.5), at.y * 2.0)), back = pow(1.0 - abs(dot(n, v)), 2.2), lit = max(0.0, dot(n, normalize(vec3(-0.3, 0.8, 0.5)))) * 0.7 + 0.3;
  vec3 color = mix(low, high, smoothstep(0.05, 0.95, at.y) * 0.75 + vein * 0.25) * lit * (0.9 + 0.2 * luck); color += rim * (back * 1.5 + smoothstep(0.5, 0.0, at.y) * glow * 1.6 + pow(abs(at.x - 0.5) * 2.0, 8.0) * 0.8); color += high * pow(max(0.0, dot(reflect(-normalize(vec3(-0.3, 0.8, 0.5)), n), v)), 24.0) * 0.8;
  color += rim * 3.0 * smoothstep(0.1, 0.0, burn - gone * 1.2 + 0.1) * step(0.001, gone); gl_FragColor = vec4(color, 1.0); ${fxOut} }` });
  const mesh = new THREE.InstancedMesh(shape, material, total), group = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); mesh.frustumCulled = false; group.add(mesh); parent.add(group);
  return {
    group, uniforms,
    /** `open` goes from a bud at 0 to a flower at 1. */
    update(time: number, open: number) {
      uniforms.time.value = time;
      layerOf.forEach(([n, turn, long, lift], i) => { const u = Math.max(0, Math.min(1, open * 1.7 - (3 - n) * 0.02 - n * 0.18 - seed[i] * 0.12)), wide = 1 - (1 - u) ** 3 + 0.08 * Math.sin(u * 9) * (1 - u); e.set(THREE.MathUtils.lerp(0.06, 1.42 - lift * 1.05, wide) + 0.025 * Math.sin(time * 1.6 + i), turn + (1 - wide) * 0.7, 0, "YXZ"); q.setFromEuler(e); p.set(Math.sin(e.y) * 0.1, 0, Math.cos(e.y) * 0.1); mesh.setMatrixAt(i, m.compose(p, q, s.set(long * (0.7 + 0.3 * wide), long * (0.35 + 0.65 * Math.min(1, open * 2)), long))); });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { group.removeFromParent(); mesh.dispose(); shape.dispose(); material.dispose(); },
  };
}
