import type { Color } from "three";
import { col, GROUND, some, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import { ribbon } from "@/features/perabel/games/skullking/effects/core/kit";
import type { Spot3 } from "@/features/perabel/games/skullking/effects/core/particles";

export type Sea = { deep: string; light: string; jet: string; foam: string };
export const LAGOON: Sea = { deep: "#0b6f86", light: "#7df3e6", jet: "#2fb4c4", foam: "#eafffb" }, DUSK: Sea = { deep: "#1d4fa0", light: "#b59cff", jet: "#4a8be0", foam: "#f0eeff" };
/** Pearls that rise in a spiral around a place, one behind the other. */
export function pearls(kit: Kit, at: Spot3, count: number, { r, turn, up, life = 1.6, size = 1, rings = 1, wait = 0 }: { r: number; turn: number; up: number; life?: number; size?: number; rings?: number; wait?: number }, tone = "#fff3ee") {
  for (let i = 0, n = kit.level.much(count, 6); i < n; i++) {
    const ring = i % rings, a = i / n * 6.283 * (rings > 1 ? 1 : 1.6) + ring * 0.4, far = r * (1 + ring * 0.3);
    kit.send("pearl", { x: at.x + Math.cos(a) * far, y: at.y + 0.05 + ring * 0.15, z: at.z + Math.sin(a) * far }, { way: { x: 0, y: up * some(0.75, 1.1), z: 0 }, to: { x: at.x, y: at.y, z: at.z }, swirl: turn * (ring ? -1 : 1) * (0.55 + far), life: life * some(0.85, 1.1), wait: wait + i / n * 0.3, size: some(0.045, 0.085) * size, color: col(tone), fade: col("#cfeaf2"), curve: "solid", drag: 1.1, solid: true });
  }
}
/** A rope of water that turns round an upright line. `u` is 0 at its foot. */
export function helix(kit: Kit, at: { x: number; z: number }, { r, high, turns, phase, width, color, edge, alpha, grow = 1, thin = 0.35, count = 40, seed = 0 }: { r: number; high: number; turns: number; phase: number; width: number; color: Color; edge: Color; alpha: number; grow?: number; thin?: number; count?: number; seed?: number }) {
  ribbon(kit, count, (u, p) => { const k = u * grow, a = phase + k * turns * 6.283, far = r * (1 - k * (1 - thin)); p.set(at.x + Math.cos(a) * far, GROUND + 0.05 + k * high, at.z + Math.sin(a) * far); }, { look: "water", color, edge, width: (u) => width * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12))), alpha, seed });
}
