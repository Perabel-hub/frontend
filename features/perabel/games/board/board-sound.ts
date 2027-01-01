import { useCallback, useEffect, useRef } from "react";
import { createSynth } from "@/features/perabel/shared/effects/synth";
import { loudness, onVolume } from "@/features/perabel/shared/use-effects-volume";

type Synth = ReturnType<typeof createSynth>;
const drum = (synth: Synth, delay: number, strength: number, hz = 150) => {
  synth.strike(hz, hz * 0.36, 0.5, strength, { delay }, 0.5);
  synth.strike(hz * 2.3, hz, 0.09, strength * 0.4, { type: "triangle", delay });
  synth.rush(0.08, [900, 500, 200], strength * 0.35, 0.7, { delay });
};
const gong = (synth: Synth, delay: number, strength: number) => {
  for (const [hz, much, long] of [[98, 1, 3.2], [147, 0.6, 2.7], [211, 0.45, 2.2], [289, 0.3, 1.7], [402, 0.18, 1.2]]) synth.strike(hz, hz * 0.985, long, strength * much, { delay }, 0.8);
  synth.rush(1.1, [300, 1600, 500], strength * 0.25, 0.8, { delay }, 0.6);
};
const bell = (synth: Synth, hz: number, delay: number, strength: number, long = 0.9) => {
  for (const [times, much] of [[1, 1], [2.01, 0.45], [3.02, 0.2]]) synth.strike(hz * times, hz * times * 0.998, long / Math.sqrt(times), strength * much, { delay }, 0.5);
};
/** Janggi is called out with a drum and a gong, chess with bells; counting clicks like stones that are put down. */
const sounds = {
  "janggi-check": (s: Synth) => { drum(s, 0, 0.6); drum(s, 0.17, 0.75, 128); },
  "janggi-answer": (s: Synth) => { s.strike(620, 560, 0.12, 0.28, { type: "triangle" }, 0.4); s.strike(830, 760, 0.16, 0.3, { type: "triangle", delay: 0.13 }, 0.4); drum(s, 0.13, 0.35, 170); },
  "janggi-mate": (s: Synth) => { [0, 0.22, 0.38, 0.5].forEach((at, k) => drum(s, at, 0.45 + k * 0.1, 150 - k * 8)); gong(s, 0.68, 0.4); },
  "chess-check": (s: Synth) => { bell(s, 587, 0, 0.24); bell(s, 880, 0.12, 0.28); s.strike(110, 70, 0.35, 0.4); },
  "chess-mate": (s: Synth) => { [440, 415, 349].forEach((hz, k) => bell(s, hz, k * 0.17, 0.24)); for (const hz of [73, 147, 175, 220]) bell(s, hz, 0.56, 0.22, 2.8); drum(s, 0.56, 0.7, 120); },
  "chess-capture": (s: Synth) => { drum(s, 0, 0.7, 120); for (const hz of [147, 220, 294, 370]) bell(s, hz, 0.12, 0.18, 2.2); },
  reason: (s: Synth) => { s.rush(0.26, [500, 2600, 900], 0.16, 1.1); s.strike(190, 90, 0.2, 0.3, { delay: 0.1 }); },
  cross: (s: Synth) => { s.strike(340, 150, 0.12, 0.24, { type: "triangle" }); s.rush(0.06, [1800, 1100, 600], 0.14, 0.9); },
  sweep: (s: Synth) => { s.rush(0.5, [400, 1400, 700], 0.12, 0.8); [0.3, 0.42, 0.5].forEach(delay => s.strike(1500, 1300, 0.05, 0.1, { delay })); },
  stone: (s: Synth) => { s.strike(1480, 1300, 0.05, 0.11); s.strike(580, 520, 0.08, 0.1); },
  add: (s: Synth) => { bell(s, 659, 0, 0.16, 0.5); },
  lead: (s: Synth) => { drum(s, 0, 0.5, 130); bell(s, 523, 0.05, 0.2); },
  winner: (s: Synth) => { [523, 659, 784, 1047].forEach((hz, k) => bell(s, hz, k * 0.1, 0.2, 1.6)); gong(s, 0.3, 0.22); },
};
export type BoardSound = keyof typeof sounds;

/** Plays the sounds of the calls. The browser only allows them once the player has touched the page. */
export function useBoardSound() {
  const synth = useRef<Synth | null>(null);
  useEffect(() => {
    const own = synth.current = createSynth(), unlock = () => own.unlock(), follow = () => own.loud(loudness()), stop = onVolume(follow);
    follow();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      stop();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      own.dispose();
      synth.current = null;
    };
  }, []);
  /** Plays them after so many milliseconds, and returns how to call off what has not started yet. */
  return useCallback((plan: [sound: BoardSound, after: number][]) => {
    const timers = plan.map(([sound, after]) => setTimeout(() => { if (synth.current?.now != null && !document.hidden) sounds[sound](synth.current); }, after));
    return () => timers.forEach(clearTimeout);
  }, []);
}
