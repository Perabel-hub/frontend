import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import { recipeOf, type Show } from "@/features/perabel/solo/blocks/sound/recipes";
import { createTape } from "@/features/perabel/solo/blocks/sound/tape";

const shows: readonly Show[] = ["row1", "row2", "row3", "four", "perfect", "over"];
/** Of what is heard often there are more kinds, so that no two clears in a row are alike. */
const kinds: Record<Show, number> = { row1: 4, row2: 3, row3: 2, four: 2, perfect: 1, over: 1 };

/** Dice that always fall the same way for the same number, so that a sound can be made again */
export function dice(seed: number) { let at = seed >>> 0; return () => { at = at + 0x6d2b79f5 >>> 0; let n = Math.imul(at ^ at >>> 15, at | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; }
export function tapeOf(theme: Theme, show: Show, kind: number, rate: number) {
  const recipe = recipeOf(theme, show);
  if (!recipe) return null;
  const random = dice([...`${theme} ${show} ${kind}`].reduce((sum, letter) => Math.imul(sum, 31) + letter.charCodeAt(0) | 0, 7)), span = (from: number, to: number) => from + (to - from) * random();
  const tape = createTape(recipe.long, rate, random);
  recipe.play(tape, { random, span, few: (from, to) => from + (to - from) * random() ** 1.8, side: () => random() * 2 - 1 });
  return tape.finish(recipe.peak);
}

/** Keeps the sounds of one place. They are made one after another while nothing else is going on, and at once if one is asked for before. */
export function createBank(buffer: (left: Float32Array<ArrayBuffer>, right: Float32Array<ArrayBuffer>, rate: number) => AudioBuffer | null, rate: () => number) {
  let place: Theme | null = null, timer: ReturnType<typeof setTimeout> | undefined;
  const made = new Map<string, AudioBuffer>(), last = new Map<Show, number>();
  function make(theme: Theme, show: Show, kind: number) {
    const key = `${show} ${kind}`, before = made.get(key);
    if (before) return before;
    const tape = tapeOf(theme, show, kind, rate()), done = tape && buffer(tape.left, tape.right, tape.rate);
    if (done) made.set(key, done);
    return done;
  }
  function stop() { clearTimeout(timer); timer = undefined; }
  return {
    /** Gets ready for a place, and forgets the one before. */
    enter(theme: Theme) {
      if (place === theme) return;
      stop(); made.clear(); last.clear(); place = theme;
      const list = shows.flatMap(show => Array.from({ length: kinds[show] }, (_, kind) => [show, kind] as const)).filter(([show]) => recipeOf(theme, show));
      const next = () => { const one = list.shift(); if (!one || place !== theme) return; make(theme, ...one); timer = setTimeout(next, 90); };
      timer = setTimeout(next, 250);
    },
    take(theme: Theme, show: Show) {
      if (place !== theme) this.enter(theme);
      const many = kinds[show], before = last.get(show) ?? -1, kind = many < 2 ? 0 : before < 0 ? Math.floor(Math.random() * many) : (before + 1 + Math.floor(Math.random() * (many - 1))) % many;
      last.set(show, kind);
      return make(theme, show, kind);
    },
    clear() { stop(); made.clear(); last.clear(); place = null; },
  };
}
