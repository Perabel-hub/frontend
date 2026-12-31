import { createSynth, type Tone } from "@/features/perabel/shared/effects/synth";
import { meets } from "@/features/perabel/solo/blocks/arcade/kata";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import { waitOf } from "@/features/perabel/solo/blocks/block-shows";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

type Event = BlockAction | "land" | "over" | "won" | "twist" | "spin" | "combo" | "perfect" | "count" | "go";
/** What the sound has to know: the place, how many rows, which clear of a series, and where on the board. */
type Moment = { cleared?: number; combo?: number; theme?: Theme; column?: number; distance?: number };
/** Steps of a scale without sour notes, so that a series of clears climbs like a tune. */
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const stepUp = (combo: number) => 2 ** (STEPS[Math.max(0, Math.min(STEPS.length - 1, combo - 1))] / 12);
/** Every place has a voice, and a chord for its rows. */
const voices: Record<Theme, { type: OscillatorType; chord: readonly number[]; far: number; loud: number }> = {
  arcade: { type: "triangle", chord: [523, 659, 784, 1047], far: .25, loud: .17 },
  sea: { type: "sine", chord: [587, 740, 880, 1175], far: .2, loud: .14 },
  dojo: { type: "triangle", chord: [440, 523, 659, 880], far: .45, loud: .12 },
  space: { type: "sine", chord: [494, 740, 988, 1480], far: .9, loud: .15 },
  retro: { type: "square", chord: [523, 659, 784, 1047], far: 0, loud: .055 },
  cafe: { type: "sine", chord: [523, 659, 784, 1047], far: .3, loud: .15 },
  deep: { type: "sine", chord: [392, 494, 587, 784], far: 1, loud: .16 },
  lodge: { type: "sine", chord: [523, 784, 1047, 1319], far: .55, loud: .13 },
};

/** Short sounds in layers, made on the spot. Only open the audio device from a user gesture. */
export function createSound() {
  const synth = createSynth();
  let lastTick = -1;
  return {
    unlock(volume: number) { if (volume) synth.unlock(); },
    play(event: Event, volume: number, { cleared = 0, combo = 0, theme = "arcade", column = 4.5, distance = 0 }: Moment = {}) {
      const now = synth.now;
      if (now === null || !volume) return;
      const loud = volume / 100, voice = voices[theme], chip = theme === "retro", side = Math.max(-1, Math.min(1, (column - 4.5) / 4.5)) * .55, vary = 1 + (Math.random() - .5) * .07;
      const strike = (hz: number, end: number, long: number, strength: number, tone: Tone = {}, far = 0) => synth.strike(hz, end, long, strength * loud * (chip ? .4 : 1), chip ? { ...tone, type: "square" } : tone, far);
      const rush = (long: number, pitch: readonly [number, number, number], strength: number, narrow: number, tone: Tone = {}, far = 0) => synth.rush(long, pitch, strength * loud, narrow, tone, far);
      const bell = (hz: number, delay: number, long: number, strength = 1, at = 0) => synth.strike(hz, hz * 1.003, long, voice.loud * strength * loud, { type: voice.type, delay, side: at }, voice.far);
      /** A blade: the air it parts, the ring of its steel, and the wood that gives way. */
      function slash(delay: number, at: number) {
        rush(.17, [1500, 7200, 2600], .5, 1.1, { delay: delay - .04, side: at });
        for (const [hz, long, strength] of [[2310, .5, .06], [3740, .42, .045], [5930, .3, .03]]) strike(hz * vary, hz * vary * .995, long, strength, { delay, side: at }, .3);
        strike(520, 130, .07, .2, { type: "triangle", delay: delay + .012 });
      }
      /** What the row itself is made of. */
      function crumble(at: number) {
        const much = .7 + cleared * .1;
        if (theme === "sea") {
          rush(.85 + cleared * .1, [420, 2300, 520], .55 * much, .45, { delay: at - .1 });
          rush(.8 + cleared * .08, [900, 5200, 1300], .26 * much, .35, { delay: at + .1 });
          for (let i = 0; i < 6; i++) strike(380 + i * 137 % 520, 720 + i * 211 % 700, .07, .05, { delay: at + .25 + i * .08, side: i % 2 ? .5 : -.5 });
        } else if (theme === "deep") {
          rush(.45 + cleared * .07, [260, 1500, 240], .5 * much, .7, { delay: at }, .4);
          for (let i = 0; i < 5 + cleared * 2; i++) strike(260 + i * 173 % 480, 620 + i * 97 % 700, .08, .06, { delay: at + .06 + i * .045, side: Math.sin(i * 2) * .7 }, .5);
        } else if (theme === "cafe") {
          rush(.34, [240, 620, 180], .5, .7, { delay: at });
          for (let i = 0; i < 1 + cleared; i++) strike(1900 + i * 420, 1850 + i * 420, .16, .035, { delay: at + .1 + i * .06, side: i % 2 ? .4 : -.4 }, .3);
        } else if (theme === "lodge") {
          // Ice on a hot stove
          rush(.85, [5200, 7400, 2600], .22, .5, { delay: at });
          rush(.6, [700, 1500, 300], .28, .6, { delay: at + .06 });
          for (let i = 0; i < 4 + cleared; i++) rush(.03, [1200, 2600, 900], .4, 2, { delay: at + .1 + i * .07 * vary, side: Math.sin(i * 3) * .6 });
        } else if (theme === "dojo") for (let cut = 0; cut < cleared; cut++) slash(meets(cut) / 1000, cut % 2 ? -.35 : .35);
        else if (theme === "space") {
          rush(.26, [900, 2600, 700], .24, .8, { delay: at }, .4);
          for (let i = 0; i < 3 + cleared; i++) strike(2100 + i * 390 % 1700, 1900 + i * 390 % 1700, .22, .035, { delay: at + i * .04, side: Math.sin(i * 2) * .7 }, .9);
        } else if (theme === "retro") for (let i = 0; i < 4 + cleared * 2; i++) strike(260 + i * 130, 200 + i * 130, .045, .12, { delay: at * .3 + i * .034 });
        else {
          rush(.2, [1800, 6400, 2200], .2 * much, .8, { delay: at });
          for (let i = 0; i < 4 + cleared * 2; i++) strike(1500 + i * 347 % 1900, 1200 + i * 347 % 1500, .07, .045, { type: "triangle", delay: at + .02 + i * .022, side: Math.sin(i * 2.4) * .7 }, .3);
        }
      }
      switch (event) {
        case "twist": strike(880, 1320, .13, .2, { type: "triangle", side }); strike(1320, 1980, .16, .13, { delay: .05, side }); break;
        case "spin": [523, 659, 784, 1047, 1319].slice(0, 3 + Math.min(2, cleared)).forEach((hz, at) => strike(hz, hz * 1.02, .3, .18, { type: "triangle", delay: .03 + at * .055, side: at % 2 ? .3 : -.3 }, .3)); break;
        case "combo": {
          // Every further clear is one step higher, and the longer the series, the fuller it sounds.
          const hz = 440 * stepUp(combo);
          [1, 1.5, 2, 3].slice(0, combo > 4 ? 4 : 3).forEach((part, at) => bell(hz * part, .05 + at * .05, .24 + at * .04, .95 - at * .18, at % 2 ? .35 : -.35));
          if (combo > 3) rush(.3, [600, 2400 + combo * 300, 5200], .1, 1.2, { delay: .04 });
          break;
        }
        case "perfect": case "won":
          [523, 659, 784, 1047, 1319, 1568].forEach((hz, at) => { strike(hz, hz * 1.005, .5 + at * .06, .17, { type: "triangle", delay: .04 + at * .08, side: at % 2 ? .4 : -.4 }, .4); });
          for (const hz of [523, 784, 1047, 1319]) strike(hz, hz * .998, 1.3, .09, { delay: .56 }, .6);
          rush(1.1, [900, 6200, 3200], .12, .6, { delay: .5 }, .5);
          break;
        case "drop": case "land": {
          const hard = event === "drop", force = hard ? Math.min(1, .62 + distance * .03) : .5, wet = theme === "sea" || theme === "deep";
          // The weight, the click of the edges, and the air of a long way down
          strike(215 * vary, 48, hard ? .23 : .14, .58 * force, { side: side * .5 });
          strike(930 * vary, 190, .065, .23 * force, { type: "triangle", side });
          if (hard && distance > 3) rush(.1, [2600, 1500, 400], .16 * force, .9, { side });
          if (theme === "cafe") strike(190, 120, .16, .2, { delay: .02, side });
          else if (wet) { strike(150, 330 * vary, .13, .22, { delay: .03, side }); strike(290, 175, .16, .12, { delay: .13, side }); }
          else if (theme === "dojo" || theme === "lodge") strike(420 * vary, 300, .05, .16, { type: "triangle", delay: .008, side }, .2);
          else if (theme === "space") strike(1240 * vary, 1180, .3, .04, { delay: .01, side }, .9);
          else strike(336 * vary, 170, .09, .11, { type: "triangle", delay: .032, side });
          if (!cleared) break;
          const at = Math.min(.3, waitOf(theme, 0)), key = stepUp(combo);
          crumble(at);
          // One note for each row, all together a chord that climbs with the series
          voice.chord.slice(0, cleared).forEach((hz, i) => bell(hz * key, at + .02 + i * .06, .34 + cleared * .06, 1, (i % 2 ? 1 : -1) * .3));
          if (cleared > 1) strike(130, 44, .3 + cleared * .06, .16 + cleared * .07, { delay: at });
          if (cleared > 3) {
            // Four rows: the ground drops, the air bursts open, and the chord runs on into the height.
            strike(92, 28, .9, .62, { delay: at + .02 });
            rush(.8, [300, 3800, 240], .4, .4, { delay: at }, .5);
            voice.chord.forEach((hz, i) => { bell(hz * 2 * key, at + .3 + i * .07, .7, .75, (i % 2 ? 1 : -1) * .6); bell(hz * key, at + .62, 1.2, .5); });
          }
          break;
        }
        case "over": strike(315, 64, .7, .23, { type: "triangle" }, .5); strike(210, 42, .95, .2, { delay: .12 }, .5); rush(.7, [900, 420, 90], .2, .6, { delay: .05 }, .4); break;
        case "count": bell(voice.chord[0], 0, .16, .8); strike(160, 90, .08, .16); break;
        case "go": voice.chord.forEach((hz, at) => bell(hz * 1.5, at * .035, .32, .75, at % 2 ? .3 : -.3)); rush(.3, [500, 3600, 1200], .14, .7); break;
        case "hold": strike(380, 980, .17, .14, { side: -.5 }); rush(.12, [900, 2600, 1800], .08, 1, { side: -.5 }); break;
        case "turn": case "counter": case "flip": strike(720 * vary, (event === "counter" ? 390 : event === "flip" ? 1220 : 920) * vary, .088, .14, { type: "triangle", side }); break;
        default:
          if (now - lastTick > .048) {
            lastTick = now;
            strike((event === "down" ? 340 : 520) * vary, 210, .04, .095, { type: "triangle", side });
          }
      }
    },
    dispose() { synth.dispose(); },
  };
}
