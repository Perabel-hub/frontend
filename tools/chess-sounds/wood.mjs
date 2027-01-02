/**
 * Wood that touches wood, worked out as it happens: a blow presses for a millisecond or two and lets go, and whatever it hits
 * answers with its own many short tones. No recording is used. How hard and how heavy a blow is decides how bright it sounds.
 */
export const RATE = 44100;
const TAU = Math.PI * 2;
export function dice(seed) { let s = seed | 0; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const blank = (ms) => new Float32Array(Math.round(ms * RATE / 1000));
/** One biquad of the cookbook of R. Bristow-Johnson. */
export function filter(x, type, hz, q = Math.SQRT1_2, db = 0) {
  const w = TAU * hz / RATE, c = Math.cos(w), a = Math.sin(w) / (2 * q), A = 10 ** (db / 40);
  const [b0, b1, b2, a0, a1, a2] = type === "hp" ? [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + a, -2 * c, 1 - a] : type === "lp" ? [(1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a] : type === "bp" ? [a, 0, -a, 1 + a, -2 * c, 1 - a] : [1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A];
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
/** How strongly each tone of a body answers a push: [Hz, strength, how many times it swings before it is faint]. */
export function ring(push, modes) {
  const out = new Float32Array(push.length);
  for (const [hz, loud, swings] of modes) {
    // A resonator for each tone, driven by the push itself
    const fall = Math.exp(-Math.PI * hz / swings / RATE), c = 2 * fall * Math.cos(TAU * hz / RATE), d = fall * fall, gain = loud * Math.sin(TAU * hz / RATE);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < push.length; i++) { const v = c * y1 - d * y2 + gain * push[i]; y2 = y1; y1 = v; out[i] += v; }
  }
  return out;
}
/** The board: a plate of maple and walnut in a thick frame. It has many tones close together, so none of them is heard as a note. */
export function plate(random, { low = 300, high = 3200, tones = 26, swings = 15, slope = -0.22 } = {}) {
  return Array.from({ length: tones }, (_, i) => { const u = (i + 0.2 + random() * 0.6) / tones, hz = low * (high / low) ** (u ** 0.86); return [hz, (0.5 + random() * 0.8) * (low / hz) ** slope * (random() < 0.5 ? -1 : 1), swings * (0.8 + random() * 0.5)]; });
}
/** A turned man: a few clear tones of its own, far from any chord. */
export const turned = (random, base, swings = 20) => [[1, 1], [1.62, 0.72], [2.31, 0.5], [3.27, 0.3], [4.4, 0.16]].map(([times, loud]) => [base * times * (0.985 + random() * 0.03), loud * (0.75 + random() * 0.5), swings * (0.85 + random() * 0.3)]);
/** The push of one contact at `at` ms: it swells and lets go within `ms`. The fibres make it a little uneven. */
export function press(out, at, ms, strength, random, rough = 0.16) {
  const from = Math.round(at * RATE / 1000), n = Math.max(6, Math.round(ms * 0.42 * RATE / 1000)); let before = 0;
  for (let i = 0; i < n && from + i < out.length; i++) { const v = Math.sin(Math.PI * i / n) ** 1.5; before += (random() * 2 - 1 - before) * 0.5; out[from + i] += v * (1 + before * rough * 3) * strength / Math.sqrt(n); }
}
/** The dry touch of grain on grain: a few milliseconds of noise round 2300 Hz, which tell the ear that the blow is near and hard. */
export function touch(out, at, much, random, { hz = 2300, ms = 9 } = {}) {
  const part = blank(ms * 2.4), most = Math.max(...out.map(Math.abs)); for (let i = 0; i < part.length; i++) { const t = i / RATE * 1000; part[i] = (random() * 2 - 1) * Math.exp(-4.6 * t / ms) * Math.min(1, t / 0.5); }
  const soft = filter(part, "bp", hz * (0.96 + random() * 0.08), 0.8); let loud = 0; for (const v of soft) loud = Math.max(loud, Math.abs(v));
  return add(out, soft, at, most * much / loud);
}
/** Wood that is drawn over wood: fibres catch and let go, many hundred times a second. `shape` gives its strength from 0 to 1. */
export function rub(ms, random, { from = 700, to = 1500, grain = 420, wide = 0.8, shape = (u) => Math.sin(Math.PI * u) }) {
  const out = blank(ms), n = out.length; let hold = 0, next = 0, y1 = 0, y2 = 0, x1 = 0, x2 = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (i >= next) { hold = (random() * 2 - 1) * (0.4 + random() * 0.6); next = i + RATE / grain * (0.35 + random() * 1.3); }
    hold *= 0.965; const x = hold + (random() * 2 - 1) * 0.16;
    const hz = from + (to - from) * u, w = TAU * hz / RATE, a = Math.sin(w) / (2 * wide), v = (a * (x - x2) + 2 * Math.cos(w) * y1 - (1 - a) * y2) / (1 + a);
    x2 = x1; x1 = x; y2 = y1; y1 = v; out[i] = v * shape(u);
  }
  return out;
}
export function add(out, part, ms = 0, much = 1) { const from = Math.round(ms * RATE / 1000); for (let i = 0; i < part.length && from + i < out.length; i++) out[from + i] += part[i] * much; return out; }
/** A small room with books in it: what comes back is soft, short and without a tail. */
export function room(x, { ms = 110, db = -21, dark = 2600 } = {}, random = dice(5)) {
  const n = Math.round(ms * RATE / 1000), out = Float32Array.from(x), much = 10 ** (db / 20); let echoes = [];
  for (let k = 0; k < 26; k++) { const at = (0.07 + 0.93 * ((k + random()) / 26)) * n; echoes.push([Math.round(at), (random() < 0.5 ? -1 : 1) * Math.exp(-4 * at / n)]); }
  const wet = new Float32Array(x.length);
  for (const [at, loud] of echoes) for (let i = at; i < x.length; i++) wet[i] += x[i - at] * loud;
  const soft = filter(filter(wet, "lp", dark), "hp", 260);
  for (let i = 0; i < out.length; i++) out[i] += soft[i] * much * 1.6;
  return out;
}
/** How loud the loudest twentieth of a second is, heard as by an ear that minds 2 to 5 kHz more and the deep less. */
export function felt(x) {
  const y = filter(filter(x, "bell", 3200, 0.8, 4), "hp", 150), w = Math.round(RATE * 0.05); let sum = 0, most = 0;
  for (let i = 0; i < y.length; i++) { sum += y[i] ** 2 - (i >= w ? y[i - w] ** 2 : 0); most = Math.max(most, sum); }
  return Math.sqrt(most / w);
}
/** The last touch to every sound: no rumble, nothing shrill, a soft ceiling, a quick clean start and no cut at its end. */
export function finish(x, { hp = 130, lp = 5200, fade = 25, gentle = 0, rise = 0 } = {}) {
  let y = filter(filter(filter(x, "hp", hp), "lp", lp), "bell", 3600, 0.8, -2.5 - gentle);
  const much = 0.1 / felt(y), top = 0.8, n = y.length, end = Math.min(n, Math.round(fade * RATE / 1000)), start = Math.round(rise * RATE / 1000);
  y = y.map((v) => { v *= much; const a = Math.abs(v); return a < 0.5 ? v : Math.sign(v) * (0.5 + (top - 0.5) * Math.tanh((a - 0.5) / (top - 0.5))); });
  for (let i = 0; i < end; i++) y[n - 1 - i] *= Math.sin(i / end * Math.PI / 2) ** 2;
  for (let i = 0; i < start; i++) y[i] *= i / start;
  return y;
}
