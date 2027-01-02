/** Wood on wood, worked out sample by sample, and a few recorded knocks laid under it. */
import { dice, RATE } from "../petris-music/studio.mjs";

export { dice, RATE };
const TAU = Math.PI * 2;
export const empty = (seconds) => new Float32Array(Math.round(seconds * RATE));
/** One biquad of the cookbook of R. Bristow-Johnson. */
export function filter(x, type, hz, q = Math.SQRT1_2, db = 0) {
  const w = 2 * Math.PI * hz / RATE, c = Math.cos(w), a = Math.sin(w) / (2 * q), A = 10 ** (db / 40), r = 2 * Math.sqrt(A) * a;
  const [b0, b1, b2, a0, a1, a2] = type === "hp" ? [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + a, -2 * c, 1 - a] : type === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a] : type === "bp" ? [a, 0, -a, 1 + a, -2 * c, 1 - a]
    : type === "shelf" ? [A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r), A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r] : [1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A];
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
/** Lays `x` into `out` from this moment on. */
export function add(out, x, at = 0, loud = 1) { const from = Math.round(at * RATE); for (let i = Math.max(0, -from); i < x.length && from + i < out.length; i++) out[from + i] += x[i] * loud; return out; }
/** A body that rings: [hertz, how strongly, seconds until it is faint]. Each variant is a little out of tune with the others. */
export function body(modes, r, { spread = 0.03, rise = 0.0006 } = {}) {
  const made = modes.map(([hz, loud, long]) => [hz * (1 - spread / 2 + r() * spread), loud * (0.72 + r() * 0.56), long * (0.85 + r() * 0.3), r() * 0.5]), out = empty(Math.max(...made.map(([, , long]) => long)) * 7);
  for (const [hz, loud, long, phase] of made) for (let i = 0; i < out.length; i++) { const t = i / RATE; if (t > long * 7) break; out[i] += Math.sin(TAU * hz * t + phase) * loud * Math.exp(-t / long) * Math.min(1, t / rise); }
  return out;
}
/** A short rustle around one height. */
export function rustle(r, seconds, hz, { q = 0.8, rise = 0.0004, fade = seconds / 5, type = "bp" } = {}) {
  const raw = empty(seconds); for (let i = 0; i < raw.length; i++) raw[i] = r() * 2 - 1;
  const out = filter(raw, type, hz, q); for (let i = 0; i < out.length; i++) { const t = i / RATE; out[i] *= Math.min(1, t / rise) * Math.exp(-t / fade); }
  return out;
}
/** Air that swells and dies away while its height moves. */
export function air(r, seconds, [from, to], { q = 1.1, peak = 0.5 } = {}) {
  const out = empty(seconds), steps = 24, n = out.length, raw = empty(seconds); for (let i = 0; i < n; i++) raw[i] = r() * 2 - 1;
  let low = 0, band = 0;
  for (let i = 0; i < n; i++) { const u = i / n, hz = from * (to / from) ** u, f = 2 * Math.sin(Math.PI * hz / RATE); low += f * band; const high = raw[i] - low - band / q; band += f * high; const swell = u < peak ? Math.sin(u / peak * Math.PI / 2) ** 2 : Math.cos((u - peak) / (1 - peak) * Math.PI / 2) ** 2; out[i] = band * swell; }
  void steps; return out;
}
/** The first walls of a small wooden room. Nothing booms: it is over after a tenth of a second. */
export function room(x, much = 0.16, seconds = 0.11, seed = 7) {
  const r = dice(seed), out = empty(x.length / RATE + seconds); add(out, x);
  for (let k = 0; k < 14; k++) { const at = 0.006 + seconds * (k + r()) / 14; const wall = filter(x, "lp", 3400 - 2000 * at / seconds); add(out, wall, at, much * (r() > 0.5 ? 1 : -1) * Math.exp(-at / seconds * 2.6)); }
  return out;
}
/** Takes the top off the first millisecond, so that a knock is firm and not sharp. */
export const soften = (x, drive = 1.6) => { let most = 1e-9; for (const v of x) most = Math.max(most, Math.abs(v)); return x.map((v) => Math.tanh(v / most * drive) / Math.tanh(drive)); };
/** How loud the loudest twentieth of a second is, heard as by an ear that minds 2 to 5 kHz more and the deep less. */
export function felt(x) {
  const y = filter(filter(x, "bell", 3200, 0.8, 4), "hp", 150), w = Math.round(RATE * 0.05); let sum = 0, most = 0;
  for (let i = 0; i < y.length; i++) { sum += y[i] ** 2 - (i >= w ? y[i - w] ** 2 : 0); most = Math.max(most, sum); }
  return Math.sqrt(most / w);
}
