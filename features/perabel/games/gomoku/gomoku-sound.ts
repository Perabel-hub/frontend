import { GRAIN, grainSamples, GRAINS, rounds, STONE_VARIANTS, stoneSamples } from "@/features/perabel/games/gomoku/gomoku-stone";
import { createSynth } from "@/features/perabel/shared/effects/synth";

const TAU = Math.PI * 2, VARIANTS = 6;
/** How loud a placed stone is among the other sounds of the match. */
const PLACED = 0.72;
type Mode = [hz: number, strength: number, seconds: number];
/** What rings when slate or shell meets a board of kaya. Slate is duller and heavier, shell clearer and a little higher. */
const stones: Record<"b" | "w", { ring: Mode[]; wood: Mode[]; click: number }> = {
  b: { ring: [[1180, 0.5, 0.030], [2070, 0.42, 0.021], [3140, 0.24, 0.014], [4720, 0.12, 0.009]], wood: [[176, 0.95, 0.085], [292, 0.8, 0.064], [455, 0.5, 0.046], [705, 0.34, 0.032], [1010, 0.18, 0.022]], click: 0.34 },
  w: { ring: [[1490, 0.5, 0.034], [2630, 0.46, 0.025], [3980, 0.3, 0.017], [5860, 0.17, 0.011]], wood: [[198, 0.72, 0.075], [330, 0.7, 0.056], [512, 0.48, 0.041], [790, 0.34, 0.029], [1130, 0.2, 0.02]], click: 0.4 },
};
/** Random numbers that are the same each time, so that each variant keeps its character. */
function dice(seed: number) { let n = seed * 7919 + 13; return () => (n = n * 16807 % 2147483647) / 2147483647; }

/**
 * One contact, worked out sample by sample: `part` is either the stone (its first touch, its own ring and the tiny
 * second touch when it settles) or the wood under it. Both are kept apart, so that the place on the board can mix them.
 */
export function strikeSamples(rate: number, code: "b" | "w", part: "stone" | "wood", variant: number): Float32Array<ArrayBuffer> {
  const { ring, wood, click } = stones[code], random = dice(variant + 1 + (code === "w" ? 50 : 0) + (part === "wood" ? 100 : 0));
  const seconds = part === "stone" ? 0.16 : 0.34, out = new Float32Array(Math.floor(rate * seconds));
  const modes = (part === "stone" ? ring : wood).map(([hz, strength, long]) => ({ hz: hz * (0.975 + random() * 0.05), strength: strength * (0.75 + random() * 0.5), long: long * (0.85 + random() * 0.3), phase: random() * 0.6 }));
  // A stone is never put down quite flat: one edge touches first.
  const again = 0.007 + random() * 0.008, second = 0.16 + random() * 0.16;
  for (const [at, much] of part === "stone" ? [[0, 1], [again, second]] : [[0.0006, 1]]) {
    const first = Math.floor(at * rate);
    let low = 0;
    for (let i = first; i < out.length; i++) {
      const t = (i - first) / rate, rise = Math.min(1, t / (part === "stone" ? 0.0002 : 0.0014));
      let sum = 0;
      for (const { hz, strength, long, phase } of modes) if (t < long * 7) sum += Math.sin(TAU * hz * t + phase) * strength * Math.exp(-t / long);
      if (part === "stone" && t < 0.012) sum += (random() * 2 - 1) * click * 2 * Math.exp(-t / 0.0011);
      // The dry rustle of the fibres
      else if (part === "wood" && t < 0.05) { low += (random() * 2 - 1 - low) * 0.16; sum += low * 1.5 * Math.exp(-t / 0.012); }
      out[i] += sum * rise * much;
    }
  }
  // The last part fades out, so that no end is heard.
  const tail = Math.floor(rate * 0.02);
  for (let i = 0; i < tail; i++) out[out.length - 1 - i] *= i / tail;
  let most = 0;
  for (const value of out) most = Math.max(most, Math.abs(value));
  for (let i = 0; i < out.length; i++) out[i] *= 0.9 / most;
  return out;
}
/** A small bowl of bronze, struck softly: partials that are not quite in tune and die away one after another. */
function bowlSamples(rate: number, hz: number, seconds: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.floor(rate * seconds));
  for (const [times, strength, long] of [[1, 1, 1], [1.003, 0.5, 0.9], [2.01, 0.42, 0.55], [2.98, 0.2, 0.34], [4.21, 0.1, 0.2], [5.43, 0.05, 0.12]]) for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    out[i] += Math.sin(TAU * hz * times * t) * strength * Math.exp(-t / (seconds * 0.26 * long)) * Math.min(1, t / 0.004);
  }
  for (let i = 0; i < out.length; i++) out[i] *= 0.42 * Math.min(1, (out.length - i) / (rate * 0.05));
  return out;
}

/** Where a stone is put down: from -1 at the left to 1 at the right. */
export type Spot = { side: number };
type More = { delay?: number; strength?: number };

/** Every sound of Gomoku is made on this device. Nothing is heard before the player has touched the page or while it is hidden. */
export function createGomokuSound() {
  const synth = createSynth(), kept = new Map<string, AudioBuffer>();
  const pick = { b: rounds(STONE_VARIANTS), w: rounds(STONE_VARIANTS) };
  let level = 1;
  const silent = () => synth.now === null || !level || document.hidden;
  function sample(key: string, make: (rate: number) => Float32Array<ArrayBuffer>) {
    let found = kept.get(key);
    if (!found) { const made = make(synth.rate), buffer = synth.keep(made, made, synth.rate); if (!buffer) return null; kept.set(key, found = buffer); }
    return found;
  }
  const contact = (code: "b" | "w", part: "stone" | "wood", n: number) => sample(`${code} ${part} ${n}`, rate => strikeSamples(rate, code, part, n));
  const play = (buffer: AudioBuffer | null, strength: number, options: { delay?: number; side?: number; rate?: number; far?: number }) => buffer ? synth.show(buffer, strength, options) : () => {};
  const placed = (code: "b" | "w", n: number) => sample(`${code} placed ${n}`, rate => stoneSamples(rate, code, n)), grains = () => sample("grains", rate => grainSamples(rate));
  /** A stone is put down on the board: dry and close, without the room. No two in a row are quite the same. */
  function stone(code: "b" | "w", { side }: Spot, { delay = 0, strength = 1 }: More = {}) {
    if (silent()) return;
    const loud = strength * PLACED * (0.97 + Math.random() * 0.06), tape = grains();
    play(placed(code, pick[code]()), loud, { delay, side: side * 0.08, rate: 0.985 + Math.random() * 0.03 });
    if (tape) synth.clip(tape, Math.floor(Math.random() * GRAINS) * GRAIN, GRAIN * 0.9, loud, delay);
  }
  /** Stones that touch each other, as in a bowl. */
  function clink(delay: number, strength: number, side = 0, rate = 1.25) {
    play(contact(Math.random() < 0.5 ? "b" : "w", "stone", Math.floor(Math.random() * VARIANTS)), strength, { delay, side, rate: rate * (0.92 + Math.random() * 0.2), far: 0.14 });
  }
  const bowl = (hz: number, seconds: number, strength: number, { delay = 0, side = 0 }: { delay?: number; side?: number } = {}) =>
    play(sample(`bowl ${seconds}`, rate => bowlSamples(rate, 440, seconds)), strength, { delay, side, rate: hz / 440, far: 0.5 });
  const calm = <Given extends unknown[]>(run: (...given: Given) => void) => (...given: Given) => { if (!silent()) run(...given); };

  return {
    unlock() {
      synth.unlock();
      // Everything is worked out one after the other while nothing else happens, the placed stones first.
      const codes = ["b", "w"] as const, left = [
        ...codes.flatMap(code => Array.from({ length: STONE_VARIANTS }, (_, n) => () => placed(code, n))),
        ...codes.flatMap(code => Array.from({ length: VARIANTS }, (_, n) => () => { contact(code, "stone", n); contact(code, "wood", n); })),
      ];
      const next = () => { const make = left.shift(); if (!make || synth.now === null) return; make(); setTimeout(next, 20); };
      if (!kept.size) { grains(); setTimeout(next, 20); }
    },
    loud(next: number) { level = next; synth.loud(next); },
    stone,
    /** The lid comes off a bowl, a few stones stir, and the board answers once. */
    start: calm(() => {
      synth.strike(520, 430, 0.12, 0.05, { type: "triangle", side: -0.3 }, 0.3); synth.rush(0.16, [700, 1500, 600], 0.035, 1.2, { side: -0.3 }, 0.2);
      for (const at of [0.22, 0.29, 0.335, 0.43]) clink(at, 0.045 + Math.random() * 0.03, -0.25);
      play(contact("b", "wood", 0), 0.16, { delay: 0.62, rate: 0.8, far: 0.4 }); bowl(392, 1.4, 0.05, { delay: 0.8 });
    }),
    /** It is the player's turn: a fingertip on wood. */
    turn: calm(() => { play(contact("w", "wood", 2), 0.13, { rate: 1.5, far: 0.14 }); play(contact("w", "wood", 4), 0.1, { rate: 1.9, delay: 0.085, far: 0.14 }); }),
    /** One of the last seconds. The very last ones are a little firmer. */
    tick: calm((left: number) => { play(contact("b", "stone", left % VARIANTS), 0.07 + (left <= 2 ? 0.035 : 0), { rate: left % 2 ? 0.92 : 0.8, far: 0.06 }); play(contact("b", "wood", left % VARIANTS), 0.1, { rate: 1.7 }); }),
    refused: calm(() => { play(contact("b", "wood", 1), 0.2, { rate: 0.72 }); play(contact("b", "wood", 3), 0.15, { rate: 0.64, delay: 0.075 }); }),
    /** Air that runs backwards, and a stone that is picked up. */
    lift: calm(({ side }: Spot, delay: number) => { synth.rush(0.2, [380, 900, 2100], 0.095, 0.9, { delay, side: side * 0.5 }); play(contact("w", "stone", Math.floor(Math.random() * VARIANTS)), 0.13, { delay: delay + 0.12, side: side * 0.5, rate: 1.2, far: 0.1 }); }),
    /** Quiet wood: an answer that changes nothing. */
    settle: calm(() => { play(contact("b", "wood", 4), 0.12, { rate: 0.95, far: 0.1 }); }),
    /** Stones are swept together and go back into their bowls. */
    collect: calm((count: number) => {
      synth.rush(0.5, [500, 1700, 800], 0.05, 0.7, {}, 0.1);
      const n = Math.min(14, 3 + Math.round(count / 6));
      for (let i = 0; i < n; i++) clink(0.06 + 0.5 * (i + Math.random() * 0.7) / n, 0.035 + Math.random() * 0.04, (Math.random() - 0.5) * 0.7, 1);
      play(contact("b", "wood", 0), 0.15, { delay: 0.6, rate: 0.85, far: 0.2 });
    }),
    /**
     * Five in a row. `wakes` says when each stone answers and where it lies. Black sounds deep and firm, White clear and light.
     * `lost` is heard by the one who did not win.
     */
    win: calm((code: "b" | "w", last: Spot, land: number, wakes: { at: number; side: number }[], times: { gather: number; link: number; flash: number }, lost: boolean) => {
      const dark = code === "b", much = lost ? 0.6 : 1, scale = dark ? [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3] : [293.7, 329.6, 392, 440, 493.9, 587.3, 659.3, 784, 880];
      stone(code, last, { delay: land, strength: 1.45 });
      synth.strike(92, 46, 0.5, 0.34 * much, { delay: land }, 0.3);
      synth.strike(66, 44, 0.42, 0.3 * much, { delay: times.gather + 0.06 });
      const shift = lost ? 0.5 : 1;
      wakes.forEach(({ at, side }, k) => {
        bowl(scale[Math.min(k, scale.length - 1)] * shift * 2, 0.9, 0.085 * much, { delay: at, side: side * 0.6 });
        play(contact(code, "stone", k % VARIANTS), 0.07 * much, { delay: at, side: side * 0.6, rate: 1.1, far: 0.2 });
      });
      const from = wakes.reduce((least, { side }) => Math.min(least, side), 1), to = wakes.reduce((most, { side }) => Math.max(most, side), -1);
      for (const [part, side] of [[0, from], [0.5, (from + to) / 2], [1, to]]) synth.rush(0.26, [500, 1500 + 900 * part, 2600], 0.05 * much, 1.3, { delay: times.link + part * 0.16, side: side * 0.6 }, 0.3);
      const chord = lost ? [98, 146.8, 196] : dark ? [130.8, 196, 261.6, 392, 523.3] : [196, 293.7, 392, 587.3, 784];
      chord.forEach((hz, k) => bowl(hz, 2.6, (0.2 - k * 0.022) * much, { delay: times.flash + k * 0.012, side: (k % 2 ? 1 : -1) * 0.12 * k }));
      if (!lost) { synth.strike(74, 55, 0.7, 0.34, { delay: times.flash }, 0.4); synth.rush(0.9, [900, 4200, 1800], 0.032, 0.6, { delay: times.flash + 0.03 }, 0.6); }
      else play(contact("b", "wood", 2), 0.24, { delay: times.flash, rate: 0.62, far: 0.4 });
    }),
    draw: calm(() => { bowl(196, 2, 0.1); bowl(293.7, 2, 0.08, { delay: 0.3 }); synth.rush(1, [300, 700, 300], 0.03, 0.8, {}, 0.3); }),
    /** A small cloth flag that is unfolded, and wood. */
    resign: calm(() => { synth.rush(0.2, [400, 1300, 500], 0.1, 0.6); synth.rush(0.14, [600, 1700, 700], 0.07, 0.7, { delay: 0.17 }); play(contact("b", "wood", 3), 0.24, { delay: 0.34, rate: 0.74, far: 0.3 }); }),
    timeout: calm(() => { play(contact("b", "wood", 5), 0.26, { rate: 0.7, far: 0.3 }); bowl(174.6, 1.5, 0.11, { delay: 0.05 }); }),
    /** What only practice shows: three, four and a row that was stopped. */
    tactic: calm((kind: "three" | "four" | "block") => {
      if (kind === "block") { synth.rush(0.12, [2600, 1200, 500], 0.07, 1.2); [0, 0.05, 0.11].forEach(at => clink(0.03 + at, 0.05, 0, 1.5)); return; }
      for (const [k, hz] of (kind === "three" ? [392, 494] : [196, 294, 392]).entries()) bowl(hz, 1, 0.07, { delay: k * 0.05 });
      if (kind === "four") synth.strike(82, 62, 0.45, 0.22);
    }),
    dispose() { kept.clear(); synth.dispose(); },
  };
}
export type GomokuSound = ReturnType<typeof createGomokuSound>;
