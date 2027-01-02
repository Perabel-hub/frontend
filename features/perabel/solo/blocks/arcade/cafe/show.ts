import type * as THREE from "three";
import type { Brew } from "@/features/perabel/solo/blocks/arcade/cafe/brew";
import { ARTS } from "@/features/perabel/solo/blocks/arcade/cafe/latte";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import type { Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import type { Fountains } from "@/features/perabel/solo/blocks/arcade/street/fountain";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** The evening at the windows: how long it takes to come, when it goes, and how long it takes to go, in seconds */
export const EVENING = { comes: 1.5, until: 7.4, goes: 2.2 } as const;
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** What the cup shows: a figure of foam, how far it is poured, and a ring that runs over it. */
export type Cup = { pour: { value: THREE.Vector2 }; ring: { value: number }; strong: { value: number } };
type Parts = {
  life: Life; cup: Cup; steam: { stir: { value: number }; lean: { value: number } }; puff(much: number): void; slosh: Swings; clatter: Swings; lamps: { push(rows: number): void }; brew: Brew; grind: { value: number };
  /** How warmly the lamps of the room burn, and how late it is, from 0 to 1. */ warm: { value: number }; late(night: number): void;
  /** A ring of light that runs from lamp to lamp down the street: how far it is, and how strong */ run: { value: THREE.Vector2 };
  bulbs: { burn(share: number, much: number): void }; fountains: Fountains; cat: { call(): void; step(seconds: number): boolean }; gold(): void; wind: { blow(rows: number, much?: number): void };
};

/** The café answers quietly: rings in the coffee, steam that bends, the machine at work. Only for a cleared board evening falls for some seconds, and the fountains dance; seldom dusk comes without them, for the lamps of the street. */
export function createCafeShow({ life, cup, steam, puff, slosh, clatter, lamps, brew, grind, warm, late, run, bulbs, fountains, cat, gold, wind }: Parts) {
  const rares = createRares([{ name: "cat", level: 2, heat: .15, chance: .35, rest: 110 }, { name: "latte", level: 2, heat: .3, chance: .35, rest: 130 }, { name: "lamps", level: 3, heat: .3, chance: .4, rest: 150 }] as const);
  let evening = Infinity, deep = 1, glow = 0, chase = Infinity, chased = 1, goal = 1, next: number | null = null, pace = .7, combo = 0;
  const ring = (strong: number) => { if (strong < cup.strong.value * Math.exp(-cup.ring.value * 1.6)) return; cup.ring.value = 0; cup.strong.value = strong; };
  /** The cup is changed for one with another figure, which is poured up to a share. */
  const pour = (art: number, share: number, fast: number) => { if (cup.pour.value.x !== art) next = art; goal = share; pace = fast; }, chaseLamps = (much: number) => { chase = 0; chased = much; };
  return {
    feel({ kind, side, force, rows, level, combo: now }: Moment) {
      const { much, still } = life;
      if (kind === "move") { ring(.22 * much); if (!still) slosh.hit(.25 * much, side); }
      if (kind === "turn" && !still) steam.lean.value = Math.max(-1.3, Math.min(1.3, steam.lean.value + (side || 1) * .8 * much));
      if (kind === "drop") { ring((.4 + .6 * force) * much); if (!still) { slosh.hit(force * much, side || 1); clatter.hit(force * much); } }
      if (kind === "start") { combo = 0; if (evening < EVENING.until) evening = EVENING.until; pour(ARTS.fern, 1, .6); }
      if (level < 2 || kind === "safe") return;
      steam.stir.value = Math.min(1.4, steam.stir.value + .5 + rows * .2);
      if (level === 5) {
        if (evening > EVENING.until) evening = 0; else evening = Math.min(evening, EVENING.comes); deep = 1; glow = 1; pour(ARTS.flower, 1, .42); chaseLamps(1.4); brew.press(.6); gold(); puff(.45);
        life.later(1.2, () => brew.brew()); life.later(3, () => { puff(.6); gold(); }); life.later(5.2, () => { puff(.5); gold(); });
        return;
      }
      // Every clear in a row pours the next leaf; the figure is whole with the fifth.
      if (now > 1) { if (combo < 2) { pour(ARTS.tulip, .3, .9); } else goal = Math.min(1, .12 + now * .18); }
      combo = now;
      if (rows > 1) { ring(.8 * much); brew.press((rows > 3 ? 1.2 : rows * .3) * much); wind.blow(rows > 3 ? 2 : 1, much); }
      if (rows > 2) { brew.brew(); glow = Math.max(glow, .8); puff(rows > 3 ? 1 : .35); if (!still) lamps.push(rows); }
      if (rows > 3) { glow = 1; gold(); grind.value = 1; if (now < 2) pour(cup.pour.value.x === ARTS.fern ? ARTS.tulip : ARTS.fern, 1, .62); life.later(.35, () => chaseLamps(1)); }
      const seldom = rares.pick(level, life.heat);
      if (seldom) life.later(.9, () => { if (seldom === "cat") cat.call(); if (seldom === "latte") pour(ARTS.cat, 1, .5); if (seldom === "lamps") { chaseLamps(2.4); if (evening > EVENING.until) { evening = 0; deep = .66; } } });
    },
    step(seconds: number) {
      rares.step(seconds);
      const before = cup.pour.value.y; let any = false;
      // An old figure sinks into the coffee before the next one is poured.
      if (next !== null) { cup.pour.value.y = Math.max(0, before - seconds * 3.2); if (!cup.pour.value.y) { cup.pour.value.x = next; next = null; } any = true; } else if (Math.abs(goal - before) > .001) { cup.pour.value.y = before < goal ? Math.min(goal, before + seconds * pace) : Math.max(goal, before - seconds * 3.2); any = true; }
      if (cup.ring.value < 4) { cup.ring.value += seconds; any = true; }
      steam.lean.value *= Math.exp(-seconds * 1.9); glow *= Math.exp(-seconds * .75); if (glow < .004) glow = 0; grind.value = Math.max(0, grind.value - seconds * .5);
      if (chase < 5) { chase += seconds; any = true; } run.value.set(60 + chase * 210, chase < 5 ? chased * Math.min(1, (5 - chase) * .8) : 0);
      const whole = EVENING.until + EVENING.goes;
      if (evening < whole) {
        evening = Math.min(whole, evening + seconds); any = true;
        const night = deep * smooth(evening / EVENING.comes) * (1 - smooth((evening - EVENING.until) / EVENING.goes)); late(night); bulbs.burn(smooth((evening - .7) / 2.3), night); fountains.dance(life.still || deep < 1 ? 0 : smooth((evening - 1.1) / 1.1) * (1 - smooth((evening - EVENING.until + .9) / 1.4)), Math.max(0, evening - 1.1));
      }
      warm.value = glow;
      return [slosh.step(seconds), clatter.step(seconds), brew.step(seconds), cat.step(seconds), any, glow > 0, grind.value > 0, Math.abs(steam.lean.value) > .01].some(Boolean);
    },
  };
}
