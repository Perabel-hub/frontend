import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import type { Place3 } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";

/** Values between the rows of a table, along a smooth line through them. */
function between(rows: readonly (readonly number[])[], t: number) {
  const at = Math.min(rows.length - 1.0001, Math.max(0, t * (rows.length - 1))), i = Math.floor(at), f = at - i, row = (k: number) => rows[Math.min(rows.length - 1, Math.max(0, k))];
  return rows[0].map((_, c) => {
    const [a, b, d, e] = [row(i - 1)[c], row(i)[c], row(i + 1)[c], row(i + 2)[c]];
    return b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)));
  });
}
/** A net of rings, one after the other, closed around and open at both ends. */
function skinOf(rings: number, sides: number, spot: (t: number, a: number, out: THREE.Vector3) => void) {
  const place = new Float32Array((rings + 1) * (sides + 1) * 3), uv = new Float32Array((rings + 1) * (sides + 1) * 2), index: number[] = [], out = new THREE.Vector3();
  for (let i = 0, k = 0; i <= rings; i++) for (let j = 0; j <= sides; j++, k++) {
    spot(i / rings, j === sides ? 0 : j / sides * Math.PI * 2, out);
    out.toArray(place, k * 3);
    uv.set([i / rings, j / sides], k * 2);
    if (i < rings && j < sides) index.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute("position", new THREE.BufferAttribute(place, 3));
  made.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  // The seam is smooth as well.
  const normal = made.getAttribute("normal"), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const from = i * (sides + 1), to = from + sides;
    a.fromBufferAttribute(normal, from).add(b.fromBufferAttribute(normal, to)).normalize();
    normal.setXYZ(from, a.x, a.y, a.z);
    normal.setXYZ(to, a.x, a.y, a.z);
  }
  return made;
}
/** A body along x: each row is its place on x, the height of its middle, and how far it reaches up, down and to the sides. */
export function body(rows: readonly (readonly [number, number, number, number, number])[], rings = 60, sides = 32) {
  return skinOf(rings, sides, (t, a, out) => {
    const [x, y, up, down, side] = between(rows, t), high = Math.sin(a);
    out.set(x, y + high * Math.max(0, high > 0 ? up : down), -Math.cos(a) * Math.max(0, side));
  });
}
/** A fin, a wing or a petal: each row is its front edge, its back edge and how thick it is there. */
export function fin(rows: readonly (readonly [number, number, number, number, number, number, number])[], rings = 14, sides = 16) {
  const front = new THREE.Vector3(), back = new THREE.Vector3(), way = new THREE.Vector3(), flat = new THREE.Vector3(), along = new THREE.Vector3(), first = rows[0], last = rows[rows.length - 1];
  along.set(last[0] + last[3] - first[0] - first[3], last[1] + last[4] - first[1] - first[4], last[2] + last[5] - first[2] - first[5]).normalize();
  return skinOf(rings, sides, (t, a, out) => {
    const [ax, ay, az, bx, by, bz, thick] = between(rows, t);
    front.set(ax, ay, az); back.set(bx, by, bz);
    way.copy(back).sub(front);
    flat.crossVectors(along, way).normalize();
    // Round in front and sharp behind
    const on = .5 - .5 * Math.cos(a), wide = Math.sqrt(on) * (1 - on) * 1.3;
    out.copy(front).addScaledVector(way, on).addScaledVector(flat, Math.sign(Math.sin(a)) * wide * Math.max(.002, thick));
  });
}
/** A stem along a line, as thick as `radius` says from 0 to 1. */
export function stem(points: Place3[], radius: (t: number, a: number) => number, rings = 40, sides = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), frames = curve.computeFrenetFrames(rings), at = new THREE.Vector3();
  return skinOf(rings, sides, (t, a, out) => {
    const i = Math.round(t * rings), r = radius(t, a);
    curve.getPointAt(t, at);
    out.copy(at).addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], -Math.sin(a) * r);
  });
}
/** A round lump without an edge, to be dented into a stone, a bush or a berry. */
export function lump(r: number, fine = 4) {
  const made = new THREE.IcosahedronGeometry(r, fine), place = made.getAttribute("position"), uv = made.getAttribute("uv");
  for (let i = 0; i < place.count; i++) uv.setXY(i, 0, 0);
  made.deleteAttribute("normal");
  const whole = mergeVertices(made, r * 1e-4);
  made.dispose();
  whole.computeVertexNormals();
  return whole;
}
/** Pushes every point of a shape in or out. */
export function dent(made: THREE.BufferGeometry, by: (at: THREE.Vector3) => number) {
  const place = made.getAttribute("position"), at = new THREE.Vector3();
  for (let i = 0; i < place.count; i++) { at.fromBufferAttribute(place, i); at.multiplyScalar(by(at)); place.setXYZ(i, at.x, at.y, at.z); }
  made.computeVertexNormals();
  return made;
}
/** Colours every point by where it lies and which way it faces. */
export function dye(made: THREE.BufferGeometry, color: (at: THREE.Vector3, facing: THREE.Vector3, out: THREE.Color) => void) {
  const place = made.getAttribute("position"), normal = made.getAttribute("normal"), tint = new Float32Array(place.count * 3), at = new THREE.Vector3(), facing = new THREE.Vector3(), out = new THREE.Color();
  for (let i = 0; i < place.count; i++) { color(at.fromBufferAttribute(place, i), facing.fromBufferAttribute(normal, i), out); out.toArray(tint, i * 3); }
  made.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  return made;
}
/** One shape of many, with what all of them know of their points. */
export function join(parts: THREE.BufferGeometry[]) {
  const names = ["position", "normal", "uv", "color"].filter(name => parts.every(part => part.getAttribute(name)));
  const plain = parts.map(part => { const each = part.index ? part.toNonIndexed() : part; for (const name of Object.keys(each.attributes)) if (!names.includes(name)) each.deleteAttribute(name); return each; });
  const made = mergeGeometries(plain);
  for (const each of new Set([...parts, ...plain])) each.dispose();
  return made;
}
/** A long leaf of many narrow ones on both sides of a rib. It begins at the origin, runs along z and hangs down at its end. */
export function frond(long: number, { pairs = 24, wide = .3, droop = .75, rise = .5, thin = .024, seed = 1 } = {}) {
  const random = seeded(seed), rib: Place3[] = [], place: number[] = [], uv: number[] = [];
  const on = (t: number): Place3 => [0, long * (rise * t - droop * t * t * 1.1), long * t * (1 - .16 * t)];
  for (let i = 0; i <= 6; i++) rib.push(on(i / 6));
  for (let i = 0; i < pairs; i++) for (const side of [-1, 1]) {
    const t = .13 + .86 * (i + random() * .3) / pairs, [, y, z] = on(t), reach = long * wide * Math.sin(Math.PI * Math.min(1, .16 + t * .86)) ** .7 * (.88 + random() * .2), broad = long * thin, ahead = .55 + t * .7, hang = .22 + random() * .25 + t * .2;
    // Each narrow leaf is folded along its middle and bends down once.
    const line = [0, .5, 1].map(k => [side * reach * k, y - reach * hang * k * k, z + reach * ahead * k * .8] as const), half = [broad * .55, broad, 0];
    for (let k = 0; k < 2; k++) {
      const [a, b] = [line[k], line[k + 1]], [p, q] = [half[k], half[k + 1]], low = broad * .5;
      const [a0, a1, b0, b1] = [[a[0], a[1] - low, a[2] - p], [a[0], a[1] - low, a[2] + p], [b[0], b[1] - low * (1 - k), b[2] - q], [b[0], b[1] - low * (1 - k), b[2] + q]];
      for (const [three, us] of [[[a0, a, b], 0], [[a0, b, b0], 0], [[a, a1, b1], 1], [[a, b1, b], 1]] as const) { for (const each of three) { place.push(...each); uv.push(t, us); } }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
  leaves.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  leaves.computeVertexNormals();
  return join([leaves, stem(rib, t => long * .013 * (1.15 - t), 12, 5)]);
}
/** A leaf that is one piece, folded along its middle, with waves at its edge. It runs along z like a frond. */
export function blade(long: number, wide: number, { droop = .5, rise = .5, wave = .03, fold = .35, across = 8, along = 14 } = {}) {
  const made = new THREE.PlaneGeometry(1, 1, across, along), place = made.getAttribute("position");
  for (let i = 0; i < place.count; i++) {
    const x = place.getX(i) * 2, t = place.getY(i) + .5, half = wide / 2 * Math.sin(Math.PI * Math.min(1, .06 + t ** .8 * .94)) ** .8;
    place.setXYZ(i, x * half, long * (rise * t - droop * t * t) + Math.abs(x) * half * fold + Math.sin(t * 26) * wave * long * Math.abs(x) ** 2 * .5, long * t * (1 - .12 * t));
  }
  made.computeVertexNormals();
  return made;
}
