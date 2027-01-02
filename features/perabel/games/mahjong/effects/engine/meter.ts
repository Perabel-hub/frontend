import type { WebGLRenderer } from "three";

/** What the shows take of the device right now. Only the viewer of effects for administrators reads it, and may choose how rich they are. */
export type Reading = { particles: number; bodies: number; calls: number; triangles: number; textures: number; geometries: number };
export type Force = "low" | "medium" | "high" | "most";
let wanted = false, forced: Force | null = null;
const readings = new Map<"table" | "cinema", Reading>(), listeners = new Set<() => void>();
export const meter = {
  get wanted() { return wanted; },
  get forced() { return forced; },
  want(on: boolean) { wanted = on; if (!on) readings.clear(); },
  force(level: Force | null) { forced = level; for (const listener of listeners) listener(); },
  subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  /** `calls` and `triangles` are those of a whole picture, which is made of several passes. */
  take(where: "table" | "cinema", now: { particles: number; bodies: number; renderer: WebGLRenderer | null } | null) {
    if (!now?.renderer) { readings.delete(where); return; }
    const { renderer: { info }, particles, bodies } = now;
    info.autoReset = false;
    readings.set(where, { particles, bodies, calls: info.render.calls, triangles: info.render.triangles, textures: info.memory.textures, geometries: info.memory.geometries });
    info.reset();
  },
  /** The large picture lies over the table, so it is the one that counts while it is there. */
  read: () => readings.get("cinema") ?? readings.get("table") ?? null,
};
