import * as THREE from "three";
import type { Brush } from "@/features/perabel/games/mahjong/effects/engine/brush";
import type { Spark, Sparks } from "@/features/perabel/games/mahjong/effects/engine/sparks";
import type { Sheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import type { Strips } from "@/features/perabel/games/yacht/effects/core/strips";
import { luck } from "@/features/perabel/shared/effects/clock";

/** What every show is drawn with, on the table as well as on the large picture over it. */
export type Kit = {
  sparks: Sparks; strips: Strips; sheets: Sheets; brush: Brush;
  /** Turns a flat picture to the player. */
  facing: THREE.Quaternion;
  /** Seconds of the show. */
  time: number;
  /** How many of these a device of this kind gets. */
  much: (full: number) => number;
  /** The picture is bent: a wave that has come this far, a place that draws it in, and colours that part. */
  wave: (at: THREE.Vector3, radius: number, strength: number) => void;
  pull: (at: THREE.Vector3, radius: number, strength: number) => void;
  split: (strength: number) => void;
  /** Shakes the picture once. It dies away by itself. */
  hit: (strength: number) => void;
};
export const { between } = luck;
export const clamp = (t: number, low = 0, high = 1) => Math.min(high, Math.max(low, t));
/** Which part of the time between two moments has passed. */
export const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const out = (t: number, power = 3) => 1 - (1 - t) ** power;
export const into = (t: number, power = 3) => t ** power;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Goes too far and springs back. */
export const spring = (t: number, much = 1.7) => 1 + (much + 1) * (t - 1) ** 3 + much * (t - 1) ** 2;
/** There at once and gone slowly. */
export const flash = (t: number, at: number, long: number) => t < at ? 0 : Math.exp(-(t - at) / long * 3);
export const held = (t: number, from: number, full: number, until: number, end: number) => smooth(part(t, from, full)) * (1 - smooth(part(t, until, end)));
export const TAU = Math.PI * 2;
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const colors = new Map<string, THREE.Color>();
/** A colour that nobody changes. */
export function col(name: string) { let made = colors.get(name); if (!made) colors.set(name, made = new THREE.Color(name)); return made; }
/** The same luck every time for the same number. */
export const chance = (i: number, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Runs each of these once, as soon as its moment has come. What is long over, because somebody came late, is left out. */
export function cues(list: [at: number, run: () => void][]) { const left = [...list].sort((a, b) => a[0] - b[0]); return (t: number) => { while (left.length && left[0][0] <= t) { const [at, run] = left.shift()!; if (t - at < 0.4) run(); } }; }

/** Sends these out of one place in all directions of a flat or round fan, unevenly, as real pieces fly. */
export function burst({ sparks, much }: Kit, at: THREE.Vector3, count: number, [slow, fast]: [number, number], make: (spark: Spark, i: number) => void, { flat = 0, turn, spread = TAU, aim = 0 }: { /** 1 keeps them in one plane. */ flat?: number; turn?: THREE.Quaternion; spread?: number; aim?: number } = {}) {
  const way = v3();
  sparks.emit(much(count), (one, i) => {
    const a = aim + (luck.next() - 0.5) * spread, pace = slow + (fast - slow) * luck.next() ** 1.8;
    way.set(Math.cos(a), Math.sin(a), between(-1, 1) * (1 - flat)).normalize(); if (turn) way.applyQuaternion(turn);
    one.x = at.x; one.y = at.y; one.z = at.z; one.vx = way.x * pace; one.vy = way.y * pace; one.vz = way.z * pace;
    make(one, i);
  });
}
/** Pieces of gold leaf: each of its own size, colour and way of falling. */
export function goldLeaf(spark: Spark, i: number, size = 0.05) {
  spark.sprite = i % 3 ? "foil" : "fleck"; spark.size = size * between(0.35, 1.25); spark.color.set(["#ffdf94", "#f2b649", "#ffeec2", "#c98524"][i % 4]); spark.fade.set("#8a5412"); spark.power = between(0.9, 1.9);
  spark.life = between(0.9, 2.3); spark.drag = between(1.4, 3.2); spark.gravity = between(0.5, 1.5); spark.air = between(0.02, 0.16); spark.tumble = between(3, 8); spark.angle = between(0, 6); spark.spin = between(-3, 3);
}
/** Dust of light. */
export function dust(spark: Spark, tone: string, late: string, size = 0.03) { spark.sprite = luck.next() > 0.82 ? "glint" : "mote"; spark.size = size * between(0.4, 1.3) * (spark.sprite === "glint" ? 2.4 : 1); spark.end = 0; spark.color.set(tone); spark.fade.set(late); spark.power = between(1.2, 3); spark.life = between(0.4, 1.2); spark.drag = between(1.5, 4); spark.air = between(0.02, 0.2); spark.twinkle = between(6, 22); }
/** Drops and splashes of ink. */
export function inkDrop(spark: Spark, i: number, size = 0.06, tone = "#08080a") { spark.sprite = i % 3 === 0 ? "splash" : i % 3 === 1 ? "blot" : "ash"; spark.size = size * between(0.3, 1.2); spark.end = spark.size * 1.25; spark.color.set(tone); spark.alpha = between(0.7, 1); spark.life = between(0.35, 0.9); spark.drag = between(3, 6); spark.gravity = between(0.5, 2); spark.stretch = spark.sprite === "splash" ? 0.03 : 0; spark.angle = between(0, 6); }
export function smoky(spark: Spark, size: number, tone: string, alpha = 0.3) { spark.sprite = luck.next() > 0.5 ? "smoke" : "puff"; spark.size = size * between(0.5, 1); spark.end = size * between(1.3, 2.2); spark.color.set(tone); spark.alpha = alpha * between(0.6, 1.1); spark.life = between(0.8, 1.9); spark.drag = between(1, 2.6); spark.angle = between(0, 6); spark.spin = between(-0.7, 0.7); spark.air = 0.06; }

const line: THREE.Vector3[] = Array.from({ length: 24 }, () => v3()), push = v3(), a1 = v3(), a2 = v3();
/** Lightning from one place to another. `seed` changes its way; the same one stays for a few pictures, as real lightning does. */
export function bolt({ strips }: Kit, from: THREE.Vector3, to: THREE.Vector3, { color, width = 0.05, rough = 0.16, alpha = 1, power = 2.4, seed = 1, branches = 3 }: { color: string; width?: number; rough?: number; alpha?: number; power?: number; seed?: number; branches?: number }) {
  if (alpha <= 0.01) return;
  const far = from.distanceTo(to), steps = 17, tone = col(color); push.subVectors(to, from).normalize(); a1.set(-push.y, push.x, push.z * 0.3 + 0.01).normalize(); a2.crossVectors(push, a1);
  for (let i = 0; i < steps; i++) { const u = i / (steps - 1), env = Math.sin(Math.PI * u) ** 0.6; let off = 0, aside = 0; for (let o = 0, much = 1; o < 4; o++, much *= 0.5) { const f = 2 ** (o + 1), k = u * f + seed * 7.1, n = Math.floor(k); off += mix(chance(n, seed + o), chance(n + 1, seed + o), k - n) * much - much / 2; aside += mix(chance(n, seed + o + 9), chance(n + 1, seed + o + 9), k - n) * much - much / 2; } line[i].lerpVectors(from, to, u).addScaledVector(a1, off * far * rough * env).addScaledVector(a2, aside * far * rough * env * 0.6); }
  strips.draw(line, { look: "bolt", color: tone, width, alpha, power, seed: chance(seed) }, steps);
  for (let b = 0; b < branches; b++) {
    const at = 3 + Math.floor(chance(seed, b + 20) * (steps - 6)), long = far * (0.14 + 0.2 * chance(seed, b + 30)), s = chance(seed, b + 40) > 0.5 ? 1 : -1, points = Array.from({ length: 7 }, (_, i) => line[at].clone().addScaledVector(push, long * i / 6 * 0.8).addScaledVector(a1, s * long * i / 6 * (0.5 + 0.4 * chance(seed, b + i * 3)) + (chance(b + i, seed) - 0.5) * long * 0.2));
    strips.draw(points, { look: "bolt", color: tone, width: (u) => width * 0.55 * (1 - u), alpha: alpha * 0.75, power, seed: chance(b, seed) });
  }
}
const stores: THREE.Vector3[][] = [];
/** The trail of something that flies along a path, told by the places where it has just been. */
export function trail({ strips }: Kit, n: number, path: (t: number, to: THREE.Vector3) => THREE.Vector3, t: number, long: number, { color, width, alpha = 1, power = 1.4, look = "comet", steps = 18 }: { color: string; width: number; alpha?: number; power?: number; look?: "comet" | "ribbon" | "line"; steps?: number }) {
  const store = stores[n] ??= Array.from({ length: 40 }, () => v3());
  for (let i = 0; i < steps; i++) path(t - long * (1 - i / (steps - 1)), store[i]);
  strips.draw(store, { look, color: col(color), width: look === "ribbon" ? (u) => width * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.02)) ** 0.5 : (u) => width * (0.15 + 0.85 * u), alpha, power, seed: n * 0.37 }, steps);
  return store[steps - 1];
}
