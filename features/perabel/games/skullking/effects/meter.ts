import type { WebGLRenderer } from "three";
import type { Tier } from "@/features/perabel/games/skullking/effects/core/level";

/** What the shows take of the device right now. Only the viewer of effects for administrators reads it. */
export type Reading = { tier: Tier; particles: number; bodies: number; shows: number; calls: number; triangles: number; textures: number; geometries: number; programs: number };
let reading: Reading | null = null, wanted = false;
export const meter = {
  get wanted() { return wanted; },
  want(on: boolean) { wanted = on; },
  take(now: { tier: Tier; particles: number; bodies: number; shows: number; renderer: WebGLRenderer | null } | null) {
    if (!now) { reading = null; return; }
    if (!now.renderer) return;
    const { renderer: { info }, ...rest } = now;
    // One picture is made of several passes, and all of them together count.
    info.autoReset = false;
    reading = { ...rest, calls: info.render.calls, triangles: info.render.triangles, textures: info.memory.textures, geometries: info.memory.geometries, programs: info.programs?.length ?? 0 };
    info.reset();
  },
  read: () => reading,
};
