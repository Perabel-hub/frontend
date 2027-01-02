/**
 * Carves what a lathe cannot turn: the horse, the mitre with its cut, the battlements, the crown of the queen and that of the king.
 * node tools/chess-pieces/build.mjs
 * Each is written down as a distance (how far a place is from the wood) and turned into triangles in two levels of detail.
 * The shapes were designed for Perabel after the proportions that Staunton pieces have had since 1849; nothing is copied from a model.
 * One unit is the side of a square, y is up and the horse looks along x. The turned bodies are in `features/perabel/games/chess/scene/chess-shapes.ts`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const { min, max, abs, hypot, sin, cos, PI, exp } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
/** Joins two shapes as if clay lay between them. */
const join = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); };
const cut = (a, b, k = 0.004) => -join(-a, b, k);
const ball = (x, y, z, r) => hypot(x, y, z) - r;
/** A body between two balls of different size. */
function cone(x, y, z, [ax, ay, az], [bx, by, bz], ra, rb, flat = 1) {
  const px = x - ax, py = y - ay, pz = (z - az) * flat, dx = bx - ax, dy = by - ay, dz = (bz - az) * flat, t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz));
  return hypot(px - dx * t, py - dy * t, pz - dz * t) - (ra + (rb - ra) * t);
}
const box = (x, y, z, a, b, c, r = 0) => { const p = abs(x) - a + r, q = abs(y) - b + r, s = abs(z) - c + r; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(0, max(p, q, s)) - r; };
/** A turned shape: its outline as [radius, height], from the axis up and back to the axis. */
function turned(x, y, z, line) {
  const r = hypot(x, z); let least = 1e9, inside = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[j], [bx, by] = line[i], ex = bx - ax, ey = by - ay, t = clamp(((r - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
    if (!(ax === 0 && bx === 0)) least = min(least, hypot(r - ax - ex * t, y - ay - ey * t));
    if ((ay > y) !== (by > y) && r < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -least : least;
}
const curve = (points, steps = 8) => { const out = []; for (let i = 0; i < points.length - 1; i++) { const p = [points[max(0, i - 1)], points[i], points[i + 1], points[min(points.length - 1, i + 2)]]; for (let k = 0; k < steps; k++) { const t = k / steps, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((a) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t2 + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t3))); } } out.push(points.at(-1)); return out; };

const crest = curve([[0.035, 0.945], [-0.085, 0.9], [-0.185, 0.77], [-0.235, 0.6], [-0.235, 0.43], [-0.2, 0.3]], 10);
/** Where along the mane a place lies, from 0 at the ears to 1 at the back, and how far it is from its ridge. */
function along(x, y) { let least = 1e9, at = 0, side = 0; for (let i = 0; i < crest.length - 1; i++) { const [ax, ay] = crest[i], dx = crest[i + 1][0] - ax, dy = crest[i + 1][1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), px = x - ax - dx * t, py = y - ay - dy * t, d = hypot(px, py); if (d < least) { least = d; at = (i + t) / (crest.length - 1); side = dx * py - dy * px; } } return [at, least, side]; }

const shapes = {
  n: { from: [-0.34, 0.2, -0.25], to: [0.42, 1.12, 0.25], at(x, y, zz) {
    const z = abs(zz);
    // Neck and chest
    let d = cone(x, y, z, [0.005, 0.28, 0], [-0.06, 0.56, 0], 0.222, 0.178, 1.12);
    d = join(d, cone(x, y, z, [-0.06, 0.56, 0], [-0.01, 0.82, 0], 0.172, 0.118, 1.2), 0.05);
    d = join(d, cone(x, y, z, [0.085, 0.29, 0], [0.07, 0.47, 0], 0.165, 0.115, 1.05), 0.06);
    // The throat is cut free under the jaw
    d = cut(d, hypot(x - 0.185, y - 0.555) - 0.082, 0.05);
    // Skull, cheek and the long nose
    let head = cone(x, y, z, [0.0, 0.84, 0], [0.145, 0.765, 0], 0.112, 0.094, 1.08);
    head = join(head, cone(x, y, z, [0.12, 0.765, 0], [0.285, 0.625, 0], 0.088, 0.062, 1.0), 0.035);
    head = join(head, ball(x - 0.075, y - 0.715, (z - 0.03) * 1.1, 0.088), 0.03);
    head = join(head, ball(x - 0.3, y - 0.618, z * 0.95, 0.064), 0.025);
    // Mouth, nostrils and the hollow along the nose
    head = cut(head, box((x - 0.315) * 0.79 + (y - 0.588) * -0.61, (x - 0.315) * 0.61 + (y - 0.588) * 0.79, z, 0.075, 0.006, 0.2), 0.008);
    head = cut(head, ball((x - 0.338) * 1, (y - 0.642) * 1.3, z - 0.043, 0.019), 0.012);
    head = cut(head, cone(x, y, z, [0.15, 0.735, 0.108], [0.26, 0.645, 0.083], 0.02, 0.014), 0.02);
    // Brow, eye and its lid
    head = join(head, cone(x, y, z, [0.085, 0.862, 0.066], [0.165, 0.812, 0.07], 0.024, 0.014), 0.018);
    head = cut(head, ball(x - 0.13, y - 0.802, z - 0.094, 0.031), 0.01);
    head = min(head, ball(x - 0.126, y - 0.803, z - 0.078, 0.026));
    d = join(d, head, 0.03);
    // Ears, hollow in front
    let ear = cone(x, y, z, [-0.012, 0.915, 0.052], [0.012, 1.04, 0.07], 0.041, 0.008, 1);
    ear = cut(ear, cone(x, y, z, [0.03, 0.93, 0.058], [0.034, 1.02, 0.074], 0.022, 0.006), 0.006);
    d = join(d, ear, 0.014);
    // The mane: a ridge, and locks that fall to both sides
    const [s, far] = along(x, y), fade = clamp(s * 9) * clamp((1.02 - s) * 7);
    const reach = 0.118 * (0.72 + 0.28 * abs(sin(s * PI * 6.5))), lock = far * 3.6 + s * 8.5, groove = 0.0105 * (0.5 + 0.5 * cos(2 * PI * lock)) ** 2 + 0.005 * (0.5 + 0.5 * cos(2 * PI * lock * 3));
    const lie = hypot(max(0, far - reach), 0) * 1.3, thick = 0.034 + 0.05 * clamp(far / 0.11), mane = max(hypot(lie, max(0, z - thick * (0.55 + 0.45 * fade))) - 0.022, far - reach - 0.02) + groove * fade;
    d = join(d, mane, 0.01);
    // A lock between the ears
    d = join(d, cone(x, y, z, [0.02, 0.95, 0], [0.13, 0.875, 0], 0.03, 0.012), 0.012);
    return max(d, 0.215 - y);
  } },
  b: { from: [-0.2, 0.6, -0.2], to: [0.2, 1.07, 0.2], at(x, y, z) {
    const line = [[0, 0.625], ...curve([[0.085, 0.63], [0.135, 0.69], [0.148, 0.76], [0.128, 0.845], [0.082, 0.92], [0.034, 0.968]]), [0, 0.975]];
    let d = turned(x, y, z, line);
    // The slanted cut, open to the player and to the right
    const a = 0.62, px = x * cos(0.75) + z * sin(0.75), q = (px - 0.02) * cos(a) + (y - 0.845) * sin(a), n = -(px - 0.02) * sin(a) + (y - 0.845) * cos(a);
    d = cut(d, max(abs(n) - 0.0175, -q - 0.01), 0.006);
    d = join(d, turned(x, y, z, [[0, 0.95], [0.028, 0.955], [0.026, 0.985], [0, 0.985]]), 0.008);
    return min(d, ball(x, y - 1.008, z, 0.039));
  }, metal: (x, y) => y > 0.974 },
  r: { from: [-0.31, 0.5, -0.31], to: [0.31, 0.87, 0.31], at(x, y, z) {
    let d = turned(x, y, z, [[0, 0.53], [0.172, 0.54], [0.2, 0.575], [0.232, 0.61], [0.247, 0.645], [0.247, 0.832], [0.178, 0.832], [0.168, 0.752], [0.1, 0.738], [0, 0.752]]);
    const turn = Math.atan2(z, x), part = PI / 3, u = ((turn + PI / 6) % part + part) % part - part / 2, r = hypot(x, z);
    d = cut(d, max(abs(r * sin(u)) - 0.036, 0.752 - y, 0.09 - r), 0.008);
    // A fine line round the tower
    return cut(d, hypot(r - 0.25, y - 0.685) - 0.008, 0.006);
  } },
  q: { from: [-0.29, 0.8, -0.29], to: [0.29, 1.28, 0.29], at(x, y, z) {
    const line = [[0, 0.83], ...curve([[0.112, 0.84], [0.126, 0.91], [0.158, 0.985], [0.212, 1.062], [0.236, 1.088]]), [0.222, 1.096], [0.185, 1.075], ...curve([[0.165, 1.062], [0.125, 1.078], [0.085, 1.112], [0.04, 1.132]]), [0, 1.136]];
    let d = turned(x, y, z, line);
    const turn = Math.atan2(z, x), part = PI / 4.5, u = ((turn + part / 2) % part + part) % part - part / 2, r = hypot(x, z);
    // Nine points with round hollows between them
    d = cut(d, max(hypot(r * sin(u), (y - 1.1) * 1.05) - 0.042, 0.15 - r), 0.01);
    // and a pearl of brass at the top of a small neck
    d = join(d, turned(x, y, z, [[0, 1.11], [0.04, 1.12], [0.03, 1.15], [0, 1.15]]), 0.01);
    return min(d, ball(x, y - 1.19, z, 0.055));
  }, metal: (x, y, z) => y > 1.142 && hypot(x, z) < 0.07 },
  k: { from: [-0.24, 0.9, -0.24], to: [0.24, 1.56, 0.24], at(x, y, z) {
    const line = [[0, 0.935], ...curve([[0.118, 0.945], [0.13, 1.01], [0.158, 1.09], [0.198, 1.165], [0.212, 1.19]]), [0.208, 1.212], [0.185, 1.222], ...curve([[0.176, 1.226], [0.14, 1.262], [0.085, 1.29], [0.05, 1.3]]), [0, 1.302]];
    let d = turned(x, y, z, line);
    const turn = Math.atan2(z, x), part = PI / 4, u = ((turn) % part + part) % part - part / 2, r = hypot(x, z);
    // Shallow flutes in the crown
    d += 0.007 * max(0, cos(u * 8)) * exp(-(((y - 1.13) / 0.05) ** 2)) * clamp(r * 12 - 1);
    // A cross whose arms grow wider, standing on a small ball
    const py = y - 1.435, wide = (v) => 0.021 + 0.03 * clamp(abs(v) / 0.1) ** 1.4, thick = 0.032;
    const up = box(x, py, z, wide(py), 0.1, thick, 0.008), flat = box(x, py - 0.012, z, 0.094, wide(x), thick, 0.008);
    d = min(d, join(up, flat, 0.012));
    return min(d, ball(x, y - 1.318, z, 0.038));
  }, metal: (x, y, z) => y > 1.292 && hypot(x, z) < 0.13 },
};

/** Surface nets: one corner in each cell that the surface runs through, drawn onto the surface itself. */
function mesh({ from, to, at, metal }, step) {
  const size = from.map((a, i) => Math.ceil((to[i] - a) / step) + 1), [nx, ny, nz] = size, field = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) field[id(i, j, k)] = at(from[0] + i * step, from[1] + j * step, from[2] + k * step);
  const corner = new Int32Array(nx * ny * nz).fill(-1), places = [], index = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, x = 0, y = 0, z = 0;
    for (let e = 0; e < 12; e++) {
      const axis = e >> 2, u = e & 1, v = e >> 1 & 1, a = axis === 0 ? [0, u, v] : axis === 1 ? [u, 0, v] : [u, v, 0], b = [...a]; b[axis] = 1;
      const p = field[id(i + a[0], j + a[1], k + a[2])], q = field[id(i + b[0], j + b[1], k + b[2])];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q); n++; x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t;
    }
    if (!n) continue;
    corner[id(i, j, k)] = places.length; places.push([from[0] + (i + x / n) * step, from[1] + (j + y / n) * step, from[2] + (k + z / n) * step]);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let axis = 0; axis < 3; axis++) {
    const a = field[id(i, j, k)], b = field[id(i + Number(axis === 0), j + Number(axis === 1), k + Number(axis === 2))];
    if (a < 0 === b < 0) continue;
    const q = axis === 0 ? [[0, -1, -1], [0, 0, -1], [0, 0, 0], [0, -1, 0]] : axis === 1 ? [[-1, 0, -1], [-1, 0, 0], [0, 0, 0], [0, 0, -1]] : [[-1, -1, 0], [0, -1, 0], [0, 0, 0], [-1, 0, 0]];
    const c = q.map(([x, y, z]) => corner[id(i + x, j + y, k + z)]);
    if (c.some((each) => each < 0)) continue;
    if (a < 0) index.push(c[0], c[1], c[2], c[0], c[2], c[3]); else index.push(c[0], c[2], c[1], c[0], c[3], c[2]);
  }
  const e = step * 0.3, slope = ([x, y, z], h = e) => { const g = [at(x + h, y, z) - at(x - h, y, z), at(x, y + h, z) - at(x, y - h, z), at(x, y, z + h) - at(x, y, z - h)], l = hypot(...g) || 1; return g.map((v) => v / l); };
  for (const p of places) for (let n = 0; n < 3; n++) { const g = slope(p), d = clamp(at(...p), -step * 0.5, step * 0.5); for (const a of [0, 1, 2]) p[a] -= g[a] * d * 0.8; }
  const normals = places.map((p) => slope(p, step * 0.55));
  /** How much light reaches a place, from the room there is in front of it. */
  const open = places.map((p, i) => { let sum = 0, all = 0; for (const [far, much] of [[0.012, 1], [0.03, 1], [0.065, 0.9]]) { sum += clamp(at(p[0] + normals[i][0] * far, p[1] + normals[i][1] * far, p[2] + normals[i][2] * far) / far) * much; all += much; } return sum / all; });
  return { places, normals, open, index, metal: places.map((p) => Number(metal?.(...p) ?? false)) };
}

/** One number in the file is this part of a square. */
const UNIT = 1 / 20000, parts = [], table = {};
let offset = 0;
const add = (data) => { const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - bytes.length % 4) % 4, from = offset; parts.push(bytes, Buffer.alloc(pad)); offset += bytes.length + pad; return from; };
for (const [name, shape] of Object.entries(shapes)) table[name] = [0.0155, 0.024].map((step) => {
  const { places, normals, open, metal, index } = mesh(shape, step);
  if (places.length > 65535) throw new Error(name);
  console.log(name, step, places.length, "corners", index.length / 3, "triangles");
  return { corners: places.length, at: add(Int16Array.from(places.flatMap((p) => [...p, 0]), (v) => Math.round(v / UNIT))), normal: add(Int8Array.from(normals.flatMap((n) => [...n, 0]), (v) => Math.round(v * 127))), made: add(Uint8Array.from(places.flatMap((_, i) => [metal[i] * 255, Math.round(open[i] * 255), 0, 0]))), index: add(Uint16Array.from(index)), sides: index.length };
});
const head = Buffer.from(JSON.stringify({ unit: UNIT, table })), padded = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]), long = Buffer.alloc(4);
long.writeUInt32LE(padded.length);
const folder = fileURLToPath(new URL("../../public/models/chess/", import.meta.url));
mkdirSync(folder, { recursive: true });
writeFileSync(`${folder}carvings.bin`, Buffer.concat([long, padded, ...parts]));
console.log(`${((4 + padded.length + offset) / 1024).toFixed(0)} KB`);
