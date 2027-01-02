import * as THREE from "three";
import type { Bend } from "@/features/perabel/games/skullking/effects/core/bend";
import type { Debris } from "@/features/perabel/games/skullking/effects/core/debris";
import { stopped } from "@/features/perabel/games/skullking/effects/core/ease";
import type { Fields } from "@/features/perabel/games/skullking/effects/core/fields";
import type { Level } from "@/features/perabel/games/skullking/effects/core/level";
import type { Grain, Spot3 } from "@/features/perabel/games/skullking/effects/core/particles";
import type { Strips } from "@/features/perabel/games/skullking/effects/core/strips";
import type { Models } from "@/features/perabel/games/skullking/effects/models/models";
import { luck } from "@/features/perabel/shared/effects/clock";

export type Cue = [at: number, run: () => void];
/** One show. It is asked for its picture at each moment, and its cues are run once when their time has come. */
export type Show = {
  length: number; cues?: Cue[]; draw?: (t: number) => void; end?: () => void;
  /** Everything stands still here for so long. */
  stop?: [at: number, ms: number];
  /** Another show with the same key puts an end to this one. */
  key?: string;
};
export type Kit = {
  level: Level; still: boolean; whole: THREE.Group; models: Models;
  strips: Pick<Strips, "draw">; fields: Pick<Fields, "draw">; debris: Debris; bend: Bend;
  /** Seconds since the table was opened. */
  time: number; eye: THREE.Vector3; facing: THREE.Quaternion;
  send(look: Grain["look"], at: Spot3, more: Omit<Grain, "look" | "at">): void;
  /** Begins a show, `wait` milliseconds from now or that much ago. The answer ends it. */
  play(show: Show, wait?: number): () => void;
  /** The light of a lamp of the shows. The first one also shines on smoke. */
  lamp(at: Spot3, color: THREE.Color, strength: number, which?: 0 | 1): void;
  dim(much: number): void;
  /** The table jumps, and shivers for so long. `way` is where it was hit from. */
  shake(much: number, ms: number, way?: { x: number; z: number }): void;
  /** What flies stands almost still for so long. */
  freeze(ms: number): void;
};
const colors = new Map<string, THREE.Color>();
/** A colour by its name, made once. */
export function col(hex: string) { let made = colors.get(hex); if (!made) colors.set(hex, made = new THREE.Color(hex)); return made; }
export const some = luck.between;
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A little above the cloth, where flat pictures lie. */
export const GROUND = 0.032;
export const ground = (at: { x: number; z: number }, y = GROUND): Spot3 => ({ x: at.x, y, z: at.z });

const store = new Map<string, THREE.Vector3[]>();
/** Places for a strip that are used again in the next picture. */
export function places(name: string, count: number) { let made = store.get(name); if (!made || made.length < count) store.set(name, made = Array.from({ length: count }, () => new THREE.Vector3())); return made; }
/** Draws a strip along a path that is given by a formula from its tail at 0 to its head at 1. */
export function ribbon(kit: Kit, count: number, path: (u: number, to: THREE.Vector3) => unknown, strip: Parameters<Strips["draw"]>[1]) {
  const points = places("ribbon", count);
  for (let i = 0; i < count; i++) path(i / (count - 1), points[i]);
  kit.strips.draw(points, strip, count);
}
/** Lightning that jumps to a new way some twenty times in a second, with a few branches. */
export function bolt(kit: Kit, from: THREE.Vector3, to: THREE.Vector3, { color, edge = color, width = 0.05, alpha = 1, power = 2.4, seed = 1, wild = 0.22, branches = 2 }: { color: THREE.Color; edge?: THREE.Color; width?: number; alpha?: number; power?: number; seed?: number; wild?: number; branches?: number }) {
  const beat = Math.floor(kit.time * 22), points = places("bolt", 15), noise = (i: number, k: number) => { const n = Math.sin((i * 127.1 + k * 311.7 + beat * 74.7 + seed * 53.3)) * 43758.5453; return n - Math.floor(n) - 0.5; };
  for (let i = 0; i < 15; i++) { const u = i / 14, free = Math.sin(Math.PI * u) * wild * from.distanceTo(to); points[i].lerpVectors(from, to, u); points[i].x += noise(i, 1) * free; points[i].y += Math.abs(noise(i, 2)) * free * 0.6; points[i].z += noise(i, 3) * free; }
  kit.strips.draw(points, { look: "bolt", color, edge, width, alpha: alpha * (0.7 + noise(3, 9) * 0.6), power, seed }, 15);
  for (let b = 0; b < branches; b++) {
    const start = points[4 + Math.floor((noise(b, 5) + 0.5) * 7)], arm = places("branch", 6), x = noise(b, 6) * 2, z = noise(b, 7) * 2, far = from.distanceTo(to) * 0.4;
    for (let i = 0; i < 6; i++) arm[i].set(start.x + (x * i / 5 + noise(i + b * 7, 8) * 0.25) * far, Math.max(0.05, start.y - i * 0.03), start.z + (z * i / 5 + noise(i + b * 9, 4) * 0.25) * far);
    kit.strips.draw(arm, { look: "bolt", color, edge, width: (u) => width * 0.6 * (1 - u), alpha: alpha * 0.7, power, seed: seed + b }, 6);
  }
}
/** One that was thrown, at a moment: where it came from, where it lies, and how large it is. */
export type Coming = { card: THREE.Object3D; from: THREE.Vector3; at: THREE.Vector3; turn: THREE.Quaternion; w: number; d: number; /** Its width against that at a table for four. */ size: number; seed: number; /** Moves the card away from where it lies, for the eye only. */ rock: (pose: { off: THREE.Vector3; turn: THREE.Quaternion; size: number } | null) => void };
export type Moves = { /** When the card lies there. */ land: number; stop?: [number, number]; pose: (t: number, to: { at: THREE.Vector3; turn: THREE.Quaternion; size: number }) => void; show: Show };
/** What happens when the time of a show has been held, seen from outside. */
export const outside = (t: number, stop?: [number, number]) => stop && t >= stop[0] ? t + stop[1] : t;
export { stopped };
const turned = new THREE.Quaternion();
export const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
/** Turns something round an axis of the table. */
export const lean = (turn: THREE.Quaternion, axis: THREE.Vector3, angle: number) => turn.premultiply(turned.setFromAxisAngle(axis, angle));
