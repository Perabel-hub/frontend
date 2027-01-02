/** How a stone is put down. The match uses `premium`; the others are only made to compare them by ear (see scripts/gomoku-stone-wav.mjs). */
export type StoneStyle = "soft" | "premium" | "crisp";
export const STONE_STYLE: StoneStyle = "premium";
/** So many contacts are made of each colour and heard in turn. */
export const STONE_VARIANTS = 7;
type Part = [hz: number, strength: number, /** Until it has sunk by 40 dB. */ seconds: number];
type Style = { touch: number; body: number; wood: number; grain: number; /** Seconds until the first peak. */ rise: number; long: number; /** Above this it is softened. */ top: number };

const TAU = Math.PI * 2;
const styles: Record<StoneStyle, Style> = {
  soft: { touch: 0.8, body: 0.9, wood: 0.34, grain: 0.035, rise: 0.001, long: 1, top: 4200 },
  premium: { touch: 1.3, body: 0.66, wood: 0.3, grain: 0.055, rise: 0.0005, long: 1, top: 5800 },
  crisp: { touch: 1.35, body: 0.62, wood: 0.16, grain: 0.07, rise: 0.0003, long: 0.9, top: 7200 },
};
// None is a multiple of another, so that they are heard as one hard thing and not as a note.
const touch: Part[] = [[1985, 0.5, 0.017], [2540, 0.42, 0.014], [3130, 0.24, 0.011]];
const body: Part[] = [[1130, 0.5, 0.042], [1367, 0.62, 0.036], [1718, 0.44, 0.028]];
const wood: Part[] = [[668, 0.6, 0.064], [791, 0.55, 0.056], [934, 0.4, 0.046]];
/** Shell is a little clearer than slate, which lets the board answer a little more. */
const colours = { b: { pitch: 1, touch: 1, wood: 1, long: 1.12 }, w: { pitch: 1.04, touch: 1.12, wood: 0.8, long: 1.02 } };

/** Random numbers that are the same each time, so that each contact keeps its character. */
function dice(seed: number) { let n = seed * 7919 + 13; return () => (n = n * 16807 % 2147483647) / 2147483647; }
/** One filter of the second order, run over the samples in place. */
function filter(data: Float32Array, rate: number, type: "low" | "high" | "band", hz: number, q = Math.SQRT1_2) {
  const w = TAU * hz / rate, cos = Math.cos(w), alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
  const [b0, b1, b2] = type === "band" ? [alpha, 0, -alpha] : type === "low" ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : [(1 + cos) / 2, -1 - cos, (1 + cos) / 2];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i], y = (b0 * x + b1 * x1 + b2 * x2 + 2 * cos * y1 - (1 - alpha) * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; data[i] = y1 = y;
  }
  return data;
}
/** How loud a short sound seems: what the ear takes in over some 60 ms, without the lows, which it hardly hears. */
export function stoneLoudness(data: Float32Array, rate: number) {
  const heard = filter(filter(Float32Array.from(data), rate, "high", 500), rate, "low", 9000), keep = Math.exp(-1 / (rate * 0.06));
  let now = 0, most = 0;
  for (const value of heard) { now = now * keep + value * value * (1 - keep); most = Math.max(most, now); }
  return Math.sqrt(most);
}
/** Every contact seems just as loud, whatever its colour and style. */
const LOUD = 0.07;

/**
 * One stone on a board of dry wood, worked out sample by sample: the touch (noise round 2400 Hz and what rings with it),
 * the hard stone itself, and the wood that answers very quietly. What lies under 400 Hz would make it a drum and is taken out.
 */
export function stoneSamples(rate: number, code: "b" | "w", variant: number, style: StoneStyle = STONE_STYLE): Float32Array<ArrayBuffer> {
  const how = styles[style], colour = colours[code], random = dice(variant + 1), near = (part: number) => 1 + (random() * 2 - 1) * part;
  const out = new Float32Array(Math.floor(rate * 0.11)), long = how.long * colour.long * near(0.05);
  const ring = (parts: Part[], strength: number, rise: number) => {
    for (const [hz, much, seconds] of parts) {
      const step = TAU * hz * colour.pitch * near(0.006) / rate, fall = 4.6 / (seconds * long * near(0.03)), loud = strength * much * near(0.06);
      for (let i = 0; i < out.length; i++) { const t = i / rate; out[i] += Math.sin(step * i) * loud * Math.exp(-t * fall) * (1 - Math.exp(-t * 3 / rise)); }
    }
  };
  const noise = new Float32Array(out.length);
  for (let i = 0; i < rate * 0.03; i++) { const t = i / rate; noise[i] = (random() * 2 - 1) * Math.exp(-t * 4.6 / (0.013 * long)) * Math.min(1, t / how.rise); }
  filter(noise, rate, "band", 2400 * colour.pitch * near(0.03), 0.8);
  // Just as much of it each time: only its grain differs.
  const much = how.touch * colour.touch * 0.9 / Math.sqrt(noise.reduce((sum, value) => sum + value * value, 0) / (rate * 0.004));
  for (let i = 0; i < out.length; i++) out[i] += noise[i] * much * 0.34;
  ring(touch, how.touch * colour.touch * 0.8, how.rise);
  ring(body, how.body, how.rise * 1.4);
  // The wood swells a moment after the stone has touched it.
  ring(wood, how.wood * colour.wood, 0.0025);
  filter(filter(out, rate, "high", 430), rate, "high", 430);
  filter(out, rate, "low", how.top * near(0.03));
  const tail = Math.floor(rate * 0.015), loud = LOUD / stoneLoudness(out, rate);
  for (let i = 0; i < out.length; i++) out[i] *= loud * Math.min(1, (out.length - 1 - i) / tail);
  return out;
}

/** Tiny scrapes of stone on fibre, one behind the other on one tape. Each contact takes another one. */
export const GRAINS = 40, GRAIN = 0.02;
export function grainSamples(rate: number, style: StoneStyle = STONE_STYLE): Float32Array<ArrayBuffer> {
  const gap = Math.floor(rate * GRAIN), out = new Float32Array(gap * GRAINS), random = dice(977);
  for (let k = 0; k < GRAINS; k++) {
    const long = 0.006 + random() * 0.005;
    for (let i = 0; i < rate * 0.014; i++) { const t = i / rate; out[k * gap + i] = (random() * 2 - 1) * Math.exp(-t * 4.6 / long) * Math.min(1, t / 0.0006); }
  }
  filter(filter(filter(out, rate, "band", 3500, 1.1), rate, "low", 5500), rate, "high", 1800);
  for (let i = 0; i < out.length; i++) out[i] *= styles[style].grain * 2;
  return out;
}
/** Takes each of `count` in turn, from a random one on, and never one beside the last. */
export function rounds(count: number, random = Math.random) {
  let now = Math.floor(random() * count);
  return () => now = (now + 3) % count;
}
