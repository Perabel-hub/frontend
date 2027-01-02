/**
 * The sounds of Go, worked out sample by sample on this device. No recording is used.
 * A thing that is struck is a few resonators, set going by one short push, as a stone that meets wood does it.
 */
export type Code = "b" | "w";
/** Where on the board: wood that is free in the middle answers fully, at the edge shortly, in a corner hardly at all. */
export const ZONES = ["middle", "edge", "corner"] as const;
export type Zone = (typeof ZONES)[number];
/** So many contacts are made of each colour and zone and heard in turn. */
export const VARIANTS = 8;

export type Mode = [hz: number, strength: number, /** Until it has sunk by 40 dB. */ seconds: number];
const TAU = Math.PI * 2;

/** Random numbers that are the same each time, so that each sound keeps its character. */
export function dice(seed: number) { let n = seed * 7919 + 13; return () => (n = n * 16807 % 2147483647) / 2147483647; }
type Dice = ReturnType<typeof dice>;
export const near = (random: Dice, part: number) => 1 + (random() * 2 - 1) * part;

/** One filter of the second order, run over the samples in place. */
export function filter(data: Float32Array, rate: number, type: "low" | "high" | "band", hz: number, q = Math.SQRT1_2) {
  const w = TAU * Math.min(hz, rate * 0.45) / rate, cos = Math.cos(w), alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
  const [b0, b1, b2] = type === "band" ? [alpha, 0, -alpha] : type === "low" ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : [(1 + cos) / 2, -1 - cos, (1 + cos) / 2];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i], y = (b0 * x + b1 * x1 + b2 * x2 + 2 * cos * y1 - (1 - alpha) * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; data[i] = y1 = y;
  }
  return data;
}
/** The push that one thing gives another while they touch: the harder both are, the shorter it is. */
export function push(out: Float32Array, rate: number, seconds: number, at = 0, strength = 1) {
  const from = Math.floor(at * rate), long = Math.max(2, Math.round(seconds * rate));
  for (let i = 0; i < long && from + i < out.length; i++) out[from + i] += strength * (0.5 - 0.5 * Math.cos(TAU * i / long));
  return out;
}
/** Adds what rings after this push. Every mode is as loud as it is told to be, however long the push was. */
export function ring(out: Float32Array, blow: Float32Array, rate: number, modes: Mode[], strength: number, pitch: number, long: number, random: Dice) {
  const own = new Float32Array(out.length);
  for (const [hz, much, seconds] of modes) {
    const w = TAU * hz * pitch * near(random, 0.007) / rate, r = Math.exp(-4.6 / (seconds * long * near(random, 0.06) * rate)), a = 2 * r * Math.cos(w), b = r * r;
    let y1 = 0, y2 = 0, most = 1e-9;
    for (let i = 0; i < out.length; i++) { const y = blow[i] + a * y1 - b * y2; y2 = y1; own[i] = y1 = y; if (y > most) most = y; else if (-y > most) most = -y; }
    const loud = strength * much * near(random, 0.08) / most;
    for (let i = 0; i < out.length; i++) out[i] += own[i] * loud;
  }
}
/** How loud a short sound seems: what the ear takes in over some 60 ms, without the lows, which it hardly hears. */
export function loudnessOf(data: Float32Array, rate: number) {
  const heard = filter(filter(Float32Array.from(data), rate, "high", 300), rate, "low", 9000), keep = Math.exp(-1 / (rate * 0.06));
  let now = 0, most = 0;
  for (const value of heard) { now = now * keep + value * value * (1 - keep); most = Math.max(most, now); }
  return Math.sqrt(most);
}
/** Makes a sound seem as loud as all others of its kind, and lets its end fade, so that no cut is heard. */
export function finish(out: Float32Array<ArrayBuffer>, rate: number, loud: number, fade = 0.02) {
  const tail = Math.floor(rate * fade), by = loud / loudnessOf(out, rate);
  let most = 0;
  for (let i = 0; i < out.length; i++) { out[i] *= by * Math.min(1, (out.length - 1 - i) / tail); most = Math.max(most, Math.abs(out[i])); }
  // None may be a sudden blow among the others.
  if (most > 0.95) for (let i = 0; i < out.length; i++) out[i] *= 0.95 / most;
  return out;
}

/** What touches, what the stone itself does, and what the board of kaya does. No mode is a multiple of another, so no note is heard. */
const contact: Mode[] = [[1910, 0.55, 0.011], [2630, 0.5, 0.009], [3420, 0.3, 0.007]];
const stone: Mode[] = [[1184, 0.5, 0.036], [1523, 0.46, 0.028], [2087, 0.24, 0.02]];
const board: Mode[] = [[372, 0.42, 0.082], [486, 0.6, 0.074], [631, 0.58, 0.06], [797, 0.44, 0.048], [894, 0.3, 0.04]];
/** Slate is a little lower and calmer, shell clearer. Both keep the weight of the wood. */
const colours = {
  b: { pitch: 1, contact: 0.86, stone: 0.46, board: 0.62, touch: 0.00062, top: 4300, long: 1.04 },
  w: { pitch: 1.055, contact: 1.02, stone: 0.54, board: 0.54, touch: 0.00048, top: 5300, long: 1 },
};
const zones: Record<Zone, { board: number; long: number; contact: number; pitch: number }> = {
  middle: { board: 1, long: 1, contact: 1, pitch: 1 }, edge: { board: 0.76, long: 0.78, contact: 1.07, pitch: 1.03 }, corner: { board: 0.58, long: 0.62, contact: 1.12, pitch: 1.055 },
};
/** How loud a stone is before it is played. All other sounds are measured against it. */
export const PLACED_LOUD = 0.07;
export const PLACED_SECONDS = 0.17;

/** One stone that is put down: the touch, the stone, the wood under it and the first answers of a small room. */
export function placedSamples(rate: number, code: Code, zone: Zone, variant: number): Float32Array<ArrayBuffer> {
  const how = colours[code], where = zones[zone], random = dice(variant + 1 + (code === "w" ? 40 : 0) + ZONES.indexOf(zone) * 100);
  const out = new Float32Array(Math.floor(rate * PLACED_SECONDS)), blow = push(new Float32Array(out.length), rate, how.touch * near(random, 0.12));
  // A stone is never quite flat when it arrives: its other side follows at once, far too soon and softly to be heard by itself.
  push(blow, rate, how.touch * 1.3, 0.0028 + random() * 0.0022, 0.1 + random() * 0.08);
  const pitch = how.pitch * near(random, 0.012), long = how.long * near(random, 0.07), dry = near(random, 0.09);
  // The roughness of both faces, over after a few thousandths of a second.
  const noise = new Float32Array(out.length);
  for (let i = 0; i < rate * 0.012; i++) { const t = i / rate; noise[i] = (random() * 2 - 1) * Math.exp(-t * 4.6 / 0.0062) * Math.min(1, t / 0.0003); }
  filter(filter(noise, rate, "band", 2550 * pitch * near(random, 0.05), 0.75), rate, "low", 4200);
  const much = how.contact * where.contact * dry * 0.42 / Math.sqrt(noise.reduce((sum, value) => sum + value * value, 0) / (rate * 0.003));
  for (let i = 0; i < out.length; i++) out[i] += noise[i] * much;
  ring(out, blow, rate, contact, how.contact * where.contact * dry, pitch, 1, random);
  ring(out, blow, rate, stone, how.stone, pitch, long, random);
  // Wood is slower than stone, so it is pushed a little longer.
  const wood = new Float32Array(out.length);
  ring(wood, push(new Float32Array(out.length), rate, 0.0011 * near(random, 0.1)), rate, board, how.board * where.board / dry, pitch * where.pitch, long * where.long, random);
  for (let i = 0; i < out.length; i++) out[i] += wood[i];
  // The table and the nearest wall, dull and very quiet
  const back = filter(Float32Array.from(out), rate, "low", 1900);
  for (const [after, strength] of [[0.0093, 0.06], [0.0147, 0.045], [0.0218, 0.03]]) { const by = Math.floor(after * near(random, 0.05) * rate); for (let i = out.length - 1; i >= by; i--) out[i] += back[i - by] * strength; }
  filter(filter(out, rate, "high", 260), rate, "low", how.top * near(random, 0.03));
  return finish(out, rate, PLACED_LOUD, 0.05);
}

/** Two stones that touch: short, dry and without any ring of metal or glass. */
export function clinkSamples(rate: number, variant: number): Float32Array<ArrayBuffer> {
  const random = dice(variant + 301), out = new Float32Array(Math.floor(rate * 0.07)), blow = push(new Float32Array(out.length), rate, 0.0005);
  push(blow, rate, 0.0006, 0.009 + random() * 0.009, 0.25 + random() * 0.2);
  ring(out, blow, rate, [[1630, 0.5, 0.02], [2240, 0.45, 0.015], [2980, 0.22, 0.01], [720, 0.25, 0.024]], 1, near(random, 0.07), 1, random);
  filter(filter(out, rate, "high", 480), rate, "low", 4200);
  return finish(out, rate, PLACED_LOUD);
}
/** A stone that falls among others in a bowl of wood. */
export function bowlSamples(rate: number, variant: number): Float32Array<ArrayBuffer> {
  const random = dice(variant + 401), out = new Float32Array(Math.floor(rate * 0.16)), blow = new Float32Array(out.length);
  // It touches one stone, rolls and touches the next.
  for (let at = 0, strength = 1, k = 0; k < 3; k++) { push(blow, rate, 0.0007, at, strength); at += 0.016 + random() * 0.02; strength *= 0.36 + random() * 0.2; }
  ring(out, blow, rate, [[1480, 0.34, 0.018], [2110, 0.26, 0.013], [2760, 0.12, 0.009]], 1, near(random, 0.06), 1, random);
  ring(out, blow, rate, [[418, 0.4, 0.07], [587, 0.5, 0.058], [846, 0.32, 0.04]], 1, near(random, 0.05), 1, random);
  filter(filter(out, rate, "high", 280), rate, "low", 3400);
  return finish(out, rate, PLACED_LOUD);
}
/** A small piece of wood on wood, for everything that is not a stone. */
export function knockSamples(rate: number, variant: number): Float32Array<ArrayBuffer> {
  const random = dice(variant + 501), out = new Float32Array(Math.floor(rate * 0.12)), blow = push(new Float32Array(out.length), rate, 0.0016);
  ring(out, blow, rate, [[612, 0.7, 0.05], [873, 0.6, 0.042], [1291, 0.34, 0.028], [1846, 0.12, 0.016]], 1, near(random, 0.02), 1, random);
  filter(filter(out, rate, "high", 300), rate, "low", 2800);
  return finish(out, rate, PLACED_LOUD);
}
/** The whole board, laid down softly: low, quiet and soon gone. */
export function boardSamples(rate: number): Float32Array<ArrayBuffer> {
  const random = dice(601), out = new Float32Array(Math.floor(rate * 0.62)), blow = push(new Float32Array(out.length), rate, 0.0034);
  ring(out, blow, rate, [[214, 0.5, 0.42], [287, 0.55, 0.36], [411, 0.42, 0.26], [563, 0.28, 0.18], [838, 0.14, 0.09]], 1, 1, 1, random);
  filter(filter(out, rate, "high", 130), rate, "low", 1900);
  return finish(out, rate, PLACED_LOUD, 0.12);
}
/** A plucked string of silk, as on an old zither: a round start and a soft, uneven end. Played at 220 Hz. */
export const STRING_HZ = 220;
export function stringSamples(rate: number): Float32Array<ArrayBuffer> {
  const random = dice(701), out = new Float32Array(Math.floor(rate * 1.7)), period = rate / STRING_HZ - 0.5, whole = Math.floor(period), part = period - whole;
  const line = new Float32Array(whole + 2);
  for (let i = 0; i < line.length; i++) line[i] = random() * 2 - 1;
  // Silk is soft, and it is plucked away from its end.
  filter(line, rate, "low", 1500);
  const pick = Math.floor(line.length * 0.21), shape = line.map((value, i) => value - line[(i + pick) % line.length]);
  let at = 0, last = 0;
  for (let i = 0; i < out.length; i++) {
    const a = shape[at], b = shape[(at + 1) % shape.length], now = a + (b - a) * part;
    out[i] = now;
    shape[at] = (now * 0.5 + last * 0.5) * 0.9945;
    last = now;
    at = (at + 1) % shape.length;
  }
  filter(filter(out, rate, "low", 2400), rate, "high", 120);
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / (rate * 0.0025)) * Math.exp(-i / rate * 1.5);
  return finish(out, rate, PLACED_LOUD, 0.3);
}

/** Deals every number once before any comes again, and never the same one twice in a row. */
export function shuffled(count: number, random = Math.random) {
  let left: number[] = [], last = -1;
  return () => {
    if (!left.length) {
      left = Array.from({ length: count }, (_, i) => i);
      for (let i = count - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [left[i], left[k]] = [left[k], left[i]]; }
      if (left.at(-1) === last) [left[0], left[count - 1]] = [left[count - 1], left[0]];
    }
    return last = left.pop()!;
  };
}

/** The place on a board of any size, as the ear needs it. */
export type Spot = { /** From -1 at the left to 1 at the right. */ side: number; zone: Zone };
export function spotAt(i: number, width: number, height = width): Spot {
  const x = i % width, y = Math.floor(i / width), middle = (width - 1) / 2, far = (at: number, size: number) => Math.min(at, size - 1 - at) / ((size - 1) / 2);
  const close = [far(x, width), far(y, height)].filter((part) => part < 0.24).length;
  return { side: (x - middle) / middle, zone: ZONES[close] };
}
