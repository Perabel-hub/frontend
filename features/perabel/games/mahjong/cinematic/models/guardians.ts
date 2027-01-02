import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Shape, Stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { meshes, patch, shadowOf } from "@/features/perabel/games/mahjong/cinematic/materials/patch";
import { hairOf } from "@/features/perabel/games/mahjong/cinematic/models/dragon";
import { smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

/** A guardian of stone: light runs through its cracks, its eyes open, and it can raise and turn its head although it has no bones. */
export function createLion(set: Stage, stock: Stock, kind: 0 | 1 | 2 | 3, { light = "#8d4dff", eye = "#d9b8ff" } = {}) {
  const group = new THREE.Group(), root = stock[`lion${kind}` as Shape]!.scene.clone(), uniforms = { time: set.time, crack: { value: 0 }, eyes: { value: 0 }, bend: { value: new THREE.Vector2() }, lightTone: { value: new THREE.Color(light) }, eyeTone: { value: new THREE.Color(eye) }, own0: { value: kind * 3.7 } }; group.add(root); set.scene.add(group);
  const plan = {
    head: "uniform float time, crack, eyes, own0; uniform vec2 bend; uniform vec3 lightTone, eyeTone;\nvec3 raised(vec3 p, float much) { p.yz = cxTurn(bend.x * much) * p.yz; p.xz = cxTurn(bend.y * much) * p.xz; return p; }",
    turn: "float lifted = smoothstep(0.12, 0.52, position.y) * smoothstep(-0.55, 0.05, position.z); objectNormal = raised(objectNormal, lifted);", move: "{ vec3 pivot = vec3(0.0, 0.24, -0.02); transformed = raised(transformed - pivot, lifted) + pivot; }",
    color: "vec3 vein = rest * 2.1 + own0; float n1 = abs(cxFbm(vein + cxNoise(vein * 1.7) * 0.8) - 0.47), n2 = abs(cxFbm(vein * 2.3 + 9.0) - 0.47), line = min(n1, n2 * 2.2 + 0.006), reach = smoothstep(crack * 3.1 - 1.3, crack * 3.1 - 1.9, rest.y + (cxNoise(vein * 0.8) - 0.5) * 0.9), crackIn = smoothstep(0.0085, 0.002, line) * reach; diffuseColor.rgb *= 1.0 - 0.8 * crackIn;",
    metal: "float eyed = smoothstep(0.35, 0.8, texture2D(metalnessMap, vMetalnessMapUv).b); metalnessFactor = 0.0;",
    bump: "high = cxFbm(rest * 26.0) * 0.010 - smoothstep(0.02, 0.0, line) * reach * 0.02; much = 0.9;",
    light: "float pulse = 0.75 + 0.35 * sin(time * 2.6 - rest.y * 4.0 + own0); totalEmissiveRadiance += lightTone * (crackIn * 2.7 + smoothstep(0.05, 0.0, line) * reach * 0.07) * pulse * step(0.001, crack) + eyeTone * eyed * eyes * 2.6; totalEmissiveRadiance += lightTone * eyes * 0.3 * exp(-dot(vec3(abs(rest.x) - 0.17, rest.y - 0.73, rest.z - 0.56), vec3(abs(rest.x) - 0.17, rest.y - 0.73, rest.z - 0.56)) * 50.0);",
  };
  meshes(root, (mesh) => { mesh.material = patch(mesh.material.clone(), uniforms, plan); mesh.customDepthMaterial = shadowOf(uniforms, plan); });
  return { group, draw({ crack = 0, eyes = 0, nod = 0, look = 0 }: { crack?: number; eyes?: number; nod?: number; look?: number }) { uniforms.crack.value = crack; uniforms.eyes.value = eyes; uniforms.bend.value.set(nod, look); } };
}
const turned = (root: THREE.Object3D) => { const home = new Map<string, THREE.Quaternion>(), bones = new Map<string, THREE.Bone>(), world = new Map<string, THREE.Quaternion>(); root.updateMatrixWorld(true); root.traverse((one) => { if ((one as THREE.Bone).isBone) { bones.set(one.name, one as THREE.Bone); home.set(one.name, one.quaternion.clone()); world.set(one.name, one.getWorldQuaternion(new THREE.Quaternion())); } }); const q = new THREE.Quaternion(), e = new THREE.Euler(), base = new THREE.Quaternion();
  /** Turns a bone around the axes of the animal, not its own. */
  return (name: string, x: number, y = 0, z = 0) => { const one = bones.get(name); if (one) one.quaternion.copy(home.get(name)!).multiply(base.copy(world.get(name)!).invert()).multiply(q.setFromEuler(e.set(x, y, z))).multiply(world.get(name)!); }; };
/** The white tiger. It runs on four legs with two joints each, and its coat is made of thin layers that end at different heights. */
export function createTiger(set: Stage, stock: Stock, { glow = "#8fd0ff" } = {}) {
  const group = new THREE.Group(), root = clone(stock.tiger!.scene), sway = { value: v3() }, uniforms = { glowTone: { value: new THREE.Color(glow) }, glowing: { value: 0 } }, turn = turned(root), coats = set.tier.specks >= 1 ? 9 : set.tier.specks > 0.5 ? 5 : 0, own: THREE.SkinnedMesh[] = []; group.add(root); set.scene.add(group);
  const light = "float eyed = smoothstep(0.35, 0.8, texture2D(metalnessMap, vMetalnessMapUv).b); { vec2 to = vec2(rest.z - 1.315 + (abs(rest.x) - 0.15) * 0.6, rest.y - 0.582) / 0.031; float r = length(to); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.02), glowTone * 0.7, smoothstep(0.3, 0.42, r)) * smoothstep(1.3, 0.8, r), eyed); totalEmissiveRadiance += glowTone * eyed * (0.3 + glowing * 3.0) * smoothstep(0.3, 0.45, r) * smoothstep(1.3, 0.7, r); } totalEmissiveRadiance += glowTone * glowing * 0.35 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0) + diffuseColor.rgb * 0.05;";
  meshes(root, (mesh) => { if (mesh.material.name === "ruff") { mesh.material = hairOf(mesh.material, { hair: "#b8b0a2", tip: "#ffffff" }, sway, set.time, 0.35) as never; return; } own.push(mesh as never); mesh.material = patch(mesh.material.clone(), uniforms, { head: "uniform vec3 glowTone; uniform float glowing;", metal: "metalnessFactor = 0.0;", light }); });
  for (const mesh of own) for (let i = 1; i <= coats; i++) {
    const u = i / coats, coat = new THREE.SkinnedMesh(mesh.geometry, patch((mesh.material as unknown as THREE.MeshStandardMaterial).clone(), uniforms, { head: "uniform vec3 glowTone; uniform float glowing;", move: `{ float furry = smoothstep(0.0, 0.1, distance(position, vec3(sign(position.x) * 0.13, 0.57, 1.33)) - 0.06) * smoothstep(1.5, 1.25, position.z); transformed += (objectNormal + vec3(0.0, -0.45, -0.6) * ${(u * u).toFixed(3)}) * ${(u * 0.034).toFixed(4)} * furry; }`, color: `{ float strand = cxNoise(rest * 105.0), long = cxNoise(rest * 24.0); if (strand * (0.7 + 0.6 * long) < ${(0.2 + 0.5 * u).toFixed(3)} || texture2D(metalnessMap, vMetalnessMapUv).b > 0.15 || diffuseColor.r > diffuseColor.g * 1.5) discard; diffuseColor.rgb *= ${(0.62 + 0.5 * u).toFixed(3)}; }`.replace(/\blong\b/g, "lengthy"), metal: "metalnessFactor = 0.0;", light: "totalEmissiveRadiance += diffuseColor.rgb * 0.06 + glowTone * glowing * 0.3 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);" }));
    coat.bind(mesh.skeleton, mesh.bindMatrix); coat.frustumCulled = false; coat.receiveShadow = true; mesh.parent!.add(coat); coat.position.copy(mesh.position); coat.quaternion.copy(mesh.quaternion); coat.scale.copy(mesh.scale);
  }
  return {
    group, glowing: uniforms.glowing,
    /** `beat` counts leaps, `run` tells how wide they are, `roar` opens the mouth. */
    draw(t: number, { beat, run = 1, roar = 0, look = 0, nod = 0, crouch = 0 }: { beat: number; run?: number; roar?: number; look?: number; nod?: number; crouch?: number }) {
      const a = beat * TAU, s = (late: number) => Math.sin(a - late), c = (late: number) => Math.max(0, Math.cos(a - late));
      // The spine draws together and stretches; hind and front legs follow each other.
      const draw = s(0) * run; turn("body", draw * 0.16 + crouch * 0.1); turn("chest", -draw * 0.3 - crouch * 0.12); turn("head", draw * 0.14 + nod - roar * 0.18, look, 0); turn("jaw", 0.1 + roar * 0.5); root.position.y = 0.14 * run * Math.sin(a + 0.6) - crouch * 0.12;
      for (const [side, late] of [["L", 0], ["R", 0.45]] as const) { const hind = s(0.2 + late) * run, fore = s(3.3 + late) * run; turn(`hind${side}`, -hind * 0.75 - crouch * 0.5); turn(`hind${side}2`, c(0.4 + late) * 0.7 * run + crouch * 0.85); turn(`fore${side}`, -fore * 0.62 + crouch * 0.35); turn(`fore${side}2`, -c(3.2 + late) * 0.62 * run - crouch * 0.6); }
      turn("tail", 0.3 * Math.sin(t * 1.7) * 0.4 + draw * 0.3, Math.sin(t * 2.1) * 0.35); turn("tip", Math.sin(t * 2.3 - 1) * 0.3, Math.sin(t * 2.1 - 0.9) * 0.5); sway.value.set(Math.sin(t * 2) * 0.03, 0, -0.1 * run);
    },
  };
}
/** The black tortoise. The snake that winds around it is made by `createDragon`. */
export function createTurtle(set: Stage, stock: Stock, { glow = "#54d8c0" } = {}) {
  const group = new THREE.Group(), root = clone(stock.turtle!.scene), turn = turned(root), uniforms = { time: set.time, glowTone: { value: new THREE.Color(glow) }, glowing: { value: 0 }, wet: { value: 1 } }; group.add(root); set.scene.add(group);
  meshes(root, (mesh) => { mesh.material = patch(mesh.material.clone(), uniforms, { head: "uniform vec3 glowTone; uniform float glowing, wet, time;", color: "float gilt = smoothstep(0.1, 0.3, diffuseColor.r - diffuseColor.b) * smoothstep(-0.35, -0.2, rest.y) * step(rest.z, 1.2);", metal: "float eyed = smoothstep(0.35, 0.8, metalnessFactor); metalnessFactor = gilt * 0.8;", rough: "{ float run = cxNoise(vec3(rest.x * 9.0, rest.y * 2.0 + time * 0.9, rest.z * 9.0)); roughnessFactor = mix(roughnessFactor, 0.08 + 0.2 * run, wet * 0.75); }", bump: "high = cxFbm(rest * 20.0) * 0.006;", light: "totalEmissiveRadiance += glowTone * (gilt * glowing * 1.6 + eyed * (0.6 + glowing * 4.0));" }); });
  return { group, glowing: uniforms.glowing, draw(t: number, { roar = 0, look = 0, nod = 0 }: { roar?: number; look?: number; nod?: number }) { turn("head", nod + 0.06 * Math.sin(t * 1.1) - roar * 0.2, look + 0.1 * Math.sin(t * 0.8)); turn("jaw", 0.05 + smooth(roar) * 0.5); } };
}
