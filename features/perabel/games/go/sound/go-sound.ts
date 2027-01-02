import { createAmbience, type Ambience } from "@/features/perabel/games/go/sound/go-ambience";
import { boardSamples, bowlSamples, clinkSamples, knockSamples, placedSamples, shuffled, STRING_HZ, stringSamples, VARIANTS, ZONES, type Code, type Spot, type Zone } from "@/features/perabel/games/go/sound/go-stone";
import { countTiming, takeTiming, tierOf, type Tier } from "@/features/perabel/games/go/go-timing";
import { createSynth } from "@/features/perabel/shared/effects/synth";

/** In decibels beside a stone that is put down. */
const db = (value: number) => 10 ** (value / 20);
export const mix = { stone: 0, take: -5, button: -10, pass: -6, dead: -9, count: -10, clock: -6, result: -3, refuse: -11, undo: -9 } as const;
/** A placed stone in the match, before the volume of the player. */
const PLACED = 1.05;
/** So many sounds may be heard at once. Before one more begins, the least important of the oldest ones goes. */
export const VOICES = 22;
const KNOCKS = 5, CLINKS = 8, BOWLS = 6;
/** How many stones of a capture are heard, and how loud all of them are together. */
const takes: Record<Tier, { heard: number; loud: number; pour: number }> = {
  one: { heard: 1, loud: -5, pour: 0 }, few: { heard: 3, loud: -3.5, pour: 1 }, some: { heard: 5, loud: -2, pour: 2 }, many: { heard: 7, loud: -0.5, pour: 3 }, great: { heard: 9, loud: 1, pour: 4 },
};
type More = { delay?: number; side?: number; rate?: number; far?: number; /** What matters more stays when there are too many. */ rank?: number };
export type GoResult = "win" | "loss" | "watch" | "draw" | "resign" | "timeout";

/** Every sound of Go is made on this device. Nothing is heard before the player has touched the page or while it is hidden. */
export function createGoSound() {
  const synth = createSynth(), kept = new Map<string, AudioBuffer>();
  const deal = { clink: shuffled(CLINKS), bowl: shuffled(BOWLS), knock: shuffled(KNOCKS) }, stones = new Map<string, () => number>();
  let voices: { until: number; rank: number; stop: () => void }[] = [], level = 1, air: Ambience | null = null, wanted = "off";
  const silent = () => synth.now === null || !level || document.hidden;

  function sample(key: string, make: (rate: number) => Float32Array<ArrayBuffer>) {
    let found = kept.get(key);
    if (!found) { const made = make(synth.rate), buffer = synth.keep(made, made, synth.rate); if (!buffer) return null; kept.set(key, found = buffer); }
    return found;
  }
  const placed = (code: Code, zone: Zone, n: number) => sample(`${code} ${zone} ${n}`, (rate) => placedSamples(rate, code, zone, n));
  const clink = (n: number) => sample(`clink ${n}`, (rate) => clinkSamples(rate, n)), bowl = (n: number) => sample(`bowl ${n}`, (rate) => bowlSamples(rate, n));
  const knock = (n: number) => sample(`knock ${n}`, (rate) => knockSamples(rate, n)), board = () => sample("board", boardSamples), string = () => sample("string", stringSamples);

  /** Plays one sound and returns how to call it off. */
  function voice(buffer: AudioBuffer | null, strength: number, { rank = 0, delay = 0, rate = 1, ...more }: More = {}) {
    const now = synth.now;
    if (!buffer || now === null) return () => {};
    voices = voices.filter(({ until }) => until > now);
    if (voices.length >= VOICES) {
      const least = voices.reduce((a, b) => (b.rank < a.rank ? b : a));
      // What is there already matters more.
      if (least.rank > rank) return () => {};
      least.stop();
      voices.splice(voices.indexOf(least), 1);
    }
    const stop = synth.show(buffer, strength, { delay, rate, ...more }), own = { until: now + delay + buffer.duration / rate, rank, stop };
    voices.push(own);
    return () => { if (voices.includes(own)) { voices.splice(voices.indexOf(own), 1); stop(); } };
  }
  const tap = (pitch: number, loud: number, more: More = {}) => voice(knock(deal.knock()), db(loud), { rate: pitch * (0.985 + Math.random() * 0.03), ...more });
  const pluck = (hz: number, loud: number, more: More = {}) => voice(string(), db(loud), { rate: hz / STRING_HZ, far: 0.1, rank: 3, ...more });
  /** Several sounds that belong together. The answer calls off those that have not been heard yet. */
  const all = (stops: (() => void)[]) => () => { for (const stop of stops) stop(); };
  const calm = <Given extends unknown[]>(run: (...given: Given) => (() => void)[]) => (...given: Given) => silent() ? () => {} : all(run(...given));

  const sound = {
    unlock() {
      synth.unlock();
      if (!kept.size && synth.now !== null) {
        // The stones come first, and everything is made while nothing else happens. What is played before its turn is made at once.
        const left = [
          ...ZONES.flatMap((zone) => (["b", "w"] as const).flatMap((code) => Array.from({ length: VARIANTS }, (_, n) => () => placed(code, zone, n)))),
          ...Array.from({ length: CLINKS }, (_, n) => () => clink(n)), ...Array.from({ length: BOWLS }, (_, n) => () => bowl(n)), ...Array.from({ length: KNOCKS }, (_, n) => () => knock(n)), board, string,
        ];
        const next = () => { const make = left.shift(); if (!make || synth.now === null) return; make(); setTimeout(next, 12); };
        next();
      }
      sound.ambience(wanted);
    },
    loud(next: number) { level = next; synth.loud(next); },
    /** A stone is put down. It is dry and close, a little to its side, and never twice the same. */
    stone: calm((code: Code, { side, zone }: Spot, { delay = 0, strength = 1 }: { delay?: number; strength?: number } = {}) => {
      const key = `${code} ${zone}`, pick = stones.get(key) ?? shuffled(VARIANTS);
      stones.set(key, pick);
      // At most 1.5% of pitch and 0.7 dB of loudness, over what sets the variants apart.
      return [voice(placed(code, zone, pick()), PLACED * strength * db((Math.random() * 2 - 1) * 0.7), { delay, side: side * 0.14, rate: 0.985 + Math.random() * 0.03, rank: 9 })];
    }),
    /** Stones that are taken: they are picked up one after the other and fall into the lid. `length` is how long the whole group takes. */
    take: calm((count: number, { side }: Spot, after: number, length: number) => {
      const { heard, loud, pour } = takes[tierOf(count)], n = Math.min(count, heard), each = loud - 10 * Math.log10(n), spread = Math.max(0, length - takeTiming.one) / 1000, stops: (() => void)[] = [];
      for (let k = 0; k < n; k++) {
        const at = after / 1000 + (n > 1 ? k / (n - 1) * spread : 0) + (k ? Math.random() * 0.012 : 0);
        // A dry tick as the stone leaves the wood
        stops.push(voice(clink(deal.clink()), db(each - 5), { delay: at, side: side * 0.12, rate: 0.9 + Math.random() * 0.12, rank: 4 }));
        stops.push(voice(bowl(deal.bowl()), db(each), { delay: at + takeTiming.lift / 1000 + 0.03, side: side * 0.06, rate: 0.95 + Math.random() * 0.1, far: n > 6 ? 0.07 : 0.03, rank: 5 }));
      }
      // More stones than can be told apart roll over each other in the bowl.
      for (let k = 0; k < pour; k++) stops.push(voice(bowl(deal.bowl()), db(loud - 8 - k), { delay: (after + length) / 1000 - 0.06 + k * 0.034, rate: 0.84 + Math.random() * 0.1, far: 0.08, rank: 2 }));
      if (count >= 20) stops.push(voice(board(), db(loud - 9), { delay: (after + length) / 1000 - 0.02, far: 0.1, rank: 3 }));
      return stops;
    }),
    /** Stones go back to the bowl after a move has been taken back. */
    undo: calm((count: number, { side }: Spot) => Array.from({ length: Math.min(count, 3) }, (_, k) => voice(clink(deal.clink()), db(mix.undo), { delay: k * 0.07, side: side * 0.1, rate: 0.86 }))),
    /** The rule of ko: a short soft answer of the wood. */
    refuse: calm(() => [tap(0.74, mix.refuse)]),
    /** A small piece of wood is laid down beside the board. */
    pass: calm((side: number) => [tap(0.9, mix.pass, { side: side * 0.1, rank: 6 }), tap(0.72, mix.pass - 7, { delay: 0.075, side: side * 0.1 })]),
    /** Both have passed: the same wood twice, lower, and the board answers. */
    close: calm(() => [tap(0.9, mix.pass - 1, { rank: 6 }), tap(0.68, mix.pass, { delay: 0.15, rank: 6 }), voice(board(), db(-9), { delay: 0.16, far: 0.14, rank: 5 })]),
    dead: calm((on: boolean) => [tap(on ? 0.92 : 1.26, mix.dead, { rank: 5 })]),
    /** Something was pressed or agreed to. */
    press: calm(() => [tap(1.42, mix.button)]),
    /** The seconds that are left: one soft sign at ten, then small wood, of which the last three are a little firmer. */
    clock: calm((left: number, own: boolean) => {
      const loud = own ? mix.clock : mix.clock - 10;
      if (left > 5) return own ? [tap(0.8, loud - 3, { rank: 6 })] : [];
      return left > 3 ? [tap(1.12, loud - 1, { rank: 6 })] : [tap(0.96, loud, { rank: 6 }), voice(clink(deal.clink()), db(loud - 9), { rate: 0.8, rank: 6 })];
    }),
    /** Dead stones are swept up. */
    clear: calm((count: number) => Array.from({ length: Math.min(6, Math.ceil(count / 2)) }, (_, k) => voice(bowl(deal.bowl()), db(mix.count + 1 - k * 0.5), { delay: 0.12 + k * 0.045, rate: 0.92 + Math.random() * 0.12, rank: 4 }))),
    /** Land is laid in groups, not point by point. */
    land: calm((regions: number, points: number) => {
      const n = points ? Math.min(14, Math.max(3, Math.round(points / 9) + regions)) : 0;
      return Array.from({ length: n }, (_, k) => tap(1.18 + 0.1 * Math.sin(k * 1.7), mix.count - (k % 2) * 2, { delay: k / n * (countTiming.land - 90) / 1000 + Math.random() * 0.01, side: Math.sin(k * 2.4) * 0.1, rank: 3 }));
    }),
    /** Stones and komi are added. */
    add: calm(() => [tap(1.05, mix.count + 1, { rank: 5 }), tap(1.05, mix.count, { delay: 0.3, rank: 5 })]),
    /** How the match ended, told quietly. Half a point gets one small bright answer more. */
    result: calm((kind: GoResult, half = false) => {
      const strong = mix.result, stops = [tap(kind === "resign" || kind === "timeout" ? 0.66 : 0.78, strong - 2, { rank: 8 }), voice(board(), db(strong - 3), { delay: 0.01, far: 0.16, rank: 8 })];
      if (kind === "win" || kind === "watch") {
        const much = kind === "win" ? 0 : -3;
        // A rising fourth and a fifth over it, left to fade
        stops.push(pluck(146.8, strong - 5 + much, { delay: 0.16, side: -0.08 }), pluck(220, strong - 6 + much, { delay: 0.42, side: 0.06 }), pluck(293.7, strong - 7 + much, { delay: 0.68 }));
      } else if (kind === "loss") stops.push(pluck(110, strong - 11, { delay: 0.3 }));
      else if (kind === "draw") stops.push(pluck(146.8, strong - 8, { delay: 0.2, side: -0.1 }), pluck(220, strong - 8, { delay: 0.2, side: 0.1 }));
      else if (kind === "timeout") stops.push(tap(0.6, strong - 7, { delay: 0.13, rank: 8 }));
      if (half && kind !== "loss") stops.push(pluck(587.3, strong - 13, { delay: 0.98, side: 0.1, far: 0.2 }));
      return stops;
    }),
    /** The air of a place, far below everything else. "off" is silence. */
    ambience(name: string) {
      wanted = name;
      if (name === "off" && !air) return;
      const way = synth.beneath();
      if (!way) return;
      air ??= createAmbience(way.audio, way.to);
      air.play(document.hidden ? "off" : name);
    },
    /** The page was hidden or is seen again. */
    rest() { if (air) air.play(document.hidden ? "off" : wanted); },
    /** Nothing that was planned is heard any more. */
    hush() { for (const { stop } of voices) stop(); voices = []; },
    get voices() { const now = synth.now; return now === null ? 0 : voices.filter(({ until }) => until > now).length; },
    dispose() { voices = []; kept.clear(); air?.dispose(); air = null; synth.dispose(); },
  };
  return sound;
}
export type GoSound = ReturnType<typeof createGoSound>;
