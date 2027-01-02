/** Simplex noise in three dimensions, and the curl of it: a flow without springs or drains, in which small things move as in air. */
const F = 1 / 3, G = 1 / 6, SIZE = 256;
const order = new Uint8Array(SIZE * 2), GRADS = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
for (let i = 0, now = 7; i < SIZE; i++) { order[i] = i; now = now * 16807 % 2147483647; const j = now % (i + 1); order[i] = order[j]; order[j] = i; }
for (let i = 0; i < SIZE; i++) order[i + SIZE] = order[i];
const corner = (hash: number, x: number, y: number, z: number) => {
  const t = 0.6 - x * x - y * y - z * z;
  if (t <= 0) return 0;
  const g = hash % 12 * 3;
  return t * t * t * t * (GRADS[g] * x + GRADS[g + 1] * y + GRADS[g + 2] * z);
};
export function simplex(x: number, y: number, z: number) {
  const s = (x + y + z) * F, i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) * G, a = x - i + t, b = y - j + t, c = z - k + t;
  const i1 = a >= b && a >= c ? 1 : 0, j1 = b > a && b >= c ? 1 : 0, k1 = i1 || j1 ? 0 : 1, i2 = a >= b || a >= c ? 1 : 0, j2 = b > a || b >= c ? 1 : 0, k2 = c > a || c > b ? 1 : 0;
  const I = i & 255, J = j & 255, K = k & 255;
  return 32 * (corner(order[I + order[J + order[K]]], a, b, c)
    + corner(order[I + i1 + order[J + j1 + order[K + k1]]], a - i1 + G, b - j1 + G, c - k1 + G)
    + corner(order[I + i2 + order[J + j2 + order[K + k2]]], a - i2 + 2 * G, b - j2 + 2 * G, c - k2 + 2 * G)
    + corner(order[I + 1 + order[J + 1 + order[K + 1]]], a - 1 + 3 * G, b - 1 + 3 * G, c - 1 + 3 * G));
}
const E = 0.12;
/** The flow at a place, written into `to`. */
export function curl(x: number, y: number, z: number, to: { x: number; y: number; z: number }) {
  const a = (px: number, py: number, pz: number) => simplex(px, py, pz), b = (px: number, py: number, pz: number) => simplex(px + 31.4, py - 17.2, pz + 9.7), c = (px: number, py: number, pz: number) => simplex(px - 11.9, py + 42.1, pz - 23.3);
  to.x = (c(x, y + E, z) - c(x, y - E, z) - b(x, y, z + E) + b(x, y, z - E)) / (2 * E);
  to.y = (a(x, y, z + E) - a(x, y, z - E) - c(x + E, y, z) + c(x - E, y, z)) / (2 * E);
  to.z = (b(x + E, y, z) - b(x - E, y, z) - a(x, y + E, z) + a(x, y - E, z)) / (2 * E);
}
