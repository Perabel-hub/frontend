import { useEffect, useState } from "react";
import { createSynth } from "@/features/perabel/shared/effects/synth";
import { loudness, onVolume } from "@/features/perabel/shared/use-effects-volume";

/** Steps of a scale without sour notes, so that points counted one after the other climb like a tune. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
const tone = (base: number, step: number) => base * 2 ** (SCALE[Math.max(0, Math.min(SCALE.length - 1, step))] / 12);

/** The sounds of cards and points, all made on the spot. */
export function createTableSound() {
  const synth = createSynth(), { strike, rush } = synth;
  const ready = () => synth.now !== null && !document.hidden;
  const bell = (hz: number, delay = 0, long = 0.5, loud = 0.14, side = 0) => { strike(hz, hz * 1.002, long, loud, { delay, side }, 0.5); strike(hz * 2.76, hz * 2.75, long * 0.4, loud * 0.22, { delay, side }, 0.4); };
  const coin = (delay: number, high = 1, side = 0) => { for (const [hz, loud] of [[2480, 0.07], [3910, 0.05], [5720, 0.025]]) strike(hz * high, hz * high * 0.996, 0.22, loud, { delay, side }, 0.35); };
  const drum = (delay = 0, loud = 0.5, deep = 1) => { strike(150 * deep, 42 * deep, 0.42, loud, { delay }, 0.3); rush(0.09, [900, 500, 160], loud * 0.4, 0.7, { delay }); };
  /** Two tiles touch. */
  const tick = (delay = 0) => { strike(1900, 1100, 0.045, 0.16, { delay }); rush(0.025, [5200, 3600, 1800], 0.14, 1, { delay }); };
  const sounds = {
    /** Many cards slide over the table and are knocked into a pile. */
    gather() {
      for (let i = 0; i < 4; i++) rush(0.16, [1700, 4200, 1300], 0.13, 0.8, { delay: i * 0.05, side: (i - 1.5) * 0.2 });
      strike(210, 90, 0.12, 0.26, { delay: 0.4 }); rush(0.05, [2600, 1800, 700], 0.22, 0.8, { delay: 0.4 });
    },
    /** A card that brings a bonus. Each further one of the same trick sounds higher. */
    bonus(step = 0) {
      bell(tone(659, step), 0, 0.5, 0.15); bell(tone(988, step), 0.07, 0.6, 0.13);
      for (let i = 0; i < 4; i++) coin(0.05 + i * 0.05, 1 + i * 0.06 + step * 0.04, i % 2 ? 0.3 : -0.3);
    },
    /** One card is turned over and counted. */
    count(step = 0) { rush(0.07, [2200, 4600, 1800], 0.16, 1); bell(tone(440, step), 0.02, 0.34, 0.13); },
    success() {
      drum(0, 0.34);
      [523, 659, 784, 1047].forEach((hz, i) => { strike(hz, hz * 1.004, 0.5, 0.13, { type: "triangle", delay: i * 0.075, side: i % 2 ? 0.3 : -0.3 }, 0.4); });
      for (const hz of [523, 784, 1047, 1319]) strike(hz, hz, 1.1, 0.065, { type: "triangle", delay: 0.34 }, 0.6);
      for (let i = 0; i < 9; i++) coin(0.3 + i * 0.055, 0.9 + i * 13 % 5 * 0.07, Math.sin(i * 2) * 0.6);
    },
    failure() {
      [392, 370, 349, 311].forEach((hz, i) => strike(hz, hz * (i === 3 ? 0.72 : 0.985), i === 3 ? 0.75 : 0.2, 0.13, { type: "triangle", delay: i * 0.15 }, 0.3));
      strike(320, 52, 0.55, 0.3, { delay: 0.42 }); rush(0.4, [700, 380, 120], 0.24, 0.6, { delay: 0.5 }, 0.3);
    },
    /** One line of a result appears, like a wooden stamp on the table. */
    stamp(step = 0) { strike(190, 70, 0.14, 0.42); strike(760, 300, 0.05, 0.2, { type: "triangle" }); rush(0.05, [3200, 1900, 700], 0.24, 0.8); bell(tone(392, step), 0.03, 0.5, 0.11); },
    total(strong = 0) {
      drum(0, 0.5); drum(0.16, 0.6);
      for (const [i, hz] of (strong ? [262, 392, 523, 659, 784, 1047] : [262, 392, 523, 659]).entries()) strike(hz, hz * 1.002, 1.2, 0.09, { type: "triangle", delay: 0.16 + i * 0.012, side: (i % 2 ? 1 : -1) * 0.3 }, 0.6);
    },
    /** Points change hands. */
    coins() { for (let i = 0; i < 14; i++) coin(i * 0.06, 0.85 + i * 17 % 7 * 0.05, Math.sin(i * 2) * 0.6); bell(1047, 0.1, 0.8, 0.09); bell(1319, 0.2, 0.9, 0.08); },
    /** A card is slammed onto the table. */
    slam() { drum(0, 0.7); strike(95, 34, 0.5, 0.5, {}, 0.5); strike(820, 240, 0.06, 0.26, { type: "triangle" }); rush(0.07, [4200, 2200, 600], 0.42, 0.7); rush(0.5, [420, 260, 120], 0.2, 0.6, { delay: 0.05 }, 0.5); },
    /** The deep sea goes dark and rumbles, something rises through it, and the heaviest card of all comes down. */
    abyss() {
      for (const hz of [31, 46.5, 62]) strike(hz, hz * 1.12, 1.7, 0.2, {}, 0.5);
      for (const hz of [58, 61.5]) strike(hz, hz * 1.5, 1.6, 0.1, { type: "sawtooth" }, 0.6);
      rush(1.5, [90, 380, 110], 0.5, 0.8, {}, 0.5);
      // Air comes up, faster and faster.
      for (let i = 0; i < 10; i++) { const hz = 150 + i * 29 + i * 67 % 90; strike(hz, hz * 1.9, 0.09, 0.09, { delay: 0.12 + 0.6 * Math.sqrt(i / 10), side: Math.sin(i * 2.3) * 0.7 }, 0.5); }
      rush(0.7, [500, 2400, 400], 0.42, 0.6, { delay: 0.66 }, 0.4);
      drum(1.66, 0.9, 0.65); drum(1.78, 0.5, 0.5); strike(62, 26, 1.2, 0.6, { delay: 1.66 }, 0.7); rush(0.09, [5200, 2400, 500], 0.46, 0.7, { delay: 1.66 }); rush(1, [800, 300, 90], 0.34, 0.6, { delay: 1.68 }, 0.7);
      for (const hz of [98, 117, 147]) strike(hz, hz * 0.985, 1.4, 0.09, { type: "sawtooth", delay: 1.7 }, 0.7);
    },
    /** Something breaks through water, and its drops fall back. */
    splash() {
      rush(0.55, [700, 3400, 900], 0.42, 0.6, {}, 0.4); rush(0.3, [300, 1100, 260], 0.34, 0.7);
      for (let i = 0; i < 9; i++) { const hz = 620 + i * 431 % 900; strike(hz, hz * 1.7, 0.07, 0.07, { delay: 0.28 + i * 0.06, side: Math.sin(i * 3) * 0.6 }, 0.4); }
      for (const [i, hz] of [784, 988, 1175, 1568].entries()) strike(hz, hz * 1.002, 0.7, 0.045, { type: "triangle", delay: 0.1 + i * 0.07 }, 0.7);
    },
    /** A flag is shaken out and waved. */
    flag() { for (let i = 0; i < 4; i++) rush(0.13, [500, 1500 + i % 2 * 500, 420], 0.2 - i * 0.03, 0.8, { delay: i * 0.15, side: i % 2 ? 0.2 : -0.2 }); strike(660, 440, 0.5, 0.05, { type: "triangle", delay: 0.1 }, 0.5); },
    /** A net is thrown over somebody and pulled tight. */
    net() { rush(0.28, [500, 2600, 700], 0.3, 0.8); strike(180, 80, 0.16, 0.4, { delay: 0.1 }); for (let i = 0; i < 5; i++) rush(0.04, [2400, 1500, 800], 0.16, 1.4, { delay: 0.2 + i * 0.05 }); },
    /** Three strokes of a blade. */
    claw() { for (let i = 0; i < 3; i++) { rush(0.16, [1800, 6800, 1500], 0.34, 1.2, { delay: i * 0.07, side: (i - 1) * 0.3 }); strike(1500 + i * 260, 420, 0.1, 0.08, { type: "sawtooth", delay: i * 0.07 }, 0.4); } drum(0.16, 0.5, 0.8); },
    /** A whirlpool closes over somebody. */
    swirl() { rush(1, [260, 1500, 180], 0.42, 1.1, {}, 0.5); for (let i = 0; i < 8; i++) strike(900 - i * 70, 420 - i * 20, 0.1, 0.07, { delay: 0.1 + i * 0.09, side: Math.sin(i * 1.6) * 0.7 }, 0.4); },
    /** A siren sings, and then her wave breaks over everybody. */
    siren() {
      for (const [i, hz] of [587, 740, 880, 1109, 988].entries()) for (const part of [1, 2.003]) strike(hz * part, hz * part * (i === 4 ? 0.89 : 1.03), 0.5, part === 1 ? 0.13 : 0.03, { type: "triangle", delay: i * 0.2, side: Math.sin(i * 1.7) * 0.5 }, 0.8);
      for (const hz of [220, 277, 330]) strike(hz, hz * 1.004, 1.3, 0.05, { type: "triangle" }, 0.8);
      rush(0.9, [220, 1500, 900], 0.3, 0.7, { delay: 0.35 }, 0.5); drum(1.15, 0.8, 0.7); rush(1.1, [1000, 3800, 260], 0.55, 0.5, { delay: 1.1 }, 0.6);
      for (let i = 0; i < 8; i++) strike(900 - i * 60, 420 - i * 20, 0.1, 0.06, { delay: 1.25 + i * 0.08, side: Math.sin(i * 1.6) * 0.7 }, 0.4);
    },
    /** Something huge growls below the table and breaks out of the water. */
    kraken() {
      for (const hz of [46, 55, 69]) strike(hz, hz * 1.5, 1.5, 0.16, { type: "sawtooth" }, 0.6);
      rush(1.3, [180, 900, 160], 0.4, 0.7, {}, 0.5); for (let i = 0; i < 6; i++) strike(300 + i * 47 % 200, 120, 0.14, 0.09, { delay: 0.3 + i * 0.13, side: Math.sin(i * 2) * 0.7 }, 0.4);
      drum(1.42, 0.9, 0.7); rush(0.5, [700, 2800, 500], 0.44, 0.6, { delay: 1.4 }, 0.4);
    },
    /** A whale sings, leaps and falls back into the sea. */
    whale() {
      strike(210, 520, 0.9, 0.16, {}, 1); strike(420, 1030, 0.9, 0.05, {}, 1); strike(560, 250, 0.8, 0.13, { delay: 0.62 }, 1);
      rush(0.5, [500, 2600, 700], 0.34, 0.6, { delay: 0.12 }, 0.4); drum(1.46, 0.8, 0.7); rush(1.3, [900, 3600, 300], 0.5, 0.5, { delay: 1.42 }, 0.6);
    },
    /** A whole trick is dragged down. */
    swallow() { rush(1.5, [200, 1300, 120], 0.5, 1, {}, 0.6); for (let i = 0; i < 14; i++) strike(760 - i * 42, 300 - i * 14, 0.12, 0.08, { delay: 0.15 + i * 0.07, side: Math.sin(i * 1.5) * 0.8 }, 0.4); drum(1.15, 0.8, 0.6); strike(70, 30, 1, 0.4, { delay: 1.15 }, 0.6); },
    /** One of the best is called up onto their step, the better the higher. */
    step(high = 0) { drum(0, 0.55); drum(0.12, 0.4, 1.3); for (const [i, hz] of [392, 494, 587].entries()) strike(hz * (high ? 1.26 : 1), hz * (high ? 1.262 : 1.002), 0.7, 0.1, { type: "triangle", delay: 0.06 + i * 0.05, side: (i - 1) * 0.3 }, 0.5); },
    /** The first place: a roll of drums, a fanfare and a chest full of gold, and more of all of it for oneself. */
    crown(own = 0) {
      for (let i = 0; i < 9; i++) drum(i * 0.045, 0.14 + i * 0.03, 1.25);
      const notes = [[392, 0.42], [392, 0.56], [392, 0.7], [523, 0.84], [659, 1.06], [587, 1.24], [784, 1.42]];
      for (const [hz, at] of notes) for (const part of [1, 1.5, 2]) strike(hz * part, hz * part * 1.003, at > 1.4 ? 1.5 : 0.24, 0.12 / part, { type: part === 1 ? "sawtooth" : "triangle", delay: at, side: (part - 1.5) * 0.5 }, 0.5);
      drum(0.84, 0.6); drum(1.42, 0.8, 0.8); for (const hz of [196, 262, 330]) strike(hz, hz * 1.002, 1.6, 0.08, { type: "triangle", delay: 1.42 }, 0.7);
      rush(1.4, [2600, 7200, 3200], 0.12, 0.6, { delay: 1.42 }, 0.5);
      for (let i = 0; i < (own ? 34 : 16); i++) coin(1.45 + i * 0.05, 0.85 + i * 17 % 7 * 0.05, Math.sin(i * 2) * 0.6);
      if (own) for (const [i, hz] of [1047, 1319, 1568, 2093].entries()) bell(hz, 1.9 + i * 0.11, 0.9, 0.08, (i - 1.5) * 0.3);
    },
    slide() { rush(0.3, [600, 1900, 500], 0.1, 0.7); },
  };
  return {
    unlock: synth.unlock, dispose: synth.dispose, synth, bell, coin, drum, tick, ready,
    play(name: keyof typeof sounds, step?: number) { if (ready()) (sounds[name] as (step?: number) => void)(step); },
  };
}
export type TableSound = ReturnType<typeof createTableSound>;

/** Sounds of one table. The browser only lets them be heard after the player has touched the page. */
export function useTableSound(): TableSound {
  const [sound] = useState(createTableSound);
  useEffect(() => {
    const unlock = () => sound.unlock(), follow = () => sound.synth.loud(loudness()), stop = onVolume(follow);
    follow();
    addEventListener("pointerdown", unlock);
    addEventListener("keydown", unlock);
    return () => { stop(); removeEventListener("pointerdown", unlock); removeEventListener("keydown", unlock); sound.dispose(); };
  }, [sound]);
  return sound;
}
