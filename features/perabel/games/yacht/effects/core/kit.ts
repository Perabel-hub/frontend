import * as THREE from "three";
import type { Camera } from "@/features/perabel/games/yacht/effects/core/camera-controller";
import type { Debris } from "@/features/perabel/games/yacht/effects/core/debris";
import type { DiceRig, Die } from "@/features/perabel/games/yacht/effects/core/dice-rig";
import type { Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import type { Lighting } from "@/features/perabel/games/yacht/effects/core/lighting-controller";
import type { Particles } from "@/features/perabel/games/yacht/effects/core/particle-system";
import type { Sheets } from "@/features/perabel/games/yacht/effects/core/sheets";
import type { Strips } from "@/features/perabel/games/yacht/effects/core/strips";
import type { Titles } from "@/features/perabel/games/yacht/effects/core/titles";
import type { Warp } from "@/features/perabel/games/yacht/effects/core/warp";
import type { Level } from "@/features/perabel/games/yacht/effects/presets/quality";

/** The floor of the tray, and its middle. */
export const FLOOR = 0.03, TRAY = { x: 0, z: -2.42 };
/** Everything a show is made with. */
export type Kit = {
  level: Level; particles: Particles; debris: Debris; strips: Strips; sheets: Sheets; camera: Camera; light: Lighting; warp: Warp; rig: DiceRig; titles: Titles;
  /** Turns a flat picture to the player, and where the player's eye is. */
  facing: THREE.Quaternion; eye: THREE.Vector3;
  /** Seconds since the table was built, for everything that flickers. */
  time: number;
};
export type Show = { category: string; points: number; dice: number[] };
export type Combination = (kit: Kit, show: Show) => {
  cues: Cue[];
  /** Draws the picture of this moment, in milliseconds since the energy has reached the dice. */
  draw: (t: number) => void;
  /** Where the points are seen before they leave, and how large they are. */
  points: { at: THREE.Vector3; high: number; /** From when on they are seen. */ from: number };
};

export const between = (low: number, high: number) => low + Math.random() * (high - low);
export const around = (i: number, count: number, luck = 0) => (i + (Math.random() - 0.5) * luck) / count * Math.PI * 2;
export const pickOf = <T>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)];
const colors = new Map<string, THREE.Color>();
/** A colour that nobody changes. */
export function col(name: string) {
  let made = colors.get(name);
  if (!made) colors.set(name, made = new THREE.Color(name));
  return made;
}
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** A ring on the table or in the air, this far from its middle. */
export function ring({ sheets }: Kit, at: THREE.Vector3, radius: number, thick: number, color: THREE.Color, alpha: number, more: { power?: number; turn?: THREE.Quaternion; luck?: number; over?: boolean } = {}) {
  sheets.draw("ring", at, { size: radius / 0.78, color, alpha, more: [0.78, thick, more.luck ?? 0], ...more });
}
/** Light that falls on the table below something. */
export function spill({ sheets }: Kit, x: number, z: number, size: number, color: THREE.Color, alpha: number, power = 1) {
  sheets.draw("spill", { x, y: FLOOR + 0.01, z }, { size, color, alpha, power, more: [0, 0, 0.3] });
}
/** Makes the table and the room around the dice darker, while they stay as they are. */
export function gloom(kit: Kit, much: number, color = "#05060c") {
  if (much <= 0) return;
  kit.sheets.draw("shade", { x: TRAY.x, y: FLOOR, z: TRAY.z + 0.6 }, { size: 11, color: col(color), alpha: much, more: [1], dark: true });
  kit.sheets.draw("room", { x: TRAY.x, y: 0.4, z: TRAY.z }, { size: 40, color: col(color), alpha: much * (kit.level.post ? 0.72 : 0.3), more: [4.9 / 40, 3.1 / 40, 0.9 / 40], dark: true, over: true });
  kit.light.dim(much);
}
/** A light that faces the player. */
export function shine({ sheets, facing }: Kit, look: "glow" | "cross" | "rays" | "sun" | "core" | "flare" | "fan" | "bloom", at: THREE.Vector3, size: number, color: THREE.Color, alpha: number, more: [number?, number?, number?, number?] = [], power = 1, dark = false) {
  sheets.draw(look, at, { size, turn: facing, color, alpha, power, more, over: !dark, dark });
}
/** A place on its way straight down to the floor of the tray, where a die then lies. */
export function sink(from: THREE.Vector3, way: number) {
  const x = Math.max(TRAY.x - 3.7, Math.min(TRAY.x + 3.7, from.x)), z = Math.max(TRAY.z - 2.2, Math.min(TRAY.z + 2.2, from.z));
  return new THREE.Vector3(x, 0.53, z).lerp(from, 1 - way);
}
/** Brings a die on its way to another place, 0 being where it lies and 1 there. */
export function bring(die: Die, to: THREE.Vector3, way: number, lift = 0) {
  die.off.subVectors(to, die.base).multiplyScalar(way);
  die.off.y += Math.sin(Math.PI * Math.min(1, Math.max(0, way))) * lift;
  die.at.copy(die.base).add(die.off);
}
const axis = new THREE.Vector3(), turned = new THREE.Quaternion();
/** Leans a die a little, in a way of its own. */
export function wobble(die: Die, much: number, time: number, seed: number) {
  axis.set(Math.sin(seed * 5 + time * 1.3), 0.3 * Math.sin(seed + time), Math.cos(seed * 3 + time * 1.1)).normalize();
  die.turn.premultiply(turned.setFromAxisAngle(axis, much));
}
const head = new THREE.Vector3(), seen = new THREE.Vector3();
/** The tail of something that flies along a path, told by the places it has just been at. */
export function tail(kit: Kit, path: (t: number, to: THREE.Vector3) => THREE.Vector3, t: number, long: number, { color, width, alpha = 1, power = 1, steps = 14, look = "comet", seed = 0 }: { color: THREE.Color; width: number; alpha?: number; power?: number; steps?: number; look?: "comet" | "ribbon" | "line"; seed?: number }, store: THREE.Vector3[]) {
  while (store.length < steps) store.push(new THREE.Vector3());
  for (let i = 0; i < steps; i++) path(t - long * (1 - i / (steps - 1)), store[i]);
  kit.strips.draw(store, { look, color, width: look === "ribbon" ? (u) => width * Math.min(1, u * 3) : (u) => width * (0.25 + 0.75 * u), alpha, power, seed }, steps);
  return head.copy(store[steps - 1]);
}
/** A flash of lightning from one place to another, different in every picture. */
export function bolt(kit: Kit, from: THREE.Vector3, to: THREE.Vector3, { color, width = 0.07, rough = 0.28, alpha = 1, branches = 2, power = 1.6 }: { color: THREE.Color; width?: number; rough?: number; alpha?: number; branches?: number; power?: number }) {
  const far = from.distanceTo(to);
  if (far < 0.05) return;
  const steps = 13, line = Array.from({ length: steps }, (_, i) => new THREE.Vector3().lerpVectors(from, to, i / (steps - 1)));
  // Halved again and again, each time with smaller steps aside.
  for (let gap = 6, much = rough * far * 0.5; gap >= 1; gap = Math.floor(gap / 2), much *= 0.55) {
    for (let i = gap; i < steps - 1; i += gap * 2) {
      const mid = seen.addVectors(line[Math.max(0, i - gap)], line[Math.min(steps - 1, i + gap)]).multiplyScalar(0.5);
      line[i].copy(mid).add(axis.set(between(-much, much), between(-much, much) * 0.7, between(-much, much)));
    }
    if (gap === 1) break;
  }
  kit.strips.draw(line, { look: "bolt", color, width, alpha, power, seed: Math.random() });
  for (let b = 0; b < branches; b++) {
    const at = Math.floor(between(2, steps - 3)), end = between(0.2, 0.45) * Math.min(far, 2.4), way = axis.set(between(-1, 1), between(-0.2, 0.9), between(-1, 1)).normalize().clone();
    const branch = Array.from({ length: 6 }, (_, i) => line[at].clone().addScaledVector(way, end * i / 5).add(seen.set(between(-0.08, 0.08), between(-0.06, 0.06), between(-0.08, 0.08)).multiplyScalar(i ? 1 : 0)));
    kit.strips.draw(branch.reverse(), { look: "bolt", color, width: (u) => width * 0.6 * u, alpha: alpha * 0.7, power, seed: Math.random() });
  }
}
