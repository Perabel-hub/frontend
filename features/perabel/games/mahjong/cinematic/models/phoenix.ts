import * as THREE from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { meshes, patch } from "@/features/perabel/games/mahjong/cinematic/materials/patch";
import { hairOf } from "@/features/perabel/games/mahjong/cinematic/models/dragon";
import { chance, clamp, mix, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

export type Plumage = { /** From the root of a feather to its end. */ root: string; mid: string; tip: string; rim: string; glow: string; /** The spots at the end of the tail. */ eye: string; ring: string; metal?: number; rough?: number; /** As if cut from a stone that light goes through. */ clear?: boolean };
/** One feather: a shaft and a vane that is arched across and along. x goes from -1 to 1 and y from 0 to 1. */
export function featherShape(across = 6, along = 12) {
  const spots: number[] = [], index: number[] = [];
  for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) { spots.push(i / across * 2 - 1, j / along, 0); if (i < across && j < along) { const a = j * (across + 1) + i, b = a + across + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } }
  const shape = new THREE.BufferGeometry(); shape.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)); shape.setAttribute("normal", new THREE.Float32BufferAttribute(spots.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); shape.setIndex(index); return shape;
}
/** How a feather looks, by `q`: across from -1 to 1 and along from 0 to 1. `f.x` tells which feather it is, and `eyed` gives it a spot at its end. */
const LOOK = /* glsl */ `
  float side = abs(q.x), slant = q.y * 46.0 * longer + side * 5.0, barb = 0.5 + 0.5 * sin(slant * 6.2832), fine = cxNoise(vec3(slant * 0.7, q.x * 3.0, f.x * 40.0)), shaft = smoothstep(0.075, 0.03, side * (0.5 + q.y));
  // The vane is torn here and there, as that of a real feather.
  float torn = smoothstep(0.78, 0.84, cxNoise(vec3(floor(q.y * 9.0 * longer + side * 0.9 + f.x * 50.0) * 7.1, sign(q.x) * 3.0, f.x * 91.0))) * smoothstep(0.35, 0.95, side);
  if (torn * (0.4 + fine) > 0.52) discard;
  vec3 tone = mix(mix(rootTone, midTone, smoothstep(0.0, 0.45, q.y)), tipTone, smoothstep(0.5, 1.0, q.y + side * 0.12)) * (0.62 + 0.42 * barb * away + 0.2 * fine) * (0.8 + 0.4 * f.x);
  float edge = smoothstep(0.72, 0.97, side) * 0.7 + smoothstep(0.93, 1.0, q.y); tone = mix(tone, rimTone, clamp(edge, 0.0, 1.0) * 0.75); tone = mix(tone, rimTone * 1.1, shaft * 0.8);
  if (eyed > 0.5) { vec2 e = vec2(q.x * 0.92, (q.y - 0.915) * 11.0); float r = length(e), heart = length(e - vec2(0.0, 0.12)); vec3 spot = mix(rimTone, eyeTone, smoothstep(0.86, 0.72, r)); spot = mix(spot, ringTone, smoothstep(0.58, 0.5, heart)); spot = mix(spot, eyeTone * 0.22, smoothstep(0.3, 0.24, heart)); tone = mix(tone, spot * (0.7 + 0.5 * barb), smoothstep(1.0, 0.9, r)); }
`;
export function featherSkin(set: Stage, coat: Plumage, tail: boolean) {
  const dye = (name: string) => ({ value: new THREE.Color(name) }), glowing = { value: 0 }, uniforms = { time: set.time, glowing, rootTone: dye(coat.root), midTone: dye(coat.mid), tipTone: dye(coat.tip), rimTone: dye(coat.rim), glowTone: dye(coat.glow), eyeTone: dye(coat.eye), ringTone: dye(coat.ring) };
  const plan = {
    head: "uniform float time, glowing; uniform vec3 rootTone, midTone, tipTone, rimTone, glowTone, eyeTone, ringTone;", varying: "varying vec2 q; varying vec2 f;",
    vertex: tail ? "attribute vec3 look;" : "attribute vec4 look;",
    turn: tail ? "q = look.xy; f = vec2(look.z, 1.0);" : "q = position.xy; f = look.xy; float vane = smoothstep(0.0, 0.16, q.y) * sqrt(max(0.0, 1.0 - pow(q.y, 5.0))) * (0.78 + 0.22 * q.y); objectNormal = normalize(vec3(q.x * 0.35 * (1.0 - q.y * 0.4), 2.0 * look.z * q.y * 0.4, 1.0));",
    // A feather bends under the air, its end flutters, and the vane is arched across.
    move: tail ? "" : "transformed.x *= vane; transformed.z = look.z * q.y * q.y * 0.5 - q.x * q.x * vane * 0.16 * look.w + 0.012 * sin(time * 17.0 + look.x * 60.0) * q.y * q.y;",
    color: `float away = smoothstep(0.9, 0.3, fwidth(q.y * ${tail ? "260.0" : "46.0"})), longer = ${tail ? "5.5" : "1.0"}, eyed = ${tail ? "1.0" : "0.0"}; ${LOOK} diffuseColor.rgb = tone;`,
    bump: `high = (0.5 + 0.5 * sin((q.y * ${tail ? "253.0" : "46.0"} + abs(q.x) * 5.0) * 6.2832)) * 0.004 * smoothstep(0.9, 0.3, fwidth(q.y * ${tail ? "260.0" : "46.0"}));`,
    light: `float rimmed = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0); totalEmissiveRadiance += glowTone * glowing * (0.10 + 0.5 * edge + 0.5 * rimmed + shaft * 0.5) * (0.6 + 0.5 * q.y)${coat.clear ? " + diffuseColor.rgb * (0.22 + 0.5 * rimmed)" : " + diffuseColor.rgb * 0.06"};`,
  };
  return { glowing, skin: patch(new THREE.MeshStandardMaterial({ roughness: coat.rough ?? 0.42, metalness: coat.metal ?? 0.35, side: THREE.DoubleSide }), uniforms, plan) };
}
export type Flight = { at: THREE.Vector3; turn: THREE.Quaternion; size?: number; /** Where it is in the beat of its wings, in turns, and how far they go. */ beat: number; force?: number; /** From folded to wide open. */ spread?: number; /** The neck: how far it is stretched, and where the head looks. */ neck?: number; look?: number; nod?: number; /** Which way the air carries the tail, seen from the bird. */ wind?: THREE.Vector3; glow?: number; /** How far the tail is opened. */ fan?: number };
const HAND = 11, ARM = 15, ROWS = 4, ROW = 22, PER = HAND + ARM + ROWS * ROW, TAILS = 11, LINKS = 34;
/** A bird of the sky with a sculpted body. More than two hundred feathers lie on the bones of its wings, and eleven long ones follow it. */
export function createPhoenix(set: Stage, stock: Stock, coat: Plumage, { long = 5.2, tone = "#ffffff" } = {}) {
  const group = new THREE.Group(), root = clone(stock.phoenix!.scene), sway = { value: v3() }, wings = featherSkin(set, coat, false), train = featherSkin(set, coat, true), dye = { lowTone: { value: new THREE.Color(coat.root) }, highTone: { value: new THREE.Color(coat.mid).multiply(new THREE.Color(tone)) }, rimTone: { value: new THREE.Color(coat.rim) }, glowTone: { value: new THREE.Color(coat.glow) }, glowing: wings.glowing }; group.add(root); set.scene.add(group);
  meshes(root, (mesh) => {
    if (mesh.material.name === "crest") { mesh.material = hairOf(mesh.material, { hair: coat.mid, tip: coat.rim }, sway, set.time, 0.7) as never; return; }
    // Bright and grey is plumage; what Blender has given a colour of its own keeps it.
    mesh.material = patch(mesh.material.clone(), dye, { head: "uniform vec3 lowTone, highTone, rimTone, glowTone; uniform float glowing;", color: "float worn = dot(diffuseColor.rgb, vec3(0.333)), coloured = smoothstep(0.03, 0.1, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); diffuseColor.rgb = mix(mix(lowTone * 0.7, mix(highTone, rimTone, smoothstep(0.55, 0.95, worn) * 0.5), smoothstep(0.05, 0.6, worn)), diffuseColor.rgb, coloured);", metal: `metalnessFactor = ${(coat.metal ?? 0.35).toFixed(2)} * (1.0 - coloured);`, light: `totalEmissiveRadiance += glowTone * glowing * (1.0 - coloured) * (0.06 + 0.4 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5))${coat.clear ? " + diffuseColor.rgb * 0.25" : ""};` });
  });
  const plain = set.tier.specks < 0.5, shape = featherShape(plain ? 2 : 6, plain ? 6 : 12), look = new THREE.InstancedBufferAttribute(new Float32Array(PER * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage); shape.setAttribute("look", look);
  const fan = new THREE.InstancedMesh(shape, wings.skin, PER * 2); fan.instanceMatrix.setUsage(THREE.DynamicDrawUsage); fan.castShadow = fan.receiveShadow = true; fan.frustumCulled = false; group.add(fan);
  const SIDES = 4, tails = new THREE.BufferGeometry(), places = new THREE.BufferAttribute(new Float32Array(TAILS * (LINKS + 1) * (SIDES + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage), norms = new THREE.BufferAttribute(new Float32Array(places.array.length), 3).setUsage(THREE.DynamicDrawUsage), looks: number[] = [], faces: number[] = [];
  for (let n = 0; n < TAILS; n++) for (let i = 0; i <= LINKS; i++) for (let k = 0; k <= SIDES; k++) { looks.push(k / SIDES * 2 - 1, i / LINKS, chance(n, 3)); if (i < LINKS && k < SIDES) { const a = (n * (LINKS + 1) + i) * (SIDES + 1) + k, b = a + SIDES + 1; faces.push(a, a + 1, b, b, a + 1, b + 1); } }
  tails.setAttribute("position", places); tails.setAttribute("normal", norms); tails.setAttribute("look", new THREE.Float32BufferAttribute(looks, 3)); tails.setIndex(faces); const streamers = new THREE.Mesh(tails, train.skin); streamers.castShadow = true; streamers.frustumCulled = false; group.add(streamers);
  const bone = (name: string) => root.getObjectByName(name) as THREE.Bone, bones = { neck: bone("neck"), throat: bone("throat"), head: bone("head"), legs: bone("legs") }, home = Object.fromEntries(Object.entries(bones).map(([name, one]) => [name, one.quaternion.clone()])) as Record<keyof typeof bones, THREE.Quaternion>, q = new THREE.Quaternion(), e = new THREE.Euler();
  bones.neck.scale.y = 0.84; bones.throat.scale.y = 0.8; bones.head.scale.set(1.25, 1.25 / 0.67, 1.25);
  const turn = (name: keyof typeof bones, x: number, y = 0, z = 0) => bones[name].quaternion.copy(home[name]).multiply(q.setFromEuler(e.set(x, y, z)));
  const shoulder = v3(), elbow = v3(), wrist = v3(), end = v3(), d1 = v3(), d2 = v3(), d3 = v3(), up = v3(), back = v3(), from = v3(), way = v3(), across = v3(), normal = v3(), m = new THREE.Matrix4(), still = v3(0, 0, 0), tipHand = [v3(), v3()];
  return {
    group, glowing: wings.glowing, /** The ends of both wings, in the world. */ tips: tipHand,
    draw(t: number, { at, turn: facing, size = 1, beat, force = 1, spread = 1, neck = 0, look: aside = 0, nod = 0, wind = still, glow = 0, fan: open = 1 }: Flight) {
      group.position.copy(at); group.quaternion.copy(facing); group.scale.setScalar(size); wings.glowing.value = train.glowing.value = glow;
      const flap = Math.sin(beat * TAU), after = Math.sin(beat * TAU - 0.75), last = Math.sin(beat * TAU - 1.35), fast = Math.cos(beat * TAU), s = smooth(clamp(spread));
      turn("neck", 0.55 * neck, aside * 0.25); turn("throat", -0.25 * neck + Math.sin(t * 1.3) * 0.04, aside * 0.35); turn("head", -0.3 * neck + nod, aside * 0.4); turn("legs", -1.25); sway.value.set(wind.x * 0.3, wind.y * 0.3 + 0.03, -0.12);
      let n = 0;
      for (const side of [-1, 1]) {
        shoulder.set(side * 0.2, 0.13 - flap * 0.02 * force, 0.2);
        const a1 = force * flap * 0.62 + mix(0.1, 0.16, s), a2 = a1 * 0.55 + force * after * 0.5 - 0.06, a3 = a2 * 0.6 + force * last * 0.72 + 0.1;
        // Upper arm, lower arm and hand, each of them later than the one before it.
        d1.set(side * mix(0.25, 1, s) * Math.cos(a1), Math.sin(a1), mix(-1, -0.18, s)).normalize(); d2.set(side * mix(0.35, 1, s) * Math.cos(a2), Math.sin(a2), mix(0.95, 0.3, s)).normalize(); d3.set(side * mix(0.15, 1, s) * Math.cos(a3), Math.sin(a3), mix(-1, -0.34, s)).normalize();
        elbow.copy(shoulder).addScaledVector(d1, 0.74); wrist.copy(elbow).addScaledVector(d2, 1.08); end.copy(wrist).addScaledVector(d3, 0.78); tipHand[side < 0 ? 0 : 1].copy(end).addScaledVector(d3, 1.2).applyMatrix4(m.compose(group.position, group.quaternion, group.scale));
        const lay = (spot: THREE.Vector3, along: THREE.Vector3, top: THREE.Vector3, size1: number, wide: number, own: number, bend: number, raised: number) => {
          way.copy(along).normalize(); across.crossVectors(way, top).normalize(); normal.crossVectors(across, way); m.makeBasis(across, way, normal); m.scale(from.set(wide, size1, size1)); m.setPosition(spot.x + normal.x * raised, spot.y + normal.y * raised, spot.z + normal.z * raised); fan.setMatrixAt(n, m); look.setXYZW(n, own, 0, bend, 1); n++;
        };
        const bend = -fast * 0.5 * force + 0.12, spot = v3(), along = v3();
        back.set(0, 0, -1);
        for (let i = 0; i < HAND; i++) { const u = i / (HAND - 1); spot.lerpVectors(wrist, end, u); up.crossVectors(d3, back).multiplyScalar(side).normalize(); if (up.y < 0) up.negate(); along.copy(back).lerp(d3, 0.12 + 0.86 * u ** 0.85 * mix(0.15, 1, s)); along.addScaledVector(up, 0.05 * u); lay(spot, along, up, 1.5 + 0.75 * Math.sin(u * 2.2) - u * 0.1, 0.15, chance(i, 7), bend * (0.5 + u * 0.7), -0.016 * u - 0.01); }
        for (let i = 0; i < ARM; i++) { const u = i / ARM; if (u < 0.55) spot.lerpVectors(wrist, elbow, u / 0.55); else spot.lerpVectors(elbow, shoulder, (u - 0.55) / 0.45); up.crossVectors(u < 0.55 ? d2 : d1, back).multiplyScalar(side).normalize(); if (up.y < 0) up.negate(); along.copy(back).addScaledVector(d3, 0.12 * (1 - u)); lay(spot, along, up, 1.42 - 0.34 * u, 0.16, chance(i, 8), bend * 0.5, -0.012); }
        for (let r = 0; r < ROWS; r++) for (let i = 0; i < ROW; i++) {
          const u = (i + (r % 2) * 0.5) / ROW, big = [0.95, 0.68, 0.46, 0.3][r]; if (u < 0.3) { spot.lerpVectors(end, wrist, u / 0.3); up.crossVectors(d3, back); } else if (u < 0.68) { spot.lerpVectors(wrist, elbow, (u - 0.3) / 0.38); up.crossVectors(d2, back); } else { spot.lerpVectors(elbow, shoulder, (u - 0.68) / 0.32); up.crossVectors(d1, back); }
          up.multiplyScalar(side).normalize(); if (up.y < 0) up.negate(); along.copy(back).addScaledVector(d3, mix(0.75, 0.05, smooth(clamp(u / 0.5))) * mix(0.1, 1, s)); spot.addScaledVector(back, -0.05 * r * 0.6); const over = Math.floor(r / 2) * 2 === r ? 1 : -1; lay(spot, along, up, big * (1 - 0.15 * u), 0.1 + big * 0.07, chance(i, 20 + r), bend * 0.2, (0.02 + 0.014 * r) * (r < 3 ? over : 1));
        }
      }
      fan.instanceMatrix.needsUpdate = look.needsUpdate = true;
      // The long feathers: each of them swings a little later than the one before it.
      for (let k = 0; k < TAILS; k++) {
        const u = k / (TAILS - 1) * 2 - 1, reach = long * (1 - 0.34 * Math.abs(u) ** 1.5) * (0.92 + 0.14 * chance(k, 5)), o = k * (LINKS + 1) * (SIDES + 1); const place = (v: number, to: THREE.Vector3) => { const far = v * reach, late = t * 1.7 - v * 3.3 - k * 0.5; return to.set(u * (0.1 + 0.34 * far * open * 0.55) + Math.sin(late) * 0.12 * far * 0.5 + wind.x * v * v * reach * 0.5, 0.12 + 0.1 * (1 - u * u) + 0.12 * far * (1 - v) - far * 0.05 + Math.sin(late * 1.15 + 1.3) * 0.1 * far * 0.55 + wind.y * v * v * reach * 0.5, -0.72 - far * (0.97 - 0.12 * Math.abs(u) * open) + wind.z * v * v * reach * 0.3); };
        for (let i = 0; i <= LINKS; i++) {
          const v = i / LINKS; place(v, from); place(Math.min(1, v + 0.02), way); if (v > 0.98) { place(v - 0.02, way); way.subVectors(from, way); } else way.sub(from); way.normalize(); up.set(u * 0.5 + Math.sin(t * 1.1 - v * 4 + k) * 0.35, 1, 0); across.crossVectors(way, up).normalize(); normal.crossVectors(across, way).normalize();
          const wide = (0.05 + 0.035 * Math.sin(v * 9) * 0 + 0.17 * Math.exp(-(((v - 0.915) / 0.07) ** 2)) + 0.03 * smooth(v)) * Math.sqrt(Math.max(0, 1 - v ** 40)) * smooth(clamp(v * 14));
          for (let j = 0; j <= SIDES; j++) { const x = j / SIDES * 2 - 1, p = o + i * (SIDES + 1) + j, low = -x * x * wide * 0.35; places.setXYZ(p, from.x + across.x * x * wide + normal.x * low, from.y + across.y * x * wide + normal.y * low, from.z + across.z * x * wide + normal.z * low); norms.setXYZ(p, normal.x + across.x * x * 0.5, normal.y + across.y * x * 0.5, normal.z + across.z * x * 0.5); }
        }
      }
      places.needsUpdate = norms.needsUpdate = true;
    },
  };
}
export type Phoenix = ReturnType<typeof createPhoenix>;
/** Single feathers that fall through the air. */
export function createFeathers(set: Stage, coat: Plumage, count: number) {
  const made = featherSkin(set, coat, false), shape = featherShape(), look = new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => [chance(i, 91), 0, 0.5 + chance(i, 92) * 0.5, 1.2]).flat()), 4); shape.setAttribute("look", look);
  const mesh = new THREE.InstancedMesh(shape, made.skin, count), m = new THREE.Matrix4(), s = v3(); mesh.castShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; set.scene.add(mesh); let n = 0;
  return { glowing: made.glowing, begin() { n = 0; }, add(at: THREE.Vector3, turn: THREE.Quaternion, long: number, wide = 0.14) { if (n < count) mesh.setMatrixAt(n++, m.compose(at, turn, s.set(long * wide, long, long))); }, end() { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; } };
}
