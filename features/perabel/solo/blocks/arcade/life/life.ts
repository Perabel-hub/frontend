import type * as THREE from "three";
import { createMotes, type Motes } from "@/features/perabel/solo/blocks/arcade/fx/motes";
import { createHeat } from "@/features/perabel/solo/blocks/arcade/life/heat";
import { createWaves, type Waves } from "@/features/perabel/solo/blocks/arcade/life/waves";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** What the player has chosen about the life of the place. */
export type Liveliness = {
  /** How strongly the place answers to the game, from 0 to 1. */
  reaction: number;
  /** How many small things may fly, from 0 to 1. */
  particles: number;
  /** Blows push the camera and the board a little. */
  shake: boolean;
  /** Only light answers, and what goes on by itself goes on slowly. */
  still: boolean;
};
export const usualLife: Liveliness = { reaction: 1, particles: 1, shake: true, still: false };
/** So many seconds belong to the greatest shows, in which no second one begins. */
const GRAND = 4;

/** What every place shares to answer to the game: how lively it is, fronts of light and wind, small things that fly behind the board, and a list of what comes next. */
export function createLife(scene: THREE.Object3D, { most, share, chosen }: { most: number; /** What the device can take, from 0 to 1. */ share: () => number; chosen: Liveliness }) {
  const heat = createHeat(), waves: Waves = createWaves(), queue: { at: number; run: () => void }[] = [];
  let motes: Motes | null = null, clock = 0, grand = -GRAND, resting = false, settings = chosen;
  return {
    waves,
    get heat() { return heat.at * Math.min(1, settings.reaction * 1.4); },
    /** How strongly everything answers; 0 means not at all. */
    get much() { return resting ? 0 : settings.reaction; },
    /** The menu is open. */
    get resting() { return resting; },
    get still() { return settings.still; },
    get particles() { return settings.particles * share(); },
    /** How many small things a show may have that has `many` at its best. */
    count(many: number) { return Math.round(many * Math.min(1, settings.particles * share()) * Math.min(1, settings.reaction)); },
    /** Small things that fly in the place itself. They are made when the first is needed. */
    get motes() { return motes ??= createMotes(scene, { most, quiet: { x: 0, y: 0, w: 0, h: 0 } }); },
    /** Something happens so many seconds from now, unless the game is left before. */
    later(seconds: number, run: () => void) { queue.push({ at: clock + seconds, run }); },
    tune(next: Liveliness) { settings = next; },
    /** Takes what has happened, and returns it with the level at which it may be shown, or nothing when it is not shown at all. */
    take(moment: Moment): Moment | null {
      heat.feel(moment);
      if (resting || !settings.reaction) return null;
      if (moment.level < 5) return moment;
      if (clock - grand < GRAND) return { ...moment, level: 4 };
      grand = clock;
      return moment;
    },
    /** The menu is open: whatever still runs comes to its end, and nothing new begins. */
    rest(now: boolean) { resting = now; if (now) queue.length = 0; },
    /** A new game begins. */
    fresh() { heat.clear(); queue.length = 0; grand = clock - GRAND; },
    /** Returns whether anything still moves. */
    step(seconds: number) {
      clock += seconds;
      heat.step(resting ? 0 : seconds);
      for (let i = 0; i < queue.length; i++) if (queue[i].at <= clock) queue.splice(i--, 1)[0].run();
      const running = waves.step(seconds), flying = motes?.step(seconds) ?? false;
      return running || flying || queue.length > 0;
    },
  };
}
export type Life = ReturnType<typeof createLife>;
