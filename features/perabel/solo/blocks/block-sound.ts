import type { Heard } from "@/features/perabel/solo/blocks/arcade/heard";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import { waitOf } from "@/features/perabel/solo/blocks/block-shows";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import { createBank, type Sound } from "@/features/perabel/solo/blocks/sound/bank";
import { createDesk, type Bus, type Rank } from "@/features/perabel/solo/blocks/sound/desk";
import { places } from "@/features/perabel/solo/blocks/sound/places";
import { climb, scores } from "@/features/perabel/solo/blocks/sound/score";
import { KEYS, type Touch } from "@/features/perabel/solo/blocks/sound/touch";

type Event = "open" | "select" | BlockAction | "deny" | "land" | "over" | "won" | "twist" | "spin" | "combo" | "perfect" | "count" | "go" | "level" | "rise" | "danger";
/** What the sound has to know: the place, how many rows, which clear of a series, whether nothing is left, and where on the board. */
type Moment = { cleared?: number; combo?: number; perfect?: boolean; theme?: Theme; column?: number; distance?: number };
/** The lowest key of the tunes of a place, and how much of its room is heard. How long the room answers in seconds, and how bright. */
const voices: Record<Theme, { low: number; far: number; room: readonly [number, number] }> = {
  arcade: { low: 64, far: .22, room: [1.1, .5] }, sea: { low: 62, far: .2, room: [1.3, .45] }, dojo: { low: 62, far: .42, room: [1.6, .4] }, space: { low: 62, far: .8, room: [3.2, .4] },
  retro: { low: 60, far: .06, room: [.4, .5] }, cafe: { low: 64, far: .3, room: [.8, .42] }, deep: { low: 55, far: .9, room: [2.8, .16] }, lodge: { low: 62, far: .42, room: [.9, .32] },
};
/** How long the block that is pushed down may stand still until nothing glides any more, and how long the same way goes on counts as one movement */
const REST = 210, FLOW = .11;

/** Everything that is heard besides the music. Every sound is a tape of the place, worked out beforehand; the notes come from the chord that the music plays at that moment. */
export function createSound() {
  const desk = createDesk(), bank = createBank(desk.keep);
  let quiet: (() => void) | null = null, timer: ReturnType<typeof setTimeout> | undefined, airing = 0, slide: (() => void) | null = null, rest: ReturnType<typeof setTimeout> | undefined;
  let moved = -1, flow = 0, chord: () => number[] | null = () => null;
  /** The room of a place, and its sounds, are made before they are needed. */
  function settle(theme: Theme) { desk.room(...voices[theme].room); bank.enter(theme); }
  function still() { clearTimeout(rest); slide?.(); slide = null; }
  function hush() { clearTimeout(timer); airing++; quiet?.(); quiet = null; }
  /** A tape of this place, always a little higher or lower than the last time */
  const tape = (theme: Theme, sound: Sound, strength: number, options: Parameters<typeof desk.play>[2] = {}) => desk.play(bank.take(theme, sound), strength, { ...options, rate: (options.rate ?? 1) * (.985 + Math.random() * .03) });
  return {
    unlock(volume: number) { if (volume) desk.unlock(); },
    /** Where the chord of the moment is known */
    tune(from: () => number[] | null) { chord = from; },
    /** Lets a place be heard. Nothing is heard without a place. */
    surround(theme: Theme | null, volume: number) {
      hush(); if (!theme) still();
      if (!theme || !volume || desk.now === null) return;
      const loud = volume / 100, { happens } = places[theme], mine = airing;
      settle(theme);
      // The air of a place takes a moment to make, and is not waited for.
      timer = setTimeout(() => {
        quiet = desk.loop(bank.take(theme, "air"), loud, "air", { rise: .9, fall: .18 });
        let before = -1;
        // One thing after another, in no order and with no fixed time between.
        const wait = () => {
          const some = happens.map((one, i) => ({ ...one, i })).filter(({ i }) => i !== before || happens.length < 2);
          let any = Math.random() * some.reduce((sum, { often }) => sum + often, 0);
          const next = some.find(({ often }) => (any -= often) <= 0) ?? some[0], [least, most] = next.rest;
          timer = setTimeout(() => {
            if (mine !== airing) return;
            before = next.i;
            tape(theme, `far${next.i}`, loud * (.7 + Math.random() * .3), { bus: "air", rank: 5, side: next.side ?? Math.random() * 1.5 - .75, far: voices[theme].far * .6 });
            timer = setTimeout(wait, next.long * 1000);
          }, (least + Math.random() * (most - least)) * 1000);
        };
        wait();
      }, 700);
    },
    /** What happens far away in a place by itself. `side` is from -1 at the left to 1 at the right. */
    happen(what: Heard, side: number, volume: number, theme: Theme) { if (desk.now !== null && volume) tape(theme, what, volume / 100, { bus: "air", rank: 4, side, far: .7, kind: what, most: 2 }); },
    play(event: Event, volume: number, { cleared = 0, combo = 0, perfect = false, theme = "arcade", column = 4.5, distance = 0 }: Moment = {}) {
      const now = desk.now;
      if (now === null || !volume) return;
      settle(theme);
      const loud = volume / 100, { low, far } = voices[theme], side = Math.max(-1, Math.min(1, (column - 4.5) / 4.5)) * .4;
      const touch = (what: Touch, strength = 1, options: Parameters<typeof desk.play>[2] = {}) => tape(theme, what, strength * loud, { side, far: far * .12, rank: 4, kind: what, most: 2, ...options });
      const keys = (many: number, from = low) => climb(chord() ?? scores[theme].chords[0], from, many);
      const note = (key: number, delay: number, strength: number, { at = 0, long, bus = "reward", rank = 3 }: { at?: number; long?: number; bus?: Bus; rank?: Rank } = {}) => {
        const near = KEYS.reduce((best, each, i) => (Math.abs(each - key) < Math.abs(KEYS[best] - key) ? i : best), 0);
        desk.play(bank.take(theme, `note${near}`), strength * loud * .5, { bus, rank, delay, side: at, far, long, rate: 2 ** ((key - KEYS[near]) / 12), kind: "note", most: 14 });
      };
      const both = (i: number, wide = .3) => (i % 2 ? wide : -wide);
      if (event !== "down") still();
      switch (event) {
        case "open": touch("turn", .8, { bus: "menu" }); break;
        case "select": touch("move", .9, { bus: "menu" }); keys(2).forEach((key, i) => note(key, i * .06, .34, { at: both(i, .15), long: .16, bus: "menu", rank: 4 })); break;
        case "turn": case "counter": case "flip": case "hold": touch(event); break;
        case "deny": touch("deny"); break;
        case "down":
          // Not one sound for every row, but something that glides for as long as the block does.
          clearTimeout(rest); rest = setTimeout(still, REST);
          slide ??= desk.loop(bank.take(theme, "slide"), loud, "play", { rise: .025, fall: .045, side });
          break;
        case "drop": case "land": {
          // The ground is heard once: a block that is dropped is fixed in the same moment.
          if (event === "drop") touch(distance > 11 ? "far" : distance > 4 ? "mid" : "near", .82 + Math.min(18, distance) * .01, { rank: 2, far: far * .25 });
          else touch("land", 1, { rank: 2 });
          // An empty board has one great sound of its own, whatever else was cleared with it.
          if (!cleared || perfect) break;
          const at = Math.min(.3, waitOf(theme, 0)), many = Math.min(4, cleared), great = many > 3;
          tape(theme, great ? "four" : `row${many as 1 | 2 | 3}`, loud, { bus: "reward", rank: great ? 1 : 3, delay: at, side: side * .6, far: far * (great ? .5 : .3), kind: "row", most: 2 });
          // One note for each row: together they are the chord of the music.
          keys(many + (great ? 1 : 0)).forEach((key, i) => note(key, at + .012 + i * (great ? .055 : .045), great ? .62 : .46 + many * .04, { at: both(i), long: [.1, .13, .17, .36][many - 1], rank: great ? 1 : 3 }));
          if (great) desk.duck("air", 8, 1.2);
          break;
        }
        case "combo": {
          // A longer series sounds fuller, never higher: first two notes, then a third voice, then an echo above, then the ground below.
          const start = .09, [root, third, fifth, top] = keys(4);
          [root, fifth].forEach((key, i) => note(key, start + i * .05, .3, { at: both(i, .35), long: .2 }));
          if (combo > 3) note(third, start + .1, .3, { at: .2, long: .24 });
          if (combo > 6) [top, fifth + 12].forEach((key, i) => note(Math.min(88, key), start + .15 + i * .06, .17, { at: both(i, .6), long: .3 }));
          if (combo > 9) [root - 12, fifth - 12].forEach((key, i) => note(key, start, .34, { at: both(i, .2), long: .6 }));
          break;
        }
        case "twist": touch("flip", .9); note(keys(3)[2], .03, .22, { at: side, long: .14 }); break;
        case "spin": keys(3 + Math.min(1, cleared)).forEach((key, i) => note(key, .03 + i * .05, .34, { at: both(i), long: .2 })); break;
        case "level": keys(5).forEach((key, i) => note(key, .18 + i * .08, .5, { at: both(i, .4), long: .5 })); break;
        // Stones are pushed up from below.
        case "rise": for (let i = 0; i < 3; i++) touch("land", .7 - i * .12, { delay: .09 + i * .065, side: both(i), rate: .74 + i * .06, kind: "rise", most: 3 }); break;
        // It gets tight: a low note that is felt rather than heard. The rest is told by the music.
        case "danger": note(keys(1, 48)[0], .12, .5, { long: .5, rank: 4 }); break;
        case "perfect":
          tape(theme, "perfect", loud, { bus: "reward", rank: 1, far: far * .6, kind: "great", most: 1 });
          keys(5).forEach((key, i) => note(key, .7 + i * .08, .4, { at: both(i, .5), long: .9, rank: 1 }));
          desk.duck("air", 10, 2); desk.duck("play", 2, 1.2);
          break;
        case "won":
          keys(7).forEach((key, i) => note(Math.min(88, key), .05 + i * .085, .46, { at: both(i, .4), long: 1.1, rank: 1 }));
          tape(theme, "perfect", loud * .6, { bus: "reward", rank: 1, far: far * .6, kind: "great", most: 1 });
          break;
        case "over":
          tape(theme, "over", loud * .8, { bus: "reward", rank: 1, kind: "great", most: 1 });
          // The chord goes down step by step and rests on its root.
          [...keys(5, low - 12)].reverse().forEach((key, i) => note(key, .08 + i * .2, .8 - i * .07, { at: both(i, .25), long: .9, rank: 1 }));
          break;
        case "count": touch("move", 1.1, { side: 0 }); note(keys(1)[0], 0, .4, { long: .2 }); break;
        case "go": touch("land", .8, { side: 0 }); keys(3).forEach((key, i) => note(key, i * .03, .42, { at: both(i), long: .4 })); break;
        default: {
          // The first step is heard, those that follow while a key is held are only hinted at.
          const going = now - moved < FLOW; flow = going ? flow + 1 : 0; moved = now;
          if (going && flow % 2) break;
          touch("move", going ? Math.max(.3, .6 - flow * .05) : 1);
        }
      }
    },
    dispose() { hush(); still(); bank.clear(); desk.dispose(); },
  };
}
