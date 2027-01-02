/**
 * Sounds are worked out number by number, like a recording, before anybody hears them. Nothing here needs a browser, so a sound can also be measured in a test.
 * A tape has two sides, in samples from -1 to 1. Times are in seconds.
 */
export const RATE = 44100;
export type Tape = { left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> };
const TAU = Math.PI * 2;
/** The same seed always brings the same recording. */
export function chance(seed: number) {
  let state = (seed * 2654435761 + 1) | 0;
  const next = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { next, some: (low: number, high: number) => low + next() * (high - low), flat: () => next() * 2 - 1 };
}
export type Place = { /** From -1 at the left to 1 at the right. */ pan?: number; much?: number };
/** One tone of a body that was struck: its pitch, how strong it is, and the time in which it has lost 60 dB. */
export type Mode = readonly [hz: number, much: number, long: number];
/** What a held tone is made of: the strength of its partials, from the lowest one up. */
export type Timbre = readonly number[];
type Hiss = Place & { /** How narrow the band is: 0.5 is open air, 8 nearly whistles. */ narrow?: number; attack?: number; /** How fast it falls: 1 evenly, 3 quickly at first. */ fall?: number; /** Another air on each side. */ wide?: boolean; /** How much it comes and goes, and how often. */ gust?: number; often?: number };
type Hold = Place & { attack?: number; release?: number; /** How many play together, and how far they are apart in cents. */ voices?: number; apart?: number; vibrato?: number; /** How often it trembles. */ beat?: number; /** How its pitch moves: pairs of a share of the time and a factor. */ bend?: readonly (readonly [number, number])[]; /** Growls: how much, and how often. */ rough?: number; often?: number; spread?: number; /** Louder towards the middle. */ swell?: number };

const waves = new Map<string, Float32Array>();
function waveOf(parts: Timbre, hz: number) {
  // Nothing above what can be recorded, and the same table for neighbouring tones
  const most = Math.max(1, Math.min(parts.length, Math.floor(9000 / hz))), key = `${parts.slice(0, most).join()}`; let made = waves.get(key);
  if (!made) { made = new Float32Array(2049); for (let i = 0; i < 2048; i++) for (let n = 0; n < most; n++) made[i] += parts[n] * Math.sin(TAU * ((n + 1) * i / 2048 + n * n * 0.137)); made[2048] = made[0]; if (waves.size > 60) waves.clear(); waves.set(key, made); }
  return made;
}
const along = (path: readonly (readonly [number, number])[], x: number) => { let i = 1; while (i < path.length - 1 && path[i][0] < x) i++; const [a, b] = [path[i - 1], path[i]], k = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * (k * k * (3 - 2 * k)); };

export function createTape(seconds: number, seed: number) {
  const long = Math.ceil(seconds * RATE), left = new Float32Array(long), right = new Float32Array(long), luck = chance(seed), { some, flat } = luck;
  const sides = (pan = 0, much = 1) => [Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2 * much, Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2 * much] as const;
  const tape = {
    left, right, seconds, luck, some,
    /** A body is touched and rings. `touch` is how long the two are in contact, in milliseconds: the shorter, the brighter. */
    ring(at: number, modes: readonly Mode[], { pan, much, touch = 0.6 }: Place & { touch?: number } = {}) {
      const begin = Math.round(at * RATE), width = Math.max(2, Math.round(touch * RATE / 1000)), push = Float32Array.from({ length: width }, (_, i) => (1 - Math.cos(TAU * (i + 0.5) / width)) / width), [l, r] = sides(pan, much);
      for (const [hz, strong, fade] of modes) {
        if (hz > 16000) continue;
        const keep = Math.exp(-6.9 / (fade * RATE)), turn = TAU * hz / RATE, a = 2 * keep * Math.cos(turn), b = -keep * keep, size = Math.sin(turn) * strong, end = Math.min(long, begin + Math.ceil(fade * RATE * 1.15)); let y1 = 0, y2 = 0;
        for (let i = Math.max(0, begin); i < end; i++) { const n = i - begin, y = a * y1 + b * y2 + (n < width ? push[n] : 0); y2 = y1; y1 = y; left[i] += y * size * l; right[i] += y * size * r; }
      }
    },
    /** Air, water, cloth, sand: noise in a band that moves along three pitches. */
    hiss(at: number, time: number, path: readonly [number, number, number], { pan, much = 1, narrow = 0.8, attack = 0.3, fall = 1.6, wide = false, gust = 0, often = 1 }: Hiss = {}) {
      const begin = Math.round(at * RATE), count = Math.min(long - begin, Math.round(time * RATE)), [l, r] = sides(pan, much * 1.5); let low1 = 0, band1 = 0, low2 = 0, band2 = 0, f = 0, blow = 1, aim = 1, until = 0, left1 = 0;
      const q = 1 / narrow, even = Math.sqrt(narrow);
      for (let n = 0; n < count; n++) {
        if (n % 32 === 0) { const x = n / count, hz = x < 0.5 ? path[0] * (path[1] / path[0]) ** (x * 2) : path[1] * (path[2] / path[1]) ** (x * 2 - 1); f = 2 * Math.sin(Math.PI * Math.min(7500, hz) / RATE); left1 = Math.sqrt(1200 / Math.max(120, hz)); if (gust) { if (n >= until) { aim = 1 - gust * luck.next(); until = n + RATE / often * some(0.5, 1.5); } blow += (aim - blow) * 32 / RATE * often * 3; } }
        const x = n / count, loud = (x < attack ? Math.sin(x / attack * Math.PI / 2) ** 2 : (1 - (x - attack) / (1 - attack)) ** fall) * blow * even * left1;
        const white = flat(); low1 += f * band1; band1 += f * (white - low1 - q * band1); let other = band1;
        if (wide) { low2 += f * band2; band2 += f * (flat() - low2 - q * band2); other = band2; }
        const i = begin + n; if (i < 0) continue; left[i] += band1 * loud * l * 0.5; right[i] += other * loud * r * 0.5;
      }
    },
    /** A string that is plucked: a short noise runs round and round a loop and loses its high part first. */
    pluck(at: number, hz: number, time: number, { pan, much = 1, bright = 0.5, where = 0.17, bend = 0 }: Place & { bright?: number; /** Where along the string the finger is. */ where?: number; /** How much the tone is pressed up at first and sinks, in half tones. */ bend?: number } = {}) {
      const begin = Math.round(at * RATE), count = Math.min(long - begin, Math.round(time * RATE)), [l, r] = sides(pan, much), size = Math.ceil(RATE / hz * 1.2) + 4, line = new Float32Array(size), round = RATE / hz, soft = 0.5 - bright * 0.34, lag = soft / (1 - soft + soft), keep = Math.exp(-6.9 / (time * hz)), start = Math.round(round), pushed = new Float32Array(start); let dull = 0, before = 0;
      for (let i = 0; i < start; i++) { dull += (flat() - dull) * (0.16 + bright * 0.5); pushed[i] = dull; }
      const comb = Math.max(1, Math.round(start * where)); let mean = 0; for (let i = 0; i < start; i++) mean += pushed[i] / start;
      for (let n = 0, write = 0; n < count; n++) {
        const back = round / 2 ** (bend * Math.exp(-n / RATE * 9) / 12) - lag, whole = Math.floor(back), part = back - whole, a = line[(write - whole + size * 2) % size], b = line[(write - whole - 1 + size * 2) % size], old = a + (b - a) * part;
        const y = (before * soft + old * (1 - soft)) * keep + (n < start ? pushed[n] - mean : 0) - (n >= comb && n < start + comb ? (pushed[n - comb] - mean) * 0.85 : 0); before = old;
        line[write] = y; write = (write + 1) % size; const i = begin + n, edge = Math.min(1, n / 24, (count - n) / 900); left[i] += y * l * edge; right[i] += y * r * edge;
      }
    },
    /** A tone that is held: a bow, breath or voices. */
    hold(at: number, hz: number, time: number, timbre: Timbre, { pan = 0, much = 1, attack = 0.3, release = 0.4, voices = 1, apart = 8, vibrato = 0, beat = 5, bend, rough = 0, often = 28, spread = 0.5, swell = 0 }: Hold = {}) {
      const begin = Math.round(at * RATE), count = Math.min(long - begin, Math.round(time * RATE)), wave = waveOf(timbre, hz);
      for (let v = 0; v < voices; v++) {
        const off = voices > 1 ? v / (voices - 1) * 2 - 1 : 0, [l, r] = sides(Math.max(-1, Math.min(1, pan + off * spread)), much / Math.sqrt(voices)), own = 2 ** ((off * apart + some(-2, 2)) / 1200), late = some(0, 0.06) * (voices > 1 ? 1 : 0), speed = beat * some(0.92, 1.08), turned = some(0, TAU); let phase = luck.next() * 2048, step = 0, loud = 0, drift = 0, shake = 0;
        for (let n = 0; n < count; n++) {
          if (n % 16 === 0) { const t = n / RATE - late, x = n / count; drift += (flat() * 0.0016 - drift) * 0.02; const wobble = vibrato * Math.min(1, Math.max(0, t - 0.25) * 2) * Math.sin(TAU * speed * t + turned) / 1200; step = hz * own * 2 ** (wobble + drift) * (bend ? along(bend, x) : 1) * 2048 / RATE; shake = rough ? 1 - rough * (0.5 + 0.5 * Math.sin(TAU * often * t + 2 * Math.sin(TAU * often * 0.37 * t))) * some(0.7, 1) : 1; const up = Math.min(1, Math.max(0, t / attack)), down = Math.min(1, (time - n / RATE) / release); loud = (up * up * (3 - 2 * up)) * (down * down * (3 - 2 * down)) * (1 - swell + swell * Math.sin(Math.PI * x)) * shake; }
          phase += step; if (phase >= 2048) phase -= 2048; const at0 = phase | 0, y = (wave[at0] + (wave[at0 + 1] - wave[at0]) * (phase - at0)) * loud, i = begin + n; left[i] += y * l; right[i] += y * r;
        }
      }
    },
    /** A skin over a hollow body: it sinks a little in pitch as it comes to rest. */
    drum(at: number, hz: number, { pan, much = 1, long: fade = 0.9, slap = 0.3, drop = 0.35 }: Place & { long?: number; slap?: number; drop?: number } = {}) {
      const begin = Math.round(at * RATE), [l, r] = sides(pan, much), end = Math.min(long, begin + Math.ceil(fade * RATE * 1.1));
      for (const [k, strong, part] of [[1, 1, 1], [1.594, 0.5, 0.62], [2.136, 0.32, 0.45], [2.296, 0.24, 0.4], [2.653, 0.16, 0.32], [3.16, 0.1, 0.24]]) { const own = k * some(0.985, 1.015); let phase = 0; for (let i = begin; i < end; i++) { const t = (i - begin) / RATE, loud = Math.exp(-6.9 * t / (fade * part)) * strong * Math.min(1, t * 700); phase += TAU * hz * own * (1 + drop * Math.exp(-t * 26)) / RATE; const y = Math.sin(phase) * loud; left[i] += y * l * 0.5; right[i] += y * r * 0.5; } }
      if (slap) tape.hiss(at, 0.05, [1500, 800, 300], { pan, much: much * slap, attack: 0.03, fall: 2.5 });
    },
    /** Many small things, one after another or all at once. `thick` above 1 gathers them at the beginning, below 1 at the end. */
    many(count: number, at: number, time: number, run: (at: number, i: number, share: number) => void, thick = 1) { for (let i = 0; i < count; i++) { const share = count > 1 ? i / (count - 1) : 0; run(at + time * Math.min(1, Math.max(0, share ** thick + some(-0.3, 0.3) / count)), i, share); } },
    /** Walls that are near: a few dull answers within so many milliseconds. */
    walls(much: number, [near, far]: readonly [number, number] = [7, 34], hz = 2200) {
      const dryL = left.slice(), dryR = right.slice(), open = 1 - Math.exp(-TAU * hz / RATE);
      for (let k = 0; k < 6; k++) { const late = Math.round((near + (far - near) * (k / 5) ** 1.3 + some(0, 2)) * RATE / 1000), gain = much * (1 - k * 0.13) * (k % 2 ? 0.8 : 1), swap = k % 2; let a = 0, b = 0; for (let i = late; i < long; i++) { a += ((swap ? dryR : dryL)[i - late] - a) * open; b += ((swap ? dryL : dryR)[i - late] - b) * open; left[i] += a * gain * (swap ? 1 : 0.7); right[i] += b * gain * (swap ? 0.7 : 1); } }
    },
    /** Takes away what is above and below. */
    pass({ low = 0, high = 0 }: { low?: number; high?: number }) {
      for (const data of [left, right]) {
        if (high) for (let k = 0; k < 2; k++) { const open = 1 - Math.exp(-TAU * high / RATE); let y = 0; for (let i = 0; i < long; i++) { y += (data[i] - y) * open; data[i] = y; } }
        if (low) for (let k = 0; k < 2; k++) { const open = 1 - Math.exp(-TAU * low / RATE); let y = 0; for (let i = 0; i < long; i++) { y += (data[i] - y) * open; data[i] -= y; } }
      }
    },
    /** Every recording leaves with the same loudness, so that only the one who plays it decides how loud it is. Its peaks are rounded and its ends are silent. */
    done(loud = -20): Tape {
      const heard = loudness(tape), gain = 10 ** ((loud - heard) / 20), fade = Math.min(long, 400);
      for (const data of [left, right]) for (let i = 0; i < long; i++) { const y = data[i] * gain * Math.min(1, (long - i) / fade); data[i] = Math.abs(y) < 0.7 ? y : Math.sign(y) * (0.7 + 0.27 * Math.tanh((Math.abs(y) - 0.7) / 0.27)); }
      return { left, right };
    },
  };
  return tape;
}
export type Recorder = ReturnType<typeof createTape>;

/** How loud its loudest tenth of a second is for an ear, in dB: what is very low counts less, what is high counts more. */
export function loudness({ left, right }: Tape, window = 0.1) {
  const size = Math.max(1, Math.round(window * RATE)), step = size >> 2, sums: number[] = [];
  for (const data of [left, right]) {
    const deep = 1 - Math.exp(-TAU * 70 / RATE), mid = 1 - Math.exp(-TAU * 1500 / RATE); let a = 0, b = 0, c = 0, sum = 0, part = 0;
    for (let i = 0; i < data.length; i++) { a += (data[i] - a) * deep; const one = data[i] - a; b += (one - b) * deep; const two = one - b; c += (two - c) * mid; const heard = c + (two - c) * 1.58; sum += heard * heard; if ((i + 1) % step === 0) { sums[part] = (sums[part] ?? 0) + sum; part++; sum = 0; } }
    if (sum) sums[part] = (sums[part] ?? 0) + sum;
  }
  let most = 0; for (let i = 0; i < sums.length; i++) most = Math.max(most, (sums[i] + (sums[i + 1] ?? 0) + (sums[i + 2] ?? 0) + (sums[i + 3] ?? 0)) / size);
  return most ? 10 * Math.log10(most) : -120;
}
