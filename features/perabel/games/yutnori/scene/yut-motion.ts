import * as THREE from "three";
import { DONE, FRAME, HOME, hopsOf, hopTiming, MIDDLE, spotAt, THICK, wellAt } from "@/features/perabel/games/yutnori/yut-config";
import type { Places } from "@/features/perabel/games/yutnori/yut-state";
import { FLAT, LOW, type Stick } from "@/features/perabel/games/yutnori/scene/yut-sticks";
import { LEVEL, SMALL } from "@/features/perabel/games/yutnori/scene/yut-pieces";
import { clamp, easeOut, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

const TAU = Math.PI * 2, up = new THREE.Vector3(0, 1, 0), long = new THREE.Vector3(0, 0, 1), spin = new THREE.Quaternion();
/** The floor of the hollows lies a little below the paper. */
const DEEP = 0.004;
export const placeOf = (spot: number, high = DEEP) => { const [x, z] = spotAt(spot); return new THREE.Vector3(x, high, z + MIDDLE); };
/** Where a piece stands, with those below it on the same spot. */
export function standAt(places: Places, side: number, piece: number) {
  const at = places[side][piece];
  if (at === HOME || at === DONE) { const [x, z] = wellAt(side, places.length, piece, places[side].length); return { at: new THREE.Vector3(x, DEEP, z), scale: SMALL, level: 0, many: 1 }; }
  const same = places[side].flatMap((other, i) => (other === at ? [i] : [])), level = same.indexOf(piece);
  return { at: placeOf(at, DEEP + level * LEVEL), scale: 1, level, many: same.length };
}

/** Where the sticks lie once they have been read: a row in the near field of the board, where they cover no spot. */
export function restOf(stick: number, flat: boolean, out: Stick, seed = 0): Stick {
  out.at.set((stick - 1.5) * 0.45, flat ? -LOW : FLAT, MIDDLE + 2.4 + ((stick * 7 + seed * 3) % 5 - 2) * 0.018);
  out.turn.setFromAxisAngle(up, ((stick * 47 + seed * 31) % 7 - 3) * 0.011); if (!flat) out.turn.multiply(spin.setFromAxisAngle(long, Math.PI));
  out.rim = out.gold = 0; out.floor = 0; out.seen = 1;
  return out;
}
export const floorAt = (x: number, z: number) => (Math.abs(x) < FRAME && Math.abs(z - MIDDLE) < FRAME ? 0 : -THICK);

/** How a group of pieces goes over its way: where it is, how it leans, and how far it is pressed together. */
export type Hop = { at: THREE.Vector3; leanX: number; leanZ: number; press: number; /** How high above the board, and which step it is on. */ high: number; step: number; landed: number };
export function createWay(from: THREE.Vector3, spots: THREE.Vector3[], /** The last step goes higher, as before a catch. */ grand: boolean, heavy: number) {
  const lands = hopsOf(spots.length), all = [from, ...spots], out: Hop = { at: new THREE.Vector3(), leanX: 0, leanZ: 0, press: 1, high: 0, step: -1, landed: 0 };
  return {
    lands, end: lands.at(-1) ?? 0,
    at(t: number): Hop {
      out.leanX = out.leanZ = out.high = 0; out.press = 1;
      // It is pressed down before it leaves.
      if (t < hopTiming.press) { out.step = -1; out.landed = 0; out.at.copy(from); out.press = 1 - 0.16 * Math.sin(Math.PI / 2 * t / hopTiming.press); return out; }
      const k = lands.findIndex((land) => t < land);
      if (k < 0) { out.step = lands.length; out.landed = lands.length; out.at.copy(all.at(-1)!); const u = part(t, out.landed ? lands.at(-1)! : 0, lands.at(-1)! + hopTiming.land); out.press = 1 - 0.17 * (1 - u) * Math.cos(u * 5.4) * Math.min(1, heavy); return out; }
      const start = k ? lands[k - 1] : hopTiming.press, u = part(t, start, lands[k]), a = all[k], b = all[k + 1], far = a.distanceTo(b), last = k === lands.length - 1, high = (last && grand ? 0.92 : last ? 0.52 : 0.4) + Math.max(0, far - 1.6) * 0.16;
      // The first step gathers speed, the last one floats in.
      const along = last ? easeOut(u, 1.5) : k ? u : smooth(u) * 0.5 + u * 0.5;
      out.step = k; out.landed = k; out.high = high * 4 * u * (1 - u); out.at.lerpVectors(a, b, along); out.at.y = a.y + (b.y - a.y) * along + out.high;
      const lean = 0.2 * Math.sin(u * TAU) * (1 - 0.3 * heavy), dx = (b.x - a.x) / (far || 1), dz = (b.z - a.z) / (far || 1); out.leanZ = -dx * lean; out.leanX = dz * lean;
      out.press = 1 + 0.07 * Math.sin(Math.PI * u) - (k ? 0.13 * clamp(1 - u * 4) : 0);
      return out;
    },
  };
}
/** An arc through the air from one place to another, with a wind that pushes it a little to the side. */
export function arc(from: THREE.Vector3, to: THREE.Vector3, high: number, side: number, u: number, out: THREE.Vector3) {
  out.lerpVectors(from, to, u); const dx = to.x - from.x, dz = to.z - from.z, far = Math.hypot(dx, dz) || 1, bow = Math.sin(Math.PI * u);
  out.x += -dz / far * side * bow; out.z += dx / far * side * bow; out.y += high * bow; return out;
}
