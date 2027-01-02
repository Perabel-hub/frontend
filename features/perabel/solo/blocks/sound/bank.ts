import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Heard } from "@/features/perabel/solo/blocks/arcade/heard";
import { heard } from "@/features/perabel/solo/blocks/sound/far";
import { places } from "@/features/perabel/solo/blocks/sound/places";
import { recipeOf, type Recipe, type Show } from "@/features/perabel/solo/blocks/sound/recipes";
import { createTape } from "@/features/perabel/solo/blocks/sound/tape";
import { KEYS, noteOf, touches, touchOf, type Touch } from "@/features/perabel/solo/blocks/sound/touch";

/** Everything a place can let be heard: blocks under the hand, notes, rows that go, its air, and what happens in it */
export type Sound = Touch | Show | `note${number}` | "air" | `far${number}` | Heard;
/** Of what is heard often there are more kinds, so that no two in a row are alike. */
const kinds: Partial<Record<Sound, number>> = { move: 8, turn: 6, counter: 6, flip: 4, hold: 5, land: 6, near: 5, mid: 5, far: 5, deny: 4, row1: 4, row2: 4, row3: 4, four: 2, far0: 3, far1: 2, far2: 2 };
/** Nothing here is higher than these can carry, and every sample less is made and kept for nothing. */
const RATE = 32000, FAR = 24000;
const all: readonly Sound[] = [...touches, ...KEYS.map((_, i) => `note${i}` as const), "row1", "row2", "row3", "air", "far0", "far1", "far2", "four", "perfect", "over"];

/** Dice that always fall the same way for the same number, so that a sound can be made again */
export function dice(seed: number) { let at = seed >>> 0; return () => { at = at + 0x6d2b79f5 >>> 0; let n = Math.imul(at ^ at >>> 15, at | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; }
function find(theme: Theme, sound: Sound): Recipe | null {
  if (sound in heard) return heard[sound as Heard];
  if ((touches as readonly string[]).includes(sound)) return touchOf(theme, sound as Touch);
  if (sound.startsWith("note")) return noteOf(theme, Number(sound.slice(4)));
  if (sound === "air") { const { bed } = places[theme]; return { ...bed, peak: bed.loud }; }
  if (/^far\d/.test(sound)) { const one = places[theme].happens[Number(sound.slice(3))]; return one ? { ...one, peak: one.loud } : null; }
  return recipeOf(theme, sound as Show);
}
export function tapeOf(theme: Theme, sound: Sound, kind: number, rate = sound === "air" || sound.startsWith("far") && sound !== "far" || sound in heard ? FAR : RATE) {
  const recipe = find(theme, sound);
  if (!recipe) return null;
  const random = dice([...`${theme} ${sound} ${kind}`].reduce((sum, letter) => Math.imul(sum, 31) + letter.charCodeAt(0) | 0, 7)), span = (from: number, to: number) => from + (to - from) * random();
  const tape = createTape(recipe.long, rate, random);
  recipe.play(tape, { random, span, few: (from, to) => from + (to - from) * random() ** 1.8, side: () => random() * 2 - 1 });
  return tape.finish(recipe.peak, { ...recipe, round: sound === "air" ? 1 : sound === "slide" ? .2 : 0 });
}

/** Keeps the sounds of one place. They are made one after another while nothing else is going on, and at once if one is asked for before. */
export function createBank(buffer: (left: Float32Array<ArrayBuffer>, right: Float32Array<ArrayBuffer>, rate: number) => AudioBuffer | null) {
  let place: Theme | null = null, timer: ReturnType<typeof setTimeout> | undefined;
  const made = new Map<string, AudioBuffer>(), last = new Map<Sound, number>();
  function make(theme: Theme, sound: Sound, kind: number) {
    const key = `${sound} ${kind}`, before = made.get(key);
    if (before) return before;
    const tape = tapeOf(theme, sound, kind), done = tape && buffer(tape.left, tape.right, tape.rate);
    if (done) made.set(key, done);
    return done;
  }
  function stop() { clearTimeout(timer); timer = undefined; }
  return {
    /** Gets ready for a place, and forgets the one before. */
    enter(theme: Theme) {
      if (place === theme) return;
      stop(); made.clear(); last.clear(); place = theme;
      const list = all.flatMap(sound => Array.from({ length: kinds[sound] ?? 1 }, (_, kind) => [sound, kind] as const)).filter(([sound]) => find(theme, sound));
      // Small ones are made many at a time, a great one alone.
      const next = () => { const end = performance.now() + 5; do { const one = list.shift(); if (!one || place !== theme) return; make(theme, ...one); } while (performance.now() < end); timer = setTimeout(next, 70); };
      timer = setTimeout(next, 120);
    },
    take(theme: Theme, sound: Sound) {
      if (place !== theme) this.enter(theme);
      const many = kinds[sound] ?? 1, before = last.get(sound) ?? -1, kind = many < 2 ? 0 : before < 0 ? Math.floor(Math.random() * many) : (before + 1 + Math.floor(Math.random() * (many - 1))) % many;
      last.set(sound, kind);
      return make(theme, sound, kind);
    },
    clear() { stop(); made.clear(); last.clear(); place = null; },
  };
}
