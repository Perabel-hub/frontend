import * as THREE from "three";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { patch, type Patch, type Uniforms } from "@/features/perabel/games/mahjong/cinematic/materials/patch";
import { chance, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { simplex } from "@/features/perabel/games/yacht/effects/core/noise";

/** A broken rock: a rough ball that was cut by planes, so that it has faces, edges and a grain of its own. */
export function rockShape(seed: number, fine = 4, cuts = 11, rough = 0.12) {
  const shape = new THREE.IcosahedronGeometry(1, fine), spots = shape.attributes.position, p = v3(), planes = Array.from({ length: cuts }, (_, i) => { const z = chance(i, seed) * 2 - 1, a = chance(i, seed + 7) * Math.PI * 2, r = Math.sqrt(1 - z * z); return [v3(r * Math.cos(a), z, r * Math.sin(a)), 0.5 + 0.38 * chance(i, seed + 13)] as const; });
  for (let i = 0; i < spots.count; i++) { p.fromBufferAttribute(spots, i); p.multiplyScalar(1 + rough * simplex(p.x * 1.4 + seed * 9, p.y * 1.4, p.z * 1.4)); for (const [n, d] of planes) { const over = p.dot(n) - d; if (over > 0) p.addScaledVector(n, -over * 0.94); } p.multiplyScalar(1 + rough * 0.3 * simplex(p.x * 5, p.y * 5 + seed * 3, p.z * 5)); spots.setXYZ(i, p.x, p.y, p.z); }
  shape.computeVertexNormals(); return shape;
}
/** A crystal that grows from its foot to a point with slanting faces. */
export function crystalShape(sides = 6, seed = 1) {
  const spots: number[] = [], add = (...p: number[][]) => { for (const one of p) spots.push(...one); }, ring = (y: number, r: number, off = 0) => Array.from({ length: sides }, (_, i) => { const a = i / sides * Math.PI * 2; return [Math.cos(a) * r * (0.82 + 0.3 * chance(i, seed)), y + off * (chance(i, seed + 3) - 0.5), Math.sin(a) * r * (0.82 + 0.3 * chance(i, seed))]; }), low = ring(0, 0.16), mid = ring(0.42, 0.24), high = ring(0.78, 0.2, 0.16), tip = [0.03 * (chance(seed) - 0.5), 1, 0.03];
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; for (const [a, b] of [[low, mid], [mid, high]]) add(a[i], b[i], a[j], a[j], b[i], b[j]); add(high[i], tip, high[j]); }
  const shape = new THREE.BufferGeometry(); shape.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)); shape.computeVertexNormals(); return shape;
}
export const STONE: Patch = { color: "{ float worn = cxFbm(rest * 2.6 + own * 9.0), vein = smoothstep(0.03, 0.0, abs(cxFbm(rest * 1.7 + own * 20.0) - 0.5)); diffuseColor.rgb *= (0.5 + 0.85 * worn) * (0.8 + 0.35 * cxNoise(rest * 38.0)) * (0.75 + 0.5 * own) * (1.0 - 0.35 * vein); }", bump: "high = cxFbm(rest * 9.0 + own * 5.0) * 0.05 + cxNoise(rest * 45.0) * 0.006;" };
/** Ice: dark and blue inside, white where it is cracked, bright at its edges, and with the sky in its faces. */
export const ICE = (deep = "vec3(0.006, 0.07, 0.15)", clear = "vec3(0.42, 0.76, 0.95)"): Patch => ({ color: `float inside = cxFbm(rest * 2.1 + own * 7.0 - normalize(vViewPosition) * 0.5), crack = smoothstep(0.035, 0.0, abs(cxFbm(rest * 2.7 + own * 11.0 + normalize(vViewPosition) * 0.25) - 0.47)); diffuseColor.rgb = mix(${deep}, ${clear}, inside * inside * 0.75) + vec3(0.5, 0.65, 0.75) * crack * 0.5;`, bump: "high = cxFbm(rest * 5.0 + own * 3.0) * 0.03;", light: `{ vec3 seen = normalize(vViewPosition); float rim = pow(1.0 - abs(dot(seen, normal)), 2.4); vec3 bent = refract(-seen, normal, 0.76); float glint = pow(max(0.0, cxNoise(bent * 9.0 + rest * 4.0)), 7.0); totalEmissiveRadiance += ${clear} * (rim * 0.34 + glint * 2.2 + 0.012) + vec3(0.6, 0.85, 1.0) * crack * 0.07; }` });
export type Lie = { at: THREE.Vector3; size: THREE.Vector3 | number; turn?: THREE.Euler | THREE.Quaternion };
/** Many copies of one shape that are placed anew for every picture. */
export function createMany(set: Stage, shape: THREE.BufferGeometry, skin: THREE.Material, most: number, { shadow = true } = {}) {
  const mesh = new THREE.InstancedMesh(shape, skin, most), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3(); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; set.scene.add(mesh); let n = 0;
  return { mesh, most, begin() { n = 0; }, add({ at, size, turn }: Lie) { if (n >= most) return; if (typeof size === "number") s.setScalar(size); else s.copy(size); if (turn instanceof THREE.Euler) q.setFromEuler(turn); else if (turn) q.copy(turn); else q.identity(); mesh.setMatrixAt(n++, m.compose(at, q, s)); }, end() { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; } };
}
export const stoneSkin = (color: string, uniforms: Uniforms = {}, more: Patch = {}) => patch(new THREE.MeshStandardMaterial({ color, roughness: 0.86 }), uniforms, { ...STONE, ...more, color: `${STONE.color} ${more.color ?? ""}` });
