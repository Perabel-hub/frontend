import { createSynth, type Bed, type Tone } from "@/features/perabel/shared/effects/synth";
import { meets } from "@/features/perabel/solo/blocks/arcade/kata";
import type { Heard } from "@/features/perabel/solo/blocks/arcade/heard";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import { waitOf } from "@/features/perabel/solo/blocks/block-shows";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

type Event = "open" | "select" | BlockAction | "land" | "over" | "won" | "twist" | "spin" | "combo" | "perfect" | "count" | "go" | "level" | "rise" | "danger";
/** What the sound has to know: the place, how many rows, which clear of a series, and where on the board. */
type Moment = { cleared?: number; combo?: number; theme?: Theme; column?: number; distance?: number };
/** Steps of a scale without sour notes, so that a series of clears climbs like a tune. */
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const stepUp = (combo: number) => 2 ** (STEPS[Math.max(0, Math.min(STEPS.length - 1, combo - 1))] / 12);
/** What rings along when something is struck: how high above its pitch, for how long, and how loud. */
type Body = readonly (readonly [part: number, long: number, loud: number])[];
type Voice = {
  /** What a row is played on, in which notes, and how much of the room is heard. */
  tune: Body; chord: readonly number[]; far: number; loud: number; type?: OscillatorType;
  /** What the blocks are made of, how high it sounds, and how heavy a block is. */
  block: Body; pitch: number; weight: number;
};
const WOOD: Body = [[1, .075, 1], [2.62, .045, .42], [4.2, .024, .2]];
const voices: Record<Theme, Voice> = {
  // Hard plastic buttons and a bright synthesizer
  arcade: { tune: [[1, .3, .8], [2.01, .2, .34], [3, .12, .16]], type: "triangle", chord: [523, 659, 784, 1047], far: .25, loud: .17, block: [[1, .05, 1], [1.93, .032, .6], [3.4, .018, .4]], pitch: 620, weight: 1 },
  // Bamboo, and a steel drum by the sea
  sea: { tune: [[1, .42, .8], [2, .3, .42], [2.98, .16, .24], [4.1, .08, .12]], chord: [587, 740, 880, 1175], far: .2, loud: .15, block: [[1, .1, 1], [2.76, .055, .4], [5.4, .02, .2]], pitch: 470, weight: .8 },
  // Oak, and the plucked strings of a koto
  dojo: { tune: [[1, .5, .8], [2, .28, .44], [3.01, .16, .3], [5.02, .06, .2]], type: "triangle", chord: [440, 523, 659, 880], far: .45, loud: .11, block: WOOD, pitch: 400, weight: 1.15 },
  // Glass and metal in a great hall
  space: { tune: [[1, .8, .7], [2.32, .5, .28], [4.25, .24, .12]], chord: [494, 740, 988, 1480], far: .9, loud: .15, block: [[1, .16, .8], [2.32, .1, .4], [4.25, .05, .2]], pitch: 760, weight: .85 },
  // A chip that knows one kind of wave
  retro: { tune: [[1, .16, 1]], type: "square", chord: [523, 659, 784, 1047], far: 0, loud: .075, block: [[1, .045, 1]], pitch: 440, weight: .8 },
  // China, and a vibraphone in the corner
  cafe: { tune: [[1, .6, .85], [4, .16, .2], [9.9, .03, .05]], chord: [523, 659, 784, 988], far: .35, loud: .16, block: [[1, .13, .7], [2.7, .09, .36], [5.2, .05, .14]], pitch: 1080, weight: .6 },
  // Round drops, and something that sings far away
  deep: { tune: [[1, .9, .9], [1.5, .6, .18], [2, .5, .2]], chord: [392, 494, 587, 784], far: 1, loud: .16, block: [[1, .1, .9], [1.7, .06, .3]], pitch: 330, weight: .75 },
  // Logs, and a celesta by the fire
  lodge: { tune: [[1, .55, .8], [4.02, .22, .26], [6.8, .07, .1]], chord: [523, 784, 1047, 1319], far: .55, loud: .14, block: WOOD, pitch: 300, weight: 1 },
};
/** What is heard of a place while nothing happens: always very quiet. */
const beds: Record<Theme, readonly Bed[]> = {
  arcade: [{ hz: 60, narrow: 1, strength: .02, sway: .3, hum: true }, { hz: 900, narrow: .5, strength: .006, sway: .13 }],
  sea: [{ hz: 420, narrow: .35, strength: .05, sway: .11 }, { hz: 2600, narrow: .4, strength: .014, sway: .083 }],
  dojo: [{ hz: 620, narrow: .8, strength: .024, sway: .07 }],
  space: [{ hz: 55, narrow: 1, strength: .024, sway: .06, hum: true }, { hz: 82.6, narrow: 1, strength: .014, sway: .043, hum: true }],
  retro: [{ hz: 120, narrow: 1, strength: .008, sway: .2, hum: true }],
  cafe: [{ hz: 380, narrow: .9, strength: .026, sway: .31 }, { hz: 760, narrow: 1.4, strength: .009, sway: .47 }],
  deep: [{ hz: 130, narrow: .5, strength: .09, sway: .06 }, { hz: 65, narrow: 1, strength: .018, sway: .04, hum: true }],
  lodge: [{ hz: 170, narrow: .6, strength: .05, sway: .4 }, { hz: 1500, narrow: .5, strength: .008, sway: .09 }],
};
/** How long it takes in seconds until something small is heard in the distance, at least and at most. */
const rests: Record<Theme, readonly [number, number]> = { arcade: [4, 9], sea: [9, 18], dojo: [10, 18], space: [7, 14], retro: [1e6, 1e6], cafe: [5, 12], deep: [3, 7], lodge: [.25, 1.6] };

/** Short sounds in layers, made on the spot. Only open the audio device from a user gesture. */
export function createSound() {
  const synth = createSynth();
  let lastTick = -1, quiet: (() => void)[] = [], timer: ReturnType<typeof setTimeout> | undefined;
  function sound(body: Body, hz: number, strength: number, tone: Tone = {}, far = 0, long = 1) {
    for (const [part, time, loud] of body) if (hz * part < 15000) synth.strike(hz * part * 1.004, hz * part, time * long, strength * loud, tone, far);
  }
  /** Something small in the distance. */
  function whisper(theme: Theme, loud: number) {
    const side = Math.random() * 1.6 - .8, any = Math.random();
    if (theme === "arcade") for (let i = 0; i < 4; i++) synth.strike(600 * 2 ** (STEPS[(i * 3 + Math.floor(any * 5)) % 8] / 12), 590, .07, .008 * loud, { type: "square", delay: i * .09, side }, .8);
    else if (theme === "sea") for (let i = 0; i < 2 + any * 2; i++) { synth.strike(1250 + any * 200, 820, .26, .014 * loud, { type: "triangle", delay: i * .34, side }, 1); synth.strike(2510 + any * 400, 1640, .2, .006 * loud, { delay: i * .34, side }, 1); }
    // A bamboo pipe that fills with water and tips
    else if (theme === "dojo") { sound(WOOD, 510, .05 * loud, { side: .6 }, 1, 1.6); sound(WOOD, 505, .012 * loud, { side: .6, delay: .16 }, 1); }
    else if (theme === "space") synth.strike(1480 + any * 500, 1470 + any * 500, 1.1, .008 * loud, { side }, 1);
    else if (theme === "cafe") { sound(voices.cafe.block, 1900 + any * 700, .014 * loud, { side }, .7, 1.6); if (any > .5) sound(voices.cafe.block, 2300, .009 * loud, { side, delay: .11 }, .7, 1.6); }
    else if (theme === "deep") for (let i = 0; i < 3 + any * 4; i++) synth.strike(280 + i * 60 + any * 200, 560 + i * 80 + any * 260, .09, .014 * loud, { delay: i * (.07 + any * .05), side }, .8);
    // Resin in the fire
    else if (theme === "lodge") for (let i = 0; i < 1 + any * 3; i++) synth.rush(.018 + any * .02, [1500, 2400 + any * 1800, 900], .05 * loud * (.4 + any), 1.6, { delay: i * .05 * (1 + any), side: .5 }, .15);
  }
  function hush() { clearTimeout(timer); quiet.forEach(stop => stop()); quiet = []; }
  return {
    unlock(volume: number) { if (volume) synth.unlock(); },
    /** Lets a place be heard. Nothing is heard without a place. */
    surround(theme: Theme | null, volume: number) {
      hush();
      if (!theme || !volume || synth.now === null) return;
      const loud = volume / 100, [least, most] = rests[theme];
      quiet = beds[theme].map(bed => synth.linger({ ...bed, strength: bed.strength * loud }));
      if (least > 1e3) return;
      const wait = () => { timer = setTimeout(() => { whisper(theme, loud); wait(); }, (least + Math.random() * (most - least)) * 1000); };
      wait();
    },
    /** What happens far away in a place by itself. `side` is from -1 at the left to 1 at the right. */
    happen(what: Heard, side: number, volume: number) {
      if (synth.now === null || !volume) return;
      const loud = volume / 100, any = Math.random();
      const strike = (hz: number, end: number, long: number, strength: number, delay = 0, tone: Tone = {}) => synth.strike(hz, end, long, strength * loud, { side, delay, ...tone }, 1);
      const rush = (long: number, pitch: readonly [number, number, number], strength: number, narrow: number, delay = 0, at = side) => synth.rush(long, pitch, strength * loud, narrow, { delay, side: at }, .8);
      if (what === "splash") { rush(.5, [700, 2600, 900], .07, .6); rush(.9, [1800, 4200, 1500], .035, .5, .06); for (let i = 0; i < 3; i++) strike(1500 + any * 300, 2300 + any * 400, .09, .008, .1 + i * .09); }
      else if (what === "breach") {
        // The sea swells, the whale calls in long glides, and water streams off it
        rush(1.5, [90, 520, 160], .34, .5); strike(38, 66, 1.3, .3);
        rush(1.2, [500, 3400, 1100], .34, .45, .8); rush(2.3, [1500, 4600, 2100], .12, .5, .9);
        for (const [hz, end, long, delay, strength] of [[176, 340, 1.5, .75, .15], [352, 676, 1.3, .8, .05], [330, 150, 1.9, 1.9, .14], [662, 302, 1.6, 1.95, .04]]) strike(hz, end, long, strength, delay);
      } else if (what === "crash") {
        // Tons of whale fall on the water: a blow that is felt, a wall of water, and rain that comes down for a long time
        strike(96, 25, 1.5, .85); strike(54, 31, 2, .5, .05);
        rush(.5, [500, 2200, 380], .75, .4); rush(1.9, [240, 1700, 200], .6, .35, .08); rush(2.8, [1100, 4300, 1500], .26, .4, .25, -side * .4);
        for (let i = 0; i < 16; i++) strike(900 + i * 271 % 900, 1500 + i * 433 % 1300, .07, .014, .9 + i * .11, { side: Math.sin(i * 2.1) * .7 });
        strike(240, 128, 2.6, .09, 1.4); strike(482, 255, 2.2, .025, 1.45);
      } else if (what === "ship") {
        // An engine that passes, and sinks as it goes
        rush(2.6, [170, 620, 120], .16, .8, 0, side); rush(2.4, [170, 560, 110], .12, .9, .5, -side);
        strike(92, 58, 2.6, .09, .1, { type: "sawtooth" }); strike(138, 86, 2.3, .03, .2, { type: "triangle" });
      } else if (what === "saucer") for (let i = 0; i < 9; i++) strike(i % 2 ? 620 : 470, i % 2 ? 470 : 620, .26, .034 * Math.sin((i + 1) / 10 * Math.PI), i * .19, { side: side * (1 - i * .15) });
      // Somebody small says something nobody understands
      else for (let i = 0; i < 3 + any * 3; i++) { const hz = 520 + (i * 397 + any * 900) % 700; strike(hz, hz * (i % 2 ? .68 : 1.5), .13, .05, i * .13, { type: "triangle" }); strike(hz * 2.02, hz * (i % 2 ? 1.4 : 3), .1, .014, i * .13); }
    },
    play(event: Event, volume: number, { cleared = 0, combo = 0, theme = "arcade", column = 4.5, distance = 0 }: Moment = {}) {
      const now = synth.now;
      if (now === null || !volume) return;
      const loud = volume / 100, voice = voices[theme], chip = theme === "retro", wet = theme === "deep", side = Math.max(-1, Math.min(1, (column - 4.5) / 4.5)) * .55, vary = 1 + (Math.random() - .5) * .07;
      const strike = (hz: number, end: number, long: number, strength: number, tone: Tone = {}, far = 0) => synth.strike(hz, end, long, strength * loud * (chip ? .4 : 1), chip ? { ...tone, type: "square" } : tone, far);
      const rush = (long: number, pitch: readonly [number, number, number], strength: number, narrow: number, tone: Tone = {}, far = 0) => synth.rush(long, pitch, strength * loud, narrow, tone, far);
      /** One note on what this place plays. */
      const bell = (hz: number, delay: number, long = 1, strength = 1, at = 0) => sound(voice.tune, hz, voice.loud * strength * loud, { type: voice.type, delay, side: at }, voice.far, long);
      /** A block that is touched: always what this place is made of. */
      const knock = (hz: number, strength: number, tone: Tone = {}, long = 1) => {
        const at = hz * voice.pitch * vary, much = strength * loud;
        if (chip) synth.strike(at, at * (hz > 1 ? 1.5 : .6), .05 * long, much * .5, { ...tone, type: "square" });
        else if (wet) { synth.strike(at * .8, at * 1.7, .075 * long, much, tone, .35); synth.strike(at * 1.9, at * 3, .04, much * .3, tone, .35); }
        else {
          sound(voice.block, at, much, tone, voice.far * .3, long);
          // The dry click of the first touch, softer on wood than on plastic
          synth.rush(.014, [3400, 5200, 1800], much * (theme === "arcade" ? .8 : theme === "space" ? .16 : .4), 1.1, tone);
        }
      };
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
        case "open": knock(.84, .12); knock(1.24, .1, { delay: .045 }); break;
        case "select": bell(voice.chord[1], 0, .6, .6, -.18); bell(voice.chord[3], .065, .45, .5, .18); break;
        case "twist": knock(1.7, .2, { side }, 1.4); bell(voice.chord[1] * 1.5, .02, .5, .7, side); bell(voice.chord[2] * 1.5, .07, .6, .7, side); break;
        case "spin": [0, 1, 2, 3, 4].slice(0, 3 + Math.min(2, cleared)).forEach(at => bell(voice.chord[at % 4] * (at > 3 ? 2 : 1) * 1.5, .03 + at * .055, .8, .8, at % 2 ? .3 : -.3)); rush(.24, [700, 3800, 1500], .1, 1.4, { side }, .2); break;
        case "combo": {
          // Every further clear is one step higher, and the longer the series, the fuller it sounds.
          const hz = voice.chord[0] * .84 * stepUp(combo);
          [1, 1.5, 2, 3].slice(0, combo > 4 ? 4 : 3).forEach((part, at) => bell(hz * part, .05 + at * .05, .8 + at * .1, .95 - at * .18, at % 2 ? .35 : -.35));
          if (combo > 3) rush(.3, [600, 2400 + combo * 300, 5200], .1, 1.2, { delay: .04 });
          break;
        }
        case "level":
          // The place plays its chord once upwards, over a wind that lifts everything.
          voice.chord.forEach((hz, at) => { bell(hz, .16 + at * .075, 1, .8, at % 2 ? .4 : -.4); bell(hz * 1.5, .5, 1.4, .35, at % 2 ? -.5 : .5); });
          rush(.62, [280, 2600, 5200], chip ? .05 : .15, .9, { delay: .08 }, .4);
          break;
        case "rise": strike(62, 96, .3, .3, { delay: .1 }); for (let i = 0; i < 3; i++) knock(.5 + i * .12, .16, { delay: .1 + i * .06, side: i % 2 ? .4 : -.4 }); break;
        // Two beats of a heart, when there is little room left
        case "danger": strike(74, 46, .15, .34, { delay: .12 }); strike(66, 40, .2, .26, { delay: .3 }); break;
        case "perfect": case "won":
          [...voice.chord, ...voice.chord.slice(1).map(hz => hz * 2)].forEach((hz, at) => bell(hz, .04 + at * .08, 1 + at * .1, 1, at % 2 ? .4 : -.4));
          voice.chord.forEach((hz, at) => { bell(hz, .68, 2.2, .55, at % 2 ? .6 : -.6); bell(hz / 2, .68, 2.4, .5); });
          rush(1.1, [900, 6200, 3200], chip ? .04 : .12, .6, { delay: .5 }, .5);
          if (theme === "dojo") for (const at of [0, .34, .68]) { strike(96, 44, .5, .4, { delay: at }, .4); rush(.05, [300, 700, 200], .2, .8, { delay: at }); }
          if (theme === "lodge") for (let i = 0; i < 10; i++) rush(.05, [6200, 8200, 5600], .07, 3, { delay: .1 + i * .11, side: i % 2 ? .5 : -.5 }, .3);
          break;
        case "drop": case "land": {
          const hard = event === "drop", force = hard ? Math.min(1, .62 + distance * .03) : .45;
          // The weight, what the block is made of, and the air of a long way down
          strike(205 * vary, 46, hard ? .24 : .13, .58 * force * voice.weight, { side: side * .5 });
          knock(.8, .3 * force, { side }, hard ? 1.35 : 1);
          if (hard) knock(1.22, .11 * force, { side, delay: .034 });
          if (hard && distance > 3) rush(.1, [2600, 1500, 400], .16 * force * (chip ? .5 : 1), .9, { side });
          if (theme === "sea") rush(hard ? .16 : .09, [2400, 3600, 900], .13 * force, .5, { delay: .015, side });
          else if (theme === "lodge") for (let i = 0; i < (hard ? 3 : 2); i++) rush(.032, [1900, 3400, 1100], .2 * force, .9, { delay: .008 + i * .026, side });
          else if (theme === "cafe") strike(186, 118, .15, .2 * force, { delay: .015, side });
          else if (wet) strike(150, 330 * vary, .14, .24 * force, { delay: .03, side }, .5);
          else if (theme === "dojo" && hard) strike(118, 62, .3, .24 * force, { delay: .004 }, .35);
          else if (theme === "space" && hard) strike(1240 * vary, 1180, .5, .03, { delay: .01, side }, 1);
          if (!cleared) break;
          const at = Math.min(.3, waitOf(theme, 0)), key = stepUp(combo);
          crumble(at);
          // One note for each row, all together a chord that climbs with the series
          voice.chord.slice(0, cleared).forEach((hz, i) => bell(hz * key, at + .02 + i * .06, 1 + cleared * .15, 1, (i % 2 ? 1 : -1) * .3));
          if (cleared > 1) strike(130, 44, .3 + cleared * .06, .16 + cleared * .07, { delay: at });
          if (cleared > 3) {
            // Four rows: the ground drops, the air bursts open, and the chord runs on into the height.
            strike(92, 28, .9, .62, { delay: at + .02 });
            rush(.8, [300, 3800, 240], .4, .4, { delay: at }, .5);
            voice.chord.forEach((hz, i) => { bell(hz * 2 * key, at + .3 + i * .07, 1.2, .75, (i % 2 ? 1 : -1) * .6); bell(hz * key, at + .62, 2, .5); });
          }
          break;
        }
        case "over":
          [...voice.chord].reverse().forEach((hz, at) => bell(hz * .5, .05 + at * .16, 1.2 + at * .3, .9, at % 2 ? .3 : -.3));
          strike(210, 38, 1, .3, { delay: .02 }, .5);
          rush(.9, [900, 420, 90], chip ? .08 : .2, .6, { delay: .05 }, .4);
          for (let i = 0; i < 6; i++) knock(.95 - i * .08, .13, { delay: .1 + i * .075 * vary, side: Math.sin(i * 2.3) * .6 });
          break;
        case "count": bell(voice.chord[0], 0, .7, .85); knock(.6, .16); strike(150, 80, .1, .18); break;
        case "go": voice.chord.forEach((hz, at) => bell(hz * 1.5, at * .035, 1, .75, at % 2 ? .3 : -.3)); rush(.3, [500, 3600, 1200], chip ? .05 : .14, .7); strike(130, 50, .24, .26); break;
        case "hold": knock(1.05, .13, { side: -.5 }); knock(1.55, .13, { side: -.5, delay: .055 }); rush(.12, [900, 2600, 1800], chip ? .03 : .08, 1, { side: -.5 }); break;
        case "turn": case "counter": case "flip": knock(event === "counter" ? 1.12 : event === "flip" ? 1.5 : 1.3, .15, { side }); if (event === "flip") knock(1.75, .08, { side, delay: .035 }); break;
        default:
          if (now - lastTick > .048) {
            lastTick = now;
            knock(event === "down" ? .72 : 1, event === "down" ? .07 : .1, { side }, .7);
          }
      }
    },
    dispose() { hush(); synth.dispose(); },
  };
}

/** Start the download only in the start/resume gesture. Never hold up play for audio. */
export function createMusic() {
  let player: HTMLAudioElement | undefined;
  return {
    play(volume: number, restart = false) {
      if (!volume || document.hidden) { player?.pause(); return; }
      player ??= new Audio("/audio/petris/prism-drift.mp3");
      player.loop = true;
      player.volume = volume / 100;
      if (restart) player.currentTime = 0;
      void player.play().catch(() => { /* Autoplay restrictions must not interrupt a round. */ });
    },
    pause() { player?.pause(); },
    dispose() {
      player?.pause();
      player?.removeAttribute("src");
      player?.load();
      player = undefined;
    },
  };
}
