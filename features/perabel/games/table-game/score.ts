import type { TableSound } from "@/features/perabel/games/table-game/table-sound";
import { clock, luck } from "@/features/perabel/shared/effects/clock";

export type Studio = ReturnType<typeof instruments>;
/** Something to play, and so many milliseconds after its show has begun. */
export type Note<S = Studio> = [at: number, play: (studio: S) => void];
/** No more shows than this are heard at once, and each further one is a little softer. */
const MOST = 5;

/**
 * What the sounds of the shows are built from. Every blow is made of layers: a short crack, the body of whatever was hit, the deep air below it,
 * the material itself, what breaks off, and a tail. Each time all of it is a little higher or lower and louder or softer.
 */
export function instruments({ synth: { strike, rush } }: TableSound, side: number, much: number) {
  const high = luck.between(0.955, 1.05), some = luck.between;
  /** A tone from one pitch to another, `at` milliseconds later. */
  const tone = (hz: number, end: number, ms: number, loud: number, { at = 0, type = "sine" as OscillatorType, far = 0.25, pan = 0 } = {}) => strike(hz * high, end * high, ms / 1000, loud * much * some(0.9, 1.1), { type, delay: at / 1000, side: side + pan }, far);
  const air = (ms: number, [a, b, c]: readonly [number, number, number], loud: number, narrow = 0.7, { at = 0, far = 0.2, pan = 0 } = {}) => rush(ms / 1000, [a * high, b * high, c * high], loud * much * some(0.9, 1.1), narrow, { delay: at / 1000, side: side + pan }, far);
  const many = (count: number, ms: number, run: (at: number, i: number) => void, at = 0) => { for (let i = 0; i < count; i++) run(at + ms * ((i + some(0, 0.8)) / count), i); };
  const made = {
    tone, air, many, some,
    /** The first hundredths of a second, which also a small speaker can show. */
    crack: (loud = 0.5, bright = 1, at = 0) => { air(28, [5200 * bright, 3400 * bright, 900], loud, 0.6, { at, far: 0.1 }); tone(1700 * bright, 320, 34, loud * 0.34, { at, type: "triangle", far: 0.05 }); },
    /** Deep air. The second tone lies high enough to be heard without a large speaker. */
    boom: (loud = 0.6, deep = 1, at = 0) => { tone(128 * deep, 36 * deep, 170, loud, { at, far: 0.35 }); tone(215 * deep, 82 * deep, 130, loud * 0.5, { at, type: "triangle", far: 0.2 }); air(300, [420 * deep, 240 * deep, 90], loud * 0.45, 0.6, { at, far: 0.5 }); },
    /** A thick board that is hit, or gives way. */
    wood: (loud = 0.4, at = 0) => { for (const [hz, part] of [[185, 1], [312, 0.6], [498, 0.35], [731, 0.2]]) tone(hz, hz * 0.86, 150 * part + 50, loud * part * 0.6, { at, type: "triangle", far: 0.2 }); air(70, [1500, 900, 400], loud * 0.5, 1.2, { at }); },
    splinters: (count = 7, loud = 0.15, at = 0) => many(count, 420, (t, i) => { air(some(14, 34), [some(1900, 3600), 1700, 800], loud * (1 - i / count * 0.6), 2, { at: t, pan: some(-0.3, 0.3) }); tone(some(500, 1100), 380, 26, loud * 0.35, { at: t, type: "triangle", pan: some(-0.3, 0.3) }); }, at),
    /** Timber that bends under a load. */
    creak: (ms: number, loud = 0.08, at = 0) => many(Math.round(ms / 26), ms, (t, i) => tone(150 + 60 * Math.sin(i * 0.5), 120, 24, loud * (0.5 + 0.5 * Math.sin(i * 0.9) ** 2), { at: t, type: "sawtooth", far: 0.35 }), at),
    /** A blade: partials that do not belong to one scale. */
    steel: (loud = 0.14, ms = 620, at = 0, pitch = 1) => { for (const [hz, part] of [[1187, 0.6], [1946, 1], [2877, 0.8], [4212, 0.55], [6130, 0.3]]) tone(hz * pitch, hz * pitch * 0.997, ms * (0.35 + 0.65 * part), loud * part, { at, far: 0.45 }); air(60, [7200, 5200, 3600], loud * 1.6, 1.4, { at }); },
    swish: (ms = 190, loud = 0.3, at = 0, pan = 0) => air(ms, [900, 5200, 1300], loud, 1.3, { at, pan }),
    links: (count: number, ms: number, loud = 0.09, at = 0) => many(count, ms, (t) => { const hz = some(1500, 2900); tone(hz, hz * 0.97, 60, loud, { at: t, pan: some(-0.2, 0.2) }); tone(hz * 1.51, hz * 1.49, 34, loud * 0.6, { at: t }); air(18, [4300, 3000, 1800], loud * 0.8, 1.5, { at: t }); }, at),
    flame: (ms: number, loud = 0.24, at = 0) => { air(ms, [260, 920, 210], loud, 0.5, { at, far: 0.3 }); many(Math.round(ms / 70), ms, (t) => air(12, [2600, 1900, 900], loud * some(0.3, 0.9), 1.6, { at: t, pan: some(-0.3, 0.3) }), at); },
    /** Something breaks through the surface. */
    splash: (loud = 0.42, low = 1, at = 0) => { air(480, [620 * low, 3100 * low, 820], loud, 0.5, { at, far: 0.4 }); air(260, [260 * low, 980 * low, 240], loud * 0.8, 0.7, { at, far: 0.3 }); tone(168 * low, 58, 190, loud * 0.6, { at }); },
    drops: (count: number, ms: number, loud = 0.07, at = 0) => many(count, ms, (t) => { const hz = some(640, 1500); tone(hz, hz * 1.75, 62, loud * some(0.5, 1), { at: t, far: 0.45, pan: some(-0.5, 0.5) }); }, at),
    bubbles: (count: number, ms: number, loud = 0.08, at = 0, low = 1) => many(count, ms, (t, i) => { const hz = (150 + i * 23 + some(0, 90)) * low; tone(hz, hz * 1.9, 85, loud, { at: t, far: 0.45, pan: some(-0.4, 0.4) }); }, at),
    /** A wave that rises, breaks and runs out. */
    surf: (ms: number, loud = 0.42, at = 0) => { air(ms, [300, 2300, 340], loud, 0.4, { at, far: 0.55, pan: -0.25 }); air(ms * 0.86, [180, 1100, 200], loud * 0.8, 0.5, { at: at + ms * 0.08, far: 0.5, pan: 0.25 }); },
    /** Voices without a body: breath through the shape of a mouth, a little apart on both sides. */
    souls: (ms: number, loud = 0.2, at = 0, pitch = 1) => { for (const [i, hz] of [392, 466, 623, 1180].entries()) { air(ms, [hz * pitch * 0.9, hz * pitch * 1.12, hz * pitch * 0.72], loud * (i > 2 ? 0.5 : 1), 15, { at: at + i * ms * 0.06, far: 0.9, pan: i % 2 ? 0.45 : -0.45 }); tone(hz * pitch * 0.5, hz * pitch * 0.46, ms, loud * 0.1, { at: at + i * 20, type: "triangle", far: 0.9, pan: i % 2 ? 0.3 : -0.3 }); } },
    growl: (ms: number, loud = 0.16, at = 0, pitch = 1) => { for (const hz of [43, 57.5, 71]) tone(hz * pitch, hz * pitch * 1.38, ms, loud, { at, type: "sawtooth", far: 0.45 }); air(ms, [150, 620, 130], loud * 2, 1, { at, far: 0.4 }); },
    /** A small bell of gold. */
    bell: (hz: number, loud = 0.12, ms = 620, at = 0) => { tone(hz, hz * 1.001, ms, loud, { at, far: 0.5 }); tone(hz * 2.76, hz * 2.75, ms * 0.42, loud * 0.26, { at, far: 0.4 }); tone(hz * 5.4, hz * 5.38, ms * 0.16, loud * 0.12, { at }); },
    harp: (notes: number[], gap: number, loud = 0.07, at = 0) => notes.forEach((hz, i) => { tone(hz, hz * 1.002, 760, loud, { at: at + i * gap, type: "triangle", far: 0.7, pan: Math.sin(i * 2) * 0.35 }); tone(hz * 2, hz * 2, 380, loud * 0.35, { at: at + i * gap, far: 0.7 }); }),
    coins: (count: number, ms: number, loud = 1, at = 0) => many(count, ms, (t) => { const k = some(0.86, 1.16), pan = some(-0.5, 0.5); for (const [hz, part] of [[2480, 0.062], [3910, 0.045], [5720, 0.022]]) tone(hz * k, hz * k * 0.996, 200, part * loud, { at: t, far: 0.3, pan }); }, at),
    paper: (ms: number, loud = 0.16, at = 0) => many(Math.max(2, Math.round(ms / 45)), ms, (t) => air(some(28, 70), [some(2200, 4200), some(4200, 6800), 2300], loud * some(0.5, 1), 0.8, { at: t, far: 0.1 }), at),
    /** One card that lands on others. */
    card: (loud = 0.24, at = 0) => { air(38, [3600, 2100, 700], loud, 0.8, { at, far: 0.08 }); tone(240, 110, 60, loud * 0.9, { at, type: "triangle", far: 0.08 }); },
    brass: (notes: number[], ms: number, loud = 0.07, at = 0) => notes.forEach((hz, i) => { for (const part of [1, 2]) tone(hz * part, hz * part * 1.002, ms, loud / part, { at: at + i * 8, type: part === 1 ? "sawtooth" : "triangle", far: 0.5, pan: (i % 2 ? 1 : -1) * 0.25 }); }),
  };
  return made;
}

/** Plays scores in the time of the shows. Whatever has not been heard yet can be taken back. */
export function createScorePlayer<Name extends string, S>(sound: TableSound, scores: Record<Name, Note<S>[]>, make: (sound: TableSound, side: number, much: number) => S) {
  const running = new Set<() => void>();
  return {
    /** `x` is the place on the table from which it comes, and `wait` how much later it begins. */
    play(name: Name | Note<S>[], { x = 0, wait = 0, loud = 1 }: { x?: number; wait?: number; loud?: number } = {}) {
      if (running.size >= MOST) running.values().next().value?.();
      const much = loud / Math.sqrt(1 + running.size * 0.35), side = Math.max(-0.7, Math.min(0.7, x / 6));
      let studio: S | null = null;
      const notes = typeof name === "string" ? scores[name] : name;
      let left = notes.length;
      const stops = notes.map(([at, play]) => clock.after(wait + at, () => {
        // Nothing is made up for while nobody listens.
        if (sound.ready()) play(studio ??= make(sound, side, much));
        if (!--left) running.delete(stop);
      }));
      const stop = () => { for (const end of stops) end(); running.delete(stop); };
      running.add(stop);
      return stop;
    },
    stop() { for (const stop of [...running]) stop(); },
  };
}
