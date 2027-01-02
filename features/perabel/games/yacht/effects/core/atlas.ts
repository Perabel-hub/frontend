import * as THREE from "three";
import { looks, type Look } from "@/features/perabel/games/yacht/effects/core/particle-pool";
import { simplex } from "@/features/perabel/games/yacht/effects/core/noise";

const CELL = 128, ACROSS = 4;
const step = (from: number, to: number, x: number) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
const sided = (x: number, y: number, n: number, turn = 0) => { const s = 2 * Math.PI / n, a = ((Math.atan2(x, y) + turn) % s + s + s / 2) % s - s / 2; return Math.hypot(x, y) * Math.cos(a) / Math.cos(Math.PI / n); };
/** How much each thing covers at a place between -1 and 1. */
const paint: Record<Look, (x: number, y: number, r: number) => number> = {
  soft: (_x, _y, r) => Math.exp(-r * r * 6) * 0.75 + Math.exp(-r * r * 50) * 0.5,
  star: (x, y, r) => Math.exp(-Math.abs(x) * 34) * (1 - Math.abs(y)) ** 2 + Math.exp(-Math.abs(y) * 34) * (1 - Math.abs(x)) ** 2 + Math.exp(-r * r * 50),
  streak: (x, y) => Math.exp(-x * x * 26) * (1 - y * y) * step(-1, 0.75, y) * 1.25,
  smoke: (x, y, r) => step(1, 0.1, r + 0.28 * simplex(x * 1.7, y * 1.7, 3)) * (0.55 + 0.45 * simplex(x * 2.6, y * 2.6, 8)) * 0.8,
  wisp: (x, y, r) => step(0.95, 0.15, r) * Math.max(0, 1 - Math.abs(simplex(x * 1.8, y * 1.1, 21)) * 2.3) ** 2 * 0.9,
  mote: (_x, _y, r) => step(0.9, 0.05, r) ** 2,
  bubble: (_x, _y, r) => step(0.96, 0.88, r) * (0.12 + 0.8 * step(0.5, 0.92, r)),
  hexagon: (x, y) => { const d = sided(x, y, 6); return step(0.86, 0.82, d) * (0.3 + 0.7 * step(0.6, 0.82, d)); },
  petal: (x, y) => { const wide = 0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y + 0.92) / 1.84)) ** 0.75); return step(wide + 0.02, wide - 0.2, Math.abs(x)) * (0.45 + 0.55 * step(-0.9, 0.8, y)) * (1 - 0.35 * Math.exp(-Math.abs(x) * 30)); },
  square: (x, y) => { const d = Math.max(Math.abs(x), Math.abs(y)); return step(0.82, 0.78, d) * (0.3 + 0.7 * step(0.5, 0.78, d)); },
  triangle: (x, y) => { const d = sided(x, y + 0.15, 3); return step(0.8, 0.75, d) * (0.3 + 0.7 * step(0.45, 0.75, d)); },
  sparkle: (x, y, r) => { let all = Math.exp(-r * r * 60); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, along = x * Math.sin(a) + y * Math.cos(a), off = x * Math.cos(a) - y * Math.sin(a); all += Math.exp(-Math.abs(off) * 40) * Math.max(0, 1 - Math.abs(along)) ** 2.4 * (i ? 0.55 : 1); } return all; },
  disc: (_x, _y, r) => step(0.9, 0.78, r) * (0.6 + 0.4 * step(0.4, 0.85, r)),
  flare: (x, y, r) => Math.exp(-Math.abs(y) * 30) * Math.max(0, 1 - Math.abs(x)) ** 1.6 + Math.exp(-r * r * 40) * 0.7,
  flake: (x, y) => { const d = Math.max(Math.abs(x * 0.8 + y * 0.35), Math.abs(y * 0.9 - x * 0.3)); return step(0.72, 0.66, d) * (0.62 + 0.38 * step(-0.6, 0.6, x + y)); },
  diamond: (x, y) => { const d = Math.abs(x) * 1.5 + Math.abs(y); return step(0.92, 0.86, d) * (0.35 + 0.35 * step(0.02, -0.02, x) + 0.3 * step(0.5, 0.86, d)); },
};
/** All pictures of small things in one texture, so that all of them are drawn in one call. */
export function paintAtlas() {
  const size = CELL * ACROSS, data = new Uint8Array(size * size);
  looks.forEach((look, n) => {
    const left = n % ACROSS * CELL, top = Math.floor(n / ACROSS) * CELL;
    for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) {
      const x = (i + 0.5) / CELL * 2 - 1, y = (j + 0.5) / CELL * 2 - 1, edge = step(1, 0.9, Math.max(Math.abs(x), Math.abs(y)));
      data[(top + j) * size + left + i] = Math.round(Math.min(1, Math.max(0, paint[look](x, y, Math.hypot(x, y)) * edge)) * 255);
    }
  });
  const made = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.magFilter = THREE.LinearFilter;
  made.generateMipmaps = true;
  made.unpackAlignment = 1;
  made.needsUpdate = true;
  return made;
}
