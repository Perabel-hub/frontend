import * as THREE from "three";
import type { Shape, Stock } from "@/features/perabel/games/mahjong/cinematic/core/assets";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { createSigns3D } from "@/features/perabel/games/mahjong/cinematic/models/carved";
import { createFeathers } from "@/features/perabel/games/mahjong/cinematic/models/phoenix";
import { createLion } from "@/features/perabel/games/mahjong/cinematic/models/guardians";
import { createHall } from "@/features/perabel/games/mahjong/cinematic/models/halls";
import { createMany, rockShape, stoneSkin } from "@/features/perabel/games/mahjong/cinematic/models/rocks";
import { createStele } from "@/features/perabel/games/mahjong/cinematic/models/stele";
import { createShafts } from "@/features/perabel/games/mahjong/cinematic/particles/shafts";
import { chance, held, mix, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";

/** What another great hand brings into the film of the first one. `t` is the time of the whole show. `from` is when it comes, and at `peak` everything happens at once. */
export type Guest = (t: number, from: number, peak: number, end: number) => void;
type Maker = { shapes: Shape[]; /** It opens the way into the world instead of coming later. */ first?: boolean; make: (set: Stage, stock: Stock, tiles: number[], narrow: boolean) => Guest };
const q = new THREE.Quaternion(), e = new THREE.Euler(), spot = v3(), a = v3(), b = v3();
/** Puts a thing before the lens: `x` and `y` go from -1 to 1 over what is seen at that distance. */
function frame({ camera }: Stage) {
  const high = Math.tan(camera.fov * Math.PI / 360), wide = high * camera.aspect;
  const at = (x: number, y: number, z: number, to = spot) => to.set(x * wide * z, y * high * z, -z).applyMatrix4(camera.matrixWorld);
  return { at, high, wide, put(thing: THREE.Object3D, x: number, y: number, z: number, size: number, turn: [number, number, number] = [0, 0, 0]) { at(x, y, z, thing.position); thing.quaternion.copy(camera.quaternion).multiply(q.setFromEuler(e.set(...turn))); thing.scale.setScalar(size); } };
}
/** Comes at `from`, and leaves with the picture. */
const stay = (t: number, from: number, end: number) => held(t, from, from + 1, end - 0.9, end - 0.3);
export const GUESTS: Record<string, Maker> = {
  /** Seven signs are written around the middle, and gold runs into those that the hand holds. */
  tsuuiisou: { shapes: [], make(set, _, tiles, narrow) {
    const list = [..."東南西北白發中"], have = new Set(tiles.map((tile) => (tile >> 2) - 27)), signs = list.map((sign) => createSigns3D(set, sign, { size: 1.5, deep: 0.17, color: "#241a12", edge: "#e0a248", metal: 0.35, rough: 0.32 }));
    return (t, from, peak, end) => { const view = frame(set), on = t > from && t < end; signs.forEach(({ mesh, uniforms }, i) => { mesh.visible = on; if (!on) return; const join = smooth(part(t, peak + 0.5, peak + 1.7)), w = i / 7 * TAU + (t - from) * 0.42, depth = Math.cos(w); const x = mix(Math.sin(w) * (narrow ? 0.86 : 0.78), (i - 3) / 3 * (narrow ? 0.8 : 0.62), join), y = mix((narrow ? 0 : 0.06) + depth * (narrow ? 0.42 : 0.5), narrow ? -0.86 : 0.84, join), z = mix(8.5 - depth * 2, 9, join); view.put(mesh, x, y, z, mix(narrow ? 0.62 : 1, narrow ? 0.5 : 0.72, join) * (1 - part(t, end - 0.9, end - 0.35)) + 0.001, [0, (1 - join) * 0.5 * Math.sin(w), 0.05 * Math.sin(t + i)]); uniforms.shown.value = out(part(t, from + i * 0.22, from + i * 0.22 + 0.9), 1.5); uniforms.molten.value = (have.has(i) ? 0.85 : 0.1) * smooth(part(t, from + 1.6 + i * 0.15, from + 2.6 + i * 0.15)) + 0.6 * Math.exp(-Math.max(0, t - peak) * 2.2) * Number(t > peak); }); };
  } },
  /** Four guardians of stone rise at the edges. Their cracks fill with light, and their eyes open one after another. */
  suuankou: { shapes: ["lion0", "lion1", "lion2", "lion3"], make(set, stock, _, narrow) {
    const lions = [0, 1, 2, 3].map((k) => createLion(set, stock, k as 0));
    return (t, from, peak, end) => { const view = frame(set), on = t > from && t < end, leave = part(t, end - 1, end - 0.3); lions.forEach((lion, k) => { lion.group.visible = on; if (!on) return; const side = k % 2 ? 1 : -1, far = k > 1, rise = out(part(t, from + k * 0.3, from + 1.3 + k * 0.3), 2), z = far ? 12 : 9; view.put(lion.group, side * (far ? narrow ? 0.72 : 0.52 : narrow ? 0.66 : 0.8), (narrow ? far ? -0.28 : -0.52 : far ? -0.42 : -0.5) - (1 - rise) * 1.2 - leave * 0.9, z, (narrow ? 0.95 : 1.35) * (far ? 1 : 1.0), [0, -side * 0.62, 0]); lion.draw({ crack: smooth(part(t, from + 0.9 + k * 0.3, from + 2.4 + k * 0.3)), eyes: smooth(part(t, from + 1.8 + k * 0.35, from + 2.2 + k * 0.35)), nod: -0.25 * smooth(part(t, peak - 0.8, peak)), look: -side * 0.12 }); }); };
  } },
  /** Four gates on both sides open in turn and let their light into the picture. */
  suukantsu: { shapes: ["gate"], make(set, stock, _, narrow) {
    const tones = ["#d8c6a0", "#ffb640", "#a678ff", "#eaf2ff"], gates = tones.map((glow) => createHall(set, stock, "gate", { glaze: "#22303a", stone: "#8f8a80", red: "#4b130e", glow })), light = createShafts(set, 4, { color: "#ffe0a4", fade: 1 });
    return (t, from, peak, end) => { const view = frame(set), on = t > from && t < end, leave = part(t, end - 1, end - 0.3); light.begin(); gates.forEach((gate, k) => { gate.group.visible = on; if (!on) return; const side = k % 2 ? 1 : -1, far = k > 1, rise = out(part(t, from + k * 0.25, from + 1.2 + k * 0.25), 2), x = side * (far ? narrow ? 0.7 : 0.5 : narrow ? 0.8 : 0.84), y = (narrow ? far ? -0.1 : -0.45 : far ? -0.2 : -0.48) - (1 - rise) * 1.3 - leave, z = far ? 17 : 11.5, open = smooth(part(t, from + 1.3 + k * 0.45, from + 2.3 + k * 0.45)); view.put(gate.group, x, y, z, narrow ? 0.46 : 0.62, [0, -side * 0.75, 0]); gate.open(open); gate.lit.value = open * 1.1 + Math.exp(-Math.max(0, t - peak) * 2) * Number(t > peak); gate.shine.value = open * 0.5; view.at(x, y + 0.14, z, a); view.at(x * 0.25, 0.0, z - 4, b); light.add(a, b, 0.25, 1.1, open * (1 - leave) * 0.3); }); light.end(); };
  } },
  /** The gate of heaven stands before the new world, opens, and lets the camera through. Golden feathers fall until the end. */
  tenhou: { shapes: ["gate"], first: true, make(set, stock, _, narrow) {
    const gate = createHall(set, stock, "gate", { glaze: "#c08a2c", stone: "#e6dcc4", red: "#a8522a", gold: "#f0b64e", paint: "#d9b36a", glow: "#ffdf9a" }), light = createShafts(set, 7, { color: "#ffe6b0", fade: 1 }), count = Math.round(70 * Math.max(0.4, set.tier.specks)), falling = createFeathers(set, { root: "#8a5a18", mid: "#e0a640", tip: "#ffe9b4", rim: "#fff2cc", glow: "#ffc864", eye: "#ffe9b4", ring: "#ffcf7a", metal: 0.5, rough: 0.35 }, count);
    return (t, from, peak, end) => { const view = frame(set), u = part(t, from, from + 2.6), on = u > 0 && u < 1; gate.group.visible = on; light.begin(); if (on) { const near = mix(narrow ? 14.5 : 10.5, -1.5, part(u, 0.42, 1) ** 2.2); view.put(gate.group, 0, 0, Math.max(0.5, near), narrow ? 0.95 : 1.2); gate.group.position.addScaledVector(b.set(0, 1, 0).applyQuaternion(set.camera.quaternion), narrow ? -3.1 : -3.4); gate.open(smooth(part(u, 0.16, 0.62))); gate.lit.value = 1; gate.shine.value = 1; for (let i = 0; i < 7; i++) { view.at((i - 3) * 0.05, 0.15, near + 2, a); view.at((i - 3) * 0.34, -0.25, Math.max(1, near - 6), b); light.add(a, b, 0.2, 0.7, held(u, 0.2, 0.5, 0.75, 1) * 0.35); } } light.end();
      const falls = held(t, from + 1.5, from + 2.5, end - 1, end - 0.3); falling.begin(); if (falls) { for (let i = 0; i < count; i++) { const life = 6 + 4 * chance(i, 1), s = (t / life + chance(i, 2)) % 1, sway = Math.sin(t * (1 + chance(i, 3)) + i * 2); view.at((chance(i, 4) * 2 - 1) * 1.05 + sway * 0.06, 1.15 - s * 2.3, 5 + 6 * chance(i, 5), a); const big = (0.35 + 0.3 * chance(i, 6)) * falls; falling.add(a, q.setFromEuler(e.set(1.2 + sway * 0.5, i + t * 0.5, sway * 0.7)), big); } } falling.end(); };
  } },
  /** Rocks leave the ground, and a slab with the name of the earth stands up. */
  chiihou: { shapes: [], make(set, _, __, narrow) {
    const { stele, filled } = createStele(set, "地和"), rocks = createMany(set, rockShape(4, 3, 10), stoneSkin("#7a5f42"), 60), light = createShafts(set, 5, { color: "#ffb850", fade: 1 });
    return (t, from, peak, end) => { const view = frame(set), here = stay(t, from, end); stele.visible = here > 0; rocks.begin(); light.begin(); if (here) { const rise = out(part(t, from, from + 1.5), 3), leave = part(t, end - 1, end - 0.3); view.put(stele, narrow ? 0.62 : 0.74, (narrow ? 0.18 : 0.1) - (1 - rise) * 1.6 - leave * 1.5, 9, narrow ? 0.75 : 1.15, [0, -0.35, 0.03 * Math.sin(t)]); filled.value = smooth(part(t, from + 1.2, from + 2.4)); for (let i = 0; i < 60; i++) { const side = i % 2 ? 1 : -1, s = out(part(t, from + chance(i) * 1.4, from + 2.5 + chance(i) * 1.5), 2); view.at(side * (0.4 + 0.75 * chance(i, 1)), mix(-1.5, -0.95 + 1.8 * chance(i, 2) ** 1.6, s) - leave * 1.6 + 0.02 * Math.sin(t + i), 7 + 8 * chance(i, 3), a); rocks.add({ at: a, size: 0.06 + 0.32 * chance(i, 4) ** 3, turn: e.set(i + t * 0.2, i * 2, t * 0.15) }); } for (let i = 0; i < 5; i++) { view.at((i - 2) * 0.42, -1.2, 11, a); view.at((i - 2) * 0.42, -0.1 + 0.3 * chance(i, 9), 11, b); light.add(a, b, 0.14, 0.3, here * 0.4 * smooth(part(t, from + 1, from + 2)) + 0.4 * Math.exp(-Math.max(0, t - peak) * 1.4) * Number(t > peak) * here); } } rocks.end(); light.end(); };
  } },
};
