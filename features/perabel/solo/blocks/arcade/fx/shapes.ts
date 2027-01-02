import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";

/** Solid pieces of things. Each fits a ball of the radius 1; `fresh` is 1 where it was broken off a moment ago. */
export type Shape = "rock0" | "rock1" | "rock2" | "rock3" | "splinter" | "cube" | "bean" | "coal" | "prism" | "voxel" | "log" | "coin";

const mark = (geometry: THREE.BufferGeometry, fresh: (at: THREE.Vector3, i: number) => number = () => 0) => {
  const place = geometry.getAttribute("position"), at = new THREE.Vector3(), all = new Float32Array(place.count);
  for (let i = 0; i < place.count; i++) all[i] = fresh(at.fromBufferAttribute(place, i), i);
  return geometry.setAttribute("fresh", new THREE.BufferAttribute(all, 1));
};
/** A stone: dented all over, and cut flat where it came off a larger one. */
function rock(seed: number, detail: number, cuts: number, stretch: [number, number, number]) {
  const luck = createLuck(seed), raw = new THREE.IcosahedronGeometry(1, detail);
  raw.deleteAttribute("uv"); raw.deleteAttribute("normal");
  const geometry = mergeVertices(raw, 1e-4), place = geometry.getAttribute("position"), at = new THREE.Vector3(), broken = new Float32Array(place.count);
  const bumps = Array.from({ length: 9 }, () => ({ way: new THREE.Vector3(luck.bell(), luck.bell(), luck.bell()).normalize(), much: luck.span(-.34, .2), wide: luck.span(.25, .8) }));
  const planes = Array.from({ length: cuts }, () => ({ way: new THREE.Vector3(luck.bell(), luck.bell(), luck.bell()).normalize(), far: luck.span(.32, .62) }));
  for (let i = 0; i < place.count; i++) {
    at.fromBufferAttribute(place, i);
    const way = at.clone();
    at.multiplyScalar(1 + bumps.reduce((sum, { way: to, much, wide }) => sum + much * Math.exp(-(1 - way.dot(to)) / wide * 3), 0) + Math.sin(way.x * 9 + seed) * Math.sin(way.y * 8) * Math.sin(way.z * 10 + seed) * .07);
    at.multiply(new THREE.Vector3(...stretch));
    for (const { way: to, far } of planes) { const over = at.dot(to) - far; if (over > 0) { at.addScaledVector(to, -over * .96); broken[i] = 1; } }
    place.setXYZ(i, at.x, at.y, at.z);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute("fresh", new THREE.BufferAttribute(broken, 1));
  return geometry;
}
function bean() {
  const geometry = new THREE.SphereGeometry(1, 14, 10), place = geometry.getAttribute("position");
  for (let i = 0; i < place.count; i++) {
    const x = place.getX(i), y = place.getY(i), z = place.getZ(i), flat = z > 0 ? z * .32 - .3 * Math.exp(-((x + .1 * Math.sin(y * 3)) ** 2) * 60) * (1 - y * y) : z * .62;
    place.setXYZ(i, x * .68, y, flat);
  }
  geometry.computeVertexNormals();
  return mark(geometry, ({ x, z }) => (z > -.2 && Math.abs(x) < .1 ? 1 : 0));
}
const made = new Map<Shape, THREE.BufferGeometry>();
/** Every shape is made once, when a place first needs it. */
export function shapeOf(shape: Shape): THREE.BufferGeometry {
  let geometry = made.get(shape);
  if (!geometry) {
    const make: Record<Shape, () => THREE.BufferGeometry> = {
      rock0: () => rock(11, 3, 2, [1, .8, .86]), rock1: () => rock(23, 2, 3, [1, .62, .8]), rock2: () => rock(37, 2, 4, [1, .74, .55]), rock3: () => rock(51, 1, 3, [1, .7, .7]),
      splinter: () => { const g = new THREE.ConeGeometry(.34, 2, 5, 1).toNonIndexed(), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) + p.getX(i) * 1.1); g.computeVertexNormals(); return mark(g, ({ y }) => (y < -.4 ? 1 : 0)); },
      cube: () => { const g = new THREE.BoxGeometry(1.2, 1.2, 1.2, 3, 3, 3), p = g.getAttribute("position"), at = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { at.fromBufferAttribute(p, i); const core = at.clone().clampScalar(-.48, .48); at.sub(core).normalize().multiplyScalar(.12).add(core); p.setXYZ(i, at.x, at.y, at.z); } g.computeVertexNormals(); return mark(g); },
      bean, coal: () => rock(71, 2, 5, [1, .6, .6]),
      prism: () => { const g = new THREE.CylinderGeometry(.6, .6, 1.5, 3, 1).toNonIndexed(); g.computeVertexNormals(); return mark(g, ({ y }) => (Math.abs(y) > .74 ? 1 : 0)); },
      voxel: () => mark(new THREE.BoxGeometry(1.2, 1.2, 1.2)),
      // A token with a raised rim and a star in the middle
      coin: () => { const g = new THREE.LatheGeometry([[0, .07], [.28, .07], [.34, .12], [.4, .07], [.76, .07], [.82, .14], [.97, .14], [1, .1], [1, -.1], [.97, -.14], [.82, -.14], [.76, -.07], [0, -.07]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 30).toNonIndexed(); g.computeVertexNormals(); return mark(g); },
      log: () => { const g = new THREE.CylinderGeometry(.3, .34, 2, 9, 3), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) > .9) p.setY(i, p.getY(i) * (1 + Math.sin(p.getX(i) * 21 + p.getZ(i) * 17) * .16)); g.computeVertexNormals(); return mark(g, ({ y }) => (Math.abs(y) > .8 ? 1 : 0)); },
    };
    geometry = make[shape]();
    for (const name of Object.keys(geometry.attributes)) if (!["position", "normal", "fresh"].includes(name)) geometry.deleteAttribute(name);
    made.set(shape, geometry);
  }
  return geometry;
}
