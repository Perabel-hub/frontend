import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { hairOf } from "@/features/perabel/games/mahjong/cinematic/models/dragon";
import { clamp, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

const UPPER = 0.72, LOWER = 0.456, PALM = 0.165;
export type Stance = {
  /** Where the right hand holds the sword and where its point looks, in front of the god who looks along z; measured in the god's own size. */ hilt: THREE.Vector3; point: THREE.Vector3; /** Where the edge looks. */ edge?: THREE.Vector3;
  /** The left hand: at the sword as far as `both` says, and there otherwise. */ both: number; rest: THREE.Vector3;
  lean?: number; twist?: number; nod?: number; look?: number; /** Light in the eyes. */ eyes?: number; /** How far the blade burns. */ fire?: number; wind?: number;
};
/** The ancient god of war. His trunk is moved bone by bone; his arms find their own way to what the hands hold. */
export function createWargod(set: Stage, stock: Stock, { hair = "#1a0506", tip = "#b3261a", cape = "#6d0c0e" } = {}) {
  const group = new THREE.Group(), root = clone(stock.wargod!.scene), sword = stock["wargod-sword"]!.scene.clone(), { time } = set, sway = { value: v3() }, eyes = { value: 0 }, fire = { value: 0 }; group.add(root, sword); set.scene.add(group);
  root.traverse((one) => {
    const mesh = one as THREE.Mesh; if (!mesh.isMesh) return; const from = mesh.material as THREE.MeshStandardMaterial; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    if (from.name === "plume" || from.name === "beard") { mesh.material = hairOf(from, from.name === "plume" ? { hair, tip } : { hair: "#2b2724", tip: "#d9cfc0" }, sway, time, from.name === "plume" ? 1.1 : 0.45); return; }
    const made = from.clone(); mesh.material = made; if (!from.name.startsWith("body")) return;
    made.onBeforeCompile = (shader) => { shader.uniforms.eyes = eyes; shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 rest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nrest = position;"); shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 rest; uniform float eyes;").replace("#include <emissivemap_fragment>", "{ vec2 e = (vec2(abs(rest.x), rest.y) - vec2(0.066, 1.018)) / vec2(0.034, 0.017); float near = exp(-dot(e, e) * 0.9) * step(0.12, rest.z); totalEmissiveRadiance += (vec3(1.0, 0.55, 0.14) * smoothstep(0.35, 0.8, near) * 9.0 + vec3(1.0, 0.3, 0.05) * near * 0.8) * eyes; }"); };
  });
  sword.traverse((one) => { const mesh = one as THREE.Mesh; if (!mesh.isMesh) return; mesh.castShadow = true; const made = (mesh.material as THREE.MeshStandardMaterial).clone(); mesh.material = made; mesh.frustumCulled = false; made.onBeforeCompile = (shader) => { Object.assign(shader.uniforms, { fire, time }); shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 rest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nrest = position;"); shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 rest; uniform float fire, time;").replace("#include <emissivemap_fragment>", "{ float run = smoothstep(0.25, 0.4, rest.z) * smoothstep(fire * 2.9 + 0.1, fire * 2.9 - 0.35, rest.z); float rune = smoothstep(0.009, 0.003, abs(rest.y - 0.012 - 0.012 * sin(rest.z * 31.0))) * step(0.5, rest.z); totalEmissiveRadiance += vec3(1.0, 0.5, 0.13) * run * (0.28 + 1.8 * rune + 1.6 * smoothstep(0.045, 0.085, abs(rest.y - 0.02))) * (0.85 + 0.15 * sin(time * 9.0 - rest.z * 6.0)); }"); }; });
  // The cape hangs from both shoulders and lies in the wind.
  const W = 22, H = 26, cloth = new THREE.PlaneGeometry(1, 1, W, H), red = new THREE.MeshStandardMaterial({ color: cape, roughness: 0.78, side: THREE.DoubleSide });
  red.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 on;").replace("#include <begin_vertex>", "#include <begin_vertex>\non = uv;"); shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 on;").replace("#include <map_fragment>", "{ vec2 e = min(on, 1.0 - on) * vec2(1.0, 1.5); float rim = min(e.x, on.y * 1.5), band = smoothstep(0.03, 0.035, rim) * smoothstep(0.075, 0.07, rim), thin = smoothstep(0.088, 0.09, rim) * smoothstep(0.098, 0.096, rim); vec2 q = fract(on * vec2(7.0, 10.0)) - 0.5; float flower = smoothstep(0.03, 0.0, abs(length(q) - 0.26 - 0.06 * cos(atan(q.y, q.x) * 5.0))) * step(0.11, rim) * 0.35; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.42, 0.12), max(max(band, thin), flower)); if (rim < 0.004 + 0.03 * fract(sin(floor(on.x * 60.0) * 12.9) * 4375.5) * smoothstep(0.1, 0.0, on.y)) discard; }"); };
  const mantle = new THREE.Mesh(cloth, red), spots = cloth.attributes.position as THREE.BufferAttribute; spots.setUsage(THREE.DynamicDrawUsage); mantle.castShadow = mantle.receiveShadow = true; mantle.frustumCulled = false; group.add(mantle);
  const bone = (name: string) => root.getObjectByName(name) as THREE.Bone, all = { hips: bone("hips"), spine: bone("spine"), chest: bone("chest"), head: bone("head") }, arms = (["R", "L"] as const).map((side) => ({ s: side === "L" ? 1 : -1, upper: bone(`upper${side}`), lower: bone(`lower${side}`), hand: bone(`hand${side}`) }));
  root.updateMatrixWorld(true); const home = new Map<THREE.Object3D, { own: THREE.Quaternion; world: THREE.Quaternion }>(); root.traverse((one) => { if ((one as THREE.Bone).isBone) home.set(one, { own: one.quaternion.clone(), world: one.getWorldQuaternion(new THREE.Quaternion()) }); });
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4(), m2 = new THREE.Matrix4(), a = v3(), b = v3(), c = v3(), from = v3(), to = v3(), way = v3(), elbow = v3(), pole = v3(), grip = v3(), lower = v3(), palm = v3(), parent = new THREE.Quaternion();
  const turn = (one: THREE.Bone, x: number, y: number, z: number) => one.quaternion.copy(home.get(one)!.own).multiply(q.copy(home.get(one)!.world).invert().multiply(q2.setFromEuler(e.set(x, y, z))).multiply(home.get(one)!.world));
  /** Turns a bone so that what was along `dir0` and `up0` at rest is now along `dir` and `up`. */
  const aim = (one: THREE.Bone, dir0: THREE.Vector3, up0: THREE.Vector3, dir: THREE.Vector3, up: THREE.Vector3) => {
    const base = (x: THREE.Vector3, y: THREE.Vector3, into: THREE.Matrix4) => { a.copy(x).normalize(); b.copy(y).addScaledVector(a, -a.dot(y)).normalize(); c.crossVectors(a, b); return into.makeBasis(a, b, c); };
    base(dir, up, m); base(dir0, up0, m2); q.setFromRotationMatrix(m.multiply(m2.transpose())).multiply(home.get(one)!.world); one.parent!.getWorldQuaternion(parent); one.quaternion.copy(parent.invert().multiply(rootTurn).multiply(q)); one.updateMatrixWorld(true);
  }, rootTurn = new THREE.Quaternion(), inverse = new THREE.Matrix4(), Y = v3(0, 1), Z = v3(0, 0, 1), side0 = v3();
  function reach({ s, upper, lower: fore, hand }: (typeof arms)[number], target: THREE.Vector3, along: THREE.Vector3) {
    side0.set(s, 0, 0); upper.getWorldPosition(from).applyMatrix4(inverse); lower.copy(target).sub(from).normalize();
    for (let pass = 0; pass < 3; pass++) {
      palm.copy(lower).addScaledVector(along, -lower.dot(along)); if (palm.lengthSq() < 0.01) palm.copy(lower); palm.normalize(); to.copy(target).addScaledVector(palm, -PALM); way.subVectors(to, from); const far = clamp(way.length(), 0.35, UPPER + LOWER - 0.01); way.normalize(); to.copy(from).addScaledVector(way, far);
      // The elbow hangs down and outwards.
      pole.set(s * 0.75, -0.7, -0.35); pole.addScaledVector(way, -pole.dot(way)).normalize(); const x = (UPPER * UPPER - LOWER * LOWER + far * far) / (2 * far); elbow.copy(from).addScaledVector(way, x).addScaledVector(pole, Math.sqrt(Math.max(0, UPPER * UPPER - x * x))); lower.subVectors(to, elbow).normalize();
    }
    way.subVectors(elbow, from); pole.set(s * 0.9, 0.55, 0.1); aim(upper, side0, Y, way, pole); aim(fore, side0, Y, lower, pole); aim(hand, side0, Z, palm, along);
  }
  return {
    group, sword,
    draw(t: number, { hilt, point, edge, both, rest, lean = 0, twist = 0, nod = 0, look = 0, eyes: lit = 0, fire: hot = 0, wind = 0.5 }: Stance) {
      eyes.value = lit; fire.value = hot; const breath = Math.sin(t * 1.6) * 0.012;
      turn(all.spine, lean * 0.5 + breath, twist * 0.4, 0); turn(all.chest, lean * 0.5 - breath, twist * 0.6, 0); turn(all.head, nod - lean * 0.6, look - twist * 0.55, 0); group.updateMatrixWorld(true); group.getWorldQuaternion(rootTurn); inverse.copy(group.matrixWorld).invert();
      way.copy(point).normalize(); sword.position.copy(hilt); a.copy(edge ?? Y); c.crossVectors(a, way).normalize(); if (c.lengthSq() < 0.5) c.set(1, 0, 0); b.crossVectors(way, c); sword.quaternion.setFromRotationMatrix(m.makeBasis(c, b, way)); grip.copy(way); const along = grip.clone();
      reach(arms[0], hilt, along); const second = palm.copy(hilt).addScaledVector(along, -0.17).clone().lerp(rest, 1 - both), other = along.clone().lerp(Z, 1 - both).normalize(); reach(arms[1], second, other);
      sway.value.set(Math.sin(t * 2.1) * 0.06, 0.02, -0.12 - wind * 0.28);
      all.chest.getWorldPosition(from).applyMatrix4(inverse); const turned = twist;
      for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
        const u = i / W * 2 - 1, v = j / H, low = v * v, x = u * (0.44 + 0.62 * v ** 0.8), fold = Math.sin(u * 9 + Math.sin(v * 3 + t) * 0.6) * 0.06 * v + Math.sin(t * 3.2 - v * 5 + u * 2.2) * 0.13 * wind * v, y = 0.56 - 0.1 * u * u - v * (2.35 - wind * 0.75), z = -0.2 - 0.08 * (1 - u * u) - 0.22 * Math.sin(Math.min(1, v * 2.5) * 1.57) - low * wind * 1.5 + fold, k = (j * (W + 1) + i), r = turned * (1 - v * 0.7), cs = Math.cos(r), sn = Math.sin(r);
        spots.setXYZ(k, x * cs + z * sn + Math.sin(t * 1.7 - v * 3) * 0.14 * wind * v, y, -x * sn + z * cs);
      }
      spots.needsUpdate = true; cloth.computeVertexNormals();
    },
  };
}
export type Wargod = ReturnType<typeof createWargod>;
