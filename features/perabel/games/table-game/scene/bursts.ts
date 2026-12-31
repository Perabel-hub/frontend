import type * as THREE from "three";
import type { Burst } from "@/features/perabel/games/table-game/things";
import { createSparks } from "@/features/perabel/shared/effects/spark-system";

const GOLD = ["#ffd45e", "#fff0b0", "#ff9d2e"], SMOKE = ["#6d6a72", "#8b8790", "#4a4850"];
/** Coins, sparks and smoke over the table. Each burst is seen once, when it first appears in the state. */
export function createBursts(scene: THREE.Object3D, { compact, reducedMotion }: { compact: boolean; reducedMotion: boolean }) {
  const sparks = createSparks(scene, { most: compact ? 260 : 700 }), seen = new Set<string>();
  let before = 0, flying = false;
  const some = (from: number, to: number) => from + Math.random() * (to - from);
  function emit({ x, z, y = 0.3, look, tone, much = 1 }: Burst) {
    const count = Math.round((compact ? 16 : 34) * much), of = (colors: string[], i: number) => tone && i % 2 ? tone : colors[i % colors.length];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, way = Math.random();
      if (look === "smoke") sparks.add({ look: "smoke", x: x + Math.cos(a) * 0.5, y: y + 0.05, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * some(0.5, 1.6), vy: some(0.1, 0.8), vz: Math.sin(a) * some(0.3, 1), size: some(0.24, 0.46), life: some(0.5, 1.1), color: SMOKE[i % 3], drag: 2.4, grown: 2.2 });
      else sparks.add({ look: i % 5 === 0 ? "star" : i % 3 ? "ember" : "streak", x, y, z, vx: Math.cos(a) * way * 3.4, vy: some(2, 6.4), vz: Math.sin(a) * way * 2.6, size: i % 5 === 0 ? some(0.13, 0.24) : some(0.045, 0.1), life: some(0.6, 1.5), color: of(GOLD, i), fall: 8.5, drag: 0.7, long: i % 5 && i % 3 === 0 ? 0.35 : 0, spin: 3 });
    }
    if (look === "coins") for (let i = 0; i < count * 0.6; i++) sparks.add({ look: "sprinkle", x, y, z, vx: some(-2.4, 2.4), vy: some(3, 6.6), vz: some(-1.6, 1.6), size: some(0.06, 0.1), life: some(0.8, 1.4), color: GOLD[i % 3], fall: 11, spin: 9, grown: 0.9 });
    if (look !== "smoke") sparks.add({ look: "ring", x, y: y + 0.1, z, vx: 0, vy: 0, vz: 0, size: 0.3, life: 0.5, color: tone ?? "#ffe08a", grown: 5 * Math.sqrt(much) });
  }
  return {
    /** What is already in the first state happened before anybody looked. */
    update(bursts: Burst[] = [], first: boolean) {
      for (const burst of bursts) if (!seen.has(burst.id)) {
        seen.add(burst.id);
        if (!first && !reducedMotion) { emit(burst); flying = true; }
      }
      if (!bursts.length) seen.clear();
    },
    step(now: number) {
      if (!flying) { before = 0; return false; }
      flying = sparks.step(before ? Math.min(0.05, (now - before) / 1000) : 0.001);
      before = now;
      return flying;
    },
  };
}
