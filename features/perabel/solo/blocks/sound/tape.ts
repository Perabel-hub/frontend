/** A sound that is worked out sample by sample, on two channels. Shows of the block game are far too rich to be played note by note: a splash alone is a hundred drops. Times are in seconds, pitches in Hertz, and `side` goes from -1 at the left to 1 at the right. */
export type Curve = number | readonly [from: number, to: number] | ((share: number) => number);
type Shape = { /** Seconds until it is at its loudest */ rise?: number; side?: Curve; /** How loud it is over its whole length, on top of rising and dying away */ swell?: (share: number) => number };
const at = (curve: Curve, share: number) => typeof curve === "number" ? curve : typeof curve === "function" ? curve(share) : curve[0] * (curve[1] / curve[0]) ** share;
const TURN = Math.PI * 2;

export function createTape(seconds: number, rate: number, random: () => number) {
  const size = Math.ceil(seconds * rate), left = new Float32Array(size), right = new Float32Array(size);
  const spread = (side: number): [number, number] => { const a = (Math.max(-1, Math.min(1, side)) + 1) * Math.PI / 4; return [Math.cos(a) * 1.2, Math.sin(a) * 1.2]; };
  /** Goes through the samples of one sound. `next` gives the sample for a time since its beginning; what changes slowly is asked only every 32 samples. */
  function lay(from: number, long: number, loud: number, { rise = .002, side = 0, swell }: Shape, slow: (share: number, time: number) => void, next: (time: number) => number) {
    const first = Math.max(0, Math.round(from * rate)), many = Math.min(size - first, Math.round(long * rate)), step = 1 / rate, fall = 5 / Math.max(.001, long - rise);
    let [l, r] = [0, 0], own = 1;
    for (let i = 0; i < many; i++) {
      const time = i * step;
      if (i % 32 === 0) { const share = i / many; slow(share, time); [l, r] = spread(typeof side === "number" ? side : Array.isArray(side) ? side[0] + (side[1] - side[0]) * share : at(side, share)); own = swell ? swell(share) : 1; }
      const body = (time < rise ? time / rise : swell ? 1 : Math.exp(-(time - rise) * fall)) * Math.min(1, (many - i) / 240), value = next(time) * body * own * loud;
      left[first + i] += value * l; right[first + i] += value * r;
    }
  }
  const tape = {
    left, right, rate, seconds,
    /** Noise round one pitch. `wide` is how much of its neighbours is heard, from .05 to 2. */
    air(from: number, long: number, hz: Curve, wide: number, loud: number, shape: Shape = {}) {
      let low = 0, band = 0, f = 0, damp = wide;
      lay(from, long, loud * (1 + .5 / Math.sqrt(wide)), { rise: long * .15, ...shape }, share => { f = 2 * Math.sin(Math.PI * Math.min(rate / 6.5, at(hz, share)) / rate); /* Wider than this it would run away. */ damp = Math.min(wide, (2 / f - f / 2) * .9); }, () => { const high = random() * 2 - 1 - low - damp * band; band += f * high; low += f * band; return band * damp; });
    },
    /** A tone that glides. `rough` bends its wave towards a saw, and `shake` lets its pitch tremble so many times a second. */
    tone(from: number, long: number, hz: Curve, loud: number, shape: Shape & { rough?: number; shake?: readonly [number, number] } = {}) {
      let phase = random(), f = 0; const rough = shape.rough ?? 0;
      lay(from, long, loud, shape, (share, time) => { f = at(hz, share) * (shape.shake ? 1 + shape.shake[1] * Math.sin(time * TURN * shape.shake[0]) : 1) / rate; }, () => { phase += f; if (phase >= 1) phase -= 1; const a = phase * TURN; return rough ? Math.sin(a + rough * Math.sin(a + rough * .9 * Math.sin(a * 2))) : Math.sin(a); });
    },
    /** Something hard that is struck: each of its parts rings at its own pitch and dies away on its own. */
    struck(from: number, hz: number, parts: readonly (readonly [part: number, long: number, loud: number])[], loud: number, side = 0, click = .3) {
      for (const [part, long, much] of parts) if (hz * part < rate * .42) tape.tone(from, long, [hz * part * 1.003, hz * part], loud * much, { rise: .0008, side });
      if (click) tape.air(from, .012, Math.min(7000, hz * 4), 1.4, loud * click, { rise: .0005, side });
    },
    /** Air that is caught in water, as in every drop that falls: one clear tone that climbs while it dies. Small bubbles are high and short. */
    bubble(from: number, hz: number, loud: number, side = 0, climb = .5) {
      const long = Math.min(.24, .016 + 26 / hz); tape.tone(from, long, share => hz * (1 + climb * share * share * 1.6), loud, { rise: .001, side });
    },
    /** A short tear: what breaks, snaps or sparks. Its pitch falls while it dies. */
    snap(from: number, hz: number, long: number, loud: number, side = 0) { tape.air(from, long, [hz * 1.5, hz * .55], .9, loud, { rise: .0006, side }); },
    /** A chip that only knows square waves, and noise that is made by throwing dice at a slow pace */
    chip(from: number, long: number, hz: Curve, loud: number, { duty = .5, dice = false, side = 0, flat = false }: { duty?: number; dice?: boolean; side?: number; flat?: boolean } = {}) {
      let phase = 0, f = 0, held = 1;
      lay(from, long, loud, { rise: .001, side, swell: flat ? () => 1 : share => Math.ceil((1 - share) * 15) / 15 }, share => { f = at(hz, share) / rate; }, () => { phase += f; if (phase >= 1) { phase %= 1; if (dice) held = random() > .5 ? 1 : -1; } return dice ? held : phase < duty ? 1 : -1; });
    },
    /** Takes away what cannot be heard, rounds off peaks, and makes the loudest sample as loud as `peak`. Nothing above `soft` is left, after `body` seconds only a faint rest goes on, and `round` is how many seconds its end is laid over its beginning, for what goes round and round. */
    finish(peak: number, { soft, body, round = 0 }: { soft?: number; body?: number; round?: number } = {}) {
      const open = soft ? 1 - Math.exp(-TURN * soft / rate) : 1, lap = Math.round(round * rate), long = size - lap, end = Math.min(.05, seconds * .3) * rate;
      let power = 0, most = 1e-6;
      for (const side of [left, right]) { let slow = 0, a = 0, b = 0; for (let i = 0; i < size; i++) { const one = Number.isFinite(side[i]) ? side[i] : 0; slow += (one - slow) * .0025; a += (one - slow - a) * open; b += (a - b) * open; side[i] = b; power += b * b; } }
      const even = Math.sqrt(power / size / 2) || 1;
      const [l, r] = [left, right].map(side => {
        for (let i = 0; i < size; i++) { const late = body ? i / rate - body : 0; side[i] = Math.tanh(side[i] / even * .17) * (lap ? 1 : Math.min(1, (size - i) / end)) * (late > 0 ? .045 + .955 * Math.exp(-late / (body! * .4)) : 1); }
        for (let i = 0; i < lap; i++) { const a = i / lap * Math.PI / 2; side[i] = side[i] * Math.sin(a) + side[long + i] * Math.cos(a); }
        for (let i = 0; i < long; i++) most = Math.max(most, Math.abs(side[i]));
        return lap ? side.slice(0, long) : side;
      });
      for (const side of [l, r]) for (let i = 0; i < side.length; i++) side[i] *= peak / most;
      return { left: l, right: r, rate };
    },
  };
  return tape;
}
export type Tape = ReturnType<typeof createTape>;
