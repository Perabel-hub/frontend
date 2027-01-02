import { simplex } from "@/features/perabel/games/yacht/effects/core/noise";

/** How far a show may lean in, how hard it may shake in pixels of the page, and for how long the picture stands still at its blow. */
export const CAMERA: Record<string, { zoom: number; shake: number; stop: number }> = {
  fourKind: { zoom: 0.02, shake: 5, stop: 50 }, fullHouse: { zoom: 0.015, shake: 2, stop: 35 }, smallStraight: { zoom: 0.01, shake: 2, stop: 0 },
  largeStraight: { zoom: 0.025, shake: 4, stop: 50 }, yacht: { zoom: 0.04, shake: 8, stop: 80 },
};
const NONE = { zoom: 0, shake: 0, stop: 0 };
/** Moves the table below the player: closer, and shaken by noise that dies away at once. The score sheet and the page stay still. Only pictures stop, never the game. */
export function createCamera(still: boolean) {
  let limit = NONE, zoom = 0, blow = 0, since = 0, luck = 0, hum = 0, stop = 0;
  const now = { x: 0, y: 0, z: 0, scale: 1 };
  return {
    now,
    begin(category: string) { limit = still ? NONE : CAMERA[category] ?? NONE; zoom = hum = blow = 0; },
    /** From 0 to 1 of what this show may do. */
    zoom(much: number) { zoom = much; },
    hum(much: number) { hum = much; },
    hit(much = 1) { blow = Math.max(blow * Math.exp(-since * 9), much); since = 0; luck = Math.random() * 90; },
    /** The picture of everything that flies stands still from now on. */
    stop() { stop = limit.stop / 1000; },
    /** Takes the real time and returns how much of it passes for everything that flies. */
    flow(seconds: number) { if (stop <= 0) return seconds; const lost = Math.min(stop, seconds); stop -= lost; return seconds - lost; },
    step(seconds: number, unit: number) {
      since += seconds;
      const strength = (blow * Math.exp(-since * 9) + hum * 0.16) * limit.shake / unit, t = since * 17 + luck;
      now.x = strength * simplex(t, 0.5, 1); now.z = strength * simplex(1.7, t, 7); now.y = 0;
      now.scale = 1 + zoom * limit.zoom + blow * Math.exp(-since * 11) * limit.zoom * 0.4;
      if (strength < 0.0004) now.x = now.z = 0;
      return blow * Math.exp(-since * 9) > 0.01 || zoom > 0;
    },
    rest() { zoom = hum = blow = stop = 0; now.x = now.y = now.z = 0; now.scale = 1; },
  };
}
export type Camera = ReturnType<typeof createCamera>;
