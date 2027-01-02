import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import written from "@/features/perabel/solo/blocks/sound/scores.json";

/** What is known about a song besides its sound. Written by tools/petris-music, never by hand. */
export type Score = {
  bpm: number; bars: number; swing: number; /** How long it is until it begins again */ seconds: number;
  /** Bars at which a game may come in */
  starts: number[];
  /** The notes of every chord from 0 for C to 11 for B, the root first, and which of them is played in each bar */
  chords: number[][]; order: string;
  /** What the game adds: two bars of every drum, the steps at which an instrument answers and its lowest key, and the steps of a low pulse */
  groove: [line: string, loud: number][]; /** How much louder the drums, the answer and the pulse are played, in decibels */ balance: number[]; answer: string; low: number; pulse: string;
};
export const scores = written as unknown as Record<Theme, Score>;

/** Seconds of a bar, and the chord that is heard at some point of the song */
export const barOf = ({ seconds, bars }: Score) => seconds / bars;
export const chordAt = ({ chords, order, bars }: Score, bar: number) => chords[Number.parseInt(order[((bar % bars) + bars) % bars], 36)];
/** Steps of a bar are sixteenths; every second one comes a little late if the song swings. */
export const stepAt = (score: Score, step: number) => (step + (step % 2 ? score.swing : 0)) * barOf(score) / 16;

/** The single sounds of a place lie in one file: every drum twice, the pulse in three keys, each a second long, then the notes of the instrument that answers, two seconds each. */
export const PULSES = [36, 40, 44], NOTES = 7, APART = 3;
export type Cut = { at: number; long: number; rate: number };
export const drumCut = (drum: number, other: boolean): Cut => ({ at: drum * 2 + (other ? 1 : 0), long: .95, rate: 1 });
/** A low root, in whatever octave lies nearest to the recorded keys */
export function pulseCut({ groove }: Score, root: number): Cut {
  const key = 34 + ((root - 34) % 12 + 12) % 12, near = PULSES.reduce((best, each, i) => (Math.abs(each - key) < Math.abs(PULSES[best] - key) ? i : best), 0);
  return { at: groove.length * 2 + near, long: .95, rate: 2 ** ((key - PULSES[near]) / 12) };
}
export function noteCut({ groove, low }: Score, key: number): Cut {
  const near = Math.max(0, Math.min(NOTES - 1, Math.round((key - low) / APART)));
  return { at: groove.length * 2 + PULSES.length + near * 2, long: 1.95, rate: 2 ** ((key - low - near * APART) / 12) };
}
/** The notes of a chord from `low` upwards, so many of them */
export function climb(chord: readonly number[], low: number, many: number) {
  const keys: number[] = [];
  for (let key = low; keys.length < many; key++) if (chord.slice(0, 4).includes(((key % 12) + 12) % 12)) keys.push(key);
  return keys;
}

/** How the game goes, as far as music cares */
export type Mood = { /** How many blocks in a row have cleared something */ combo: number; danger: boolean; /** The goal is near. */ near: boolean };
/** How full the song is played, from 0 to 4, after a series of so many clears */
export const fullness = (combo: number) => (combo >= 10 ? 4 : combo >= 7 ? 3 : combo >= 5 ? 2 : combo >= 3 ? 1 : 0);
