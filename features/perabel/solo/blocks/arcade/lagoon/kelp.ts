import * as THREE from "three";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { join, stem } from "@/features/perabel/solo/blocks/arcade/models";

/** One giant kelp: a thin stalk from which ruffled leaves stand off in turn, each held up by a small float */
export function kelp(long: number, leaves: number, wide: number) {
  const random = seeded(Math.round(long * 7)), parts: THREE.BufferGeometry[] = [], bow = (t: number) => Math.sin(t * 5) * long * .018;
  parts.push(stem([0, .25, .5, .75, 1].map(t => [bow(t), long * t * .96, Math.cos(t * 4) * long * .012]), t => wide * .07 * (1.15 - t * .8), 20, 5));
  for (let i = 0; i < leaves; i++) {
    const t = .07 + .9 * (i + random() * .5) / leaves, a = i * 2.6 + random() * .8, size = long * (.13 + .08 * Math.sin(t * 3.14) + random() * .03), half = wide * (.36 + random() * .16), made = new THREE.PlaneGeometry(1, 1, 4, 9), at = made.getAttribute("position"), x0 = bow(t), y0 = long * t * .96, z0 = Math.cos(t * 4) * long * .012, up = .55 + t * .5;
    for (let k = 0; k < at.count; k++) {
      // Narrow where it begins, pointed at its end, its edges in small waves
      const u = at.getX(k) * 2, s = at.getY(k) + .5, across = u * half * Math.sin(Math.PI * Math.min(1, .1 + s * .9)) ** .7, along = size * s, lift = along * up - size * .42 * s * s * s, ruffle = Math.abs(u) * Math.sin(s * 23 + i + u * 2) * half * .34;
      at.setXYZ(k, x0 + Math.cos(a) * along - Math.sin(a) * across, y0 + lift + ruffle + Math.abs(u) * half * .2, z0 + Math.sin(a) * along + Math.cos(a) * across);
    }
    made.computeVertexNormals(); parts.push(made, new THREE.SphereGeometry(wide * .1, 7, 5).scale(1, 1.6, 1).translate(x0 + Math.cos(a) * size * .05, y0 + size * .05, z0 + Math.sin(a) * size * .05));
  }
  return join(parts);
}
