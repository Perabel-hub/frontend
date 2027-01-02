import type { Play } from "@/features/perabel/games/mahjong/sound/mixer";

/** One sound of a show: when it begins, in seconds of the show, what it is, and how loud, in dB. */
export type Cue = readonly [at: number, name: string, db?: number, how?: Play];
const NOTES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** The number of a tone: `D4` is 62. */
export function note(name: string) { const [, step, sign, high] = /^([A-G])([#b]?)(-?\d)$/.exec(name)!; return NOTES[step] + (sign === "#" ? 1 : sign === "b" ? -1 : 0) + (Number(high) + 1) * 12; }
/** A line of music: tones between spaces, `.` for a rest, `+` between tones that sound together. */
export function line(tool: string, tones: string, from: number, step: number, db = -6, how: Play & { /** How much louder the line becomes until its end, in dB. */ grow?: number } = {}): Cue[] {
  const { grow = 0, ...play } = how, all = tones.trim().split(/\s+/);
  return all.flatMap((tone, i) => tone === "." ? [] : tone.split("+").map((one, k): Cue => [from + i * step + k * 0.018, `${tool}/${note(one)}`, db + grow * i / Math.max(1, all.length - 1), { hall: 0.3, pan: Math.sin(i * 1.9 + k) * 0.25, ...play }]));
}
/** Several tones that begin together. */
export const chord = (tool: string, tones: string, at: number, db = -9, how: Play = {}) => line(tool, tones.trim().split(/\s+/).join("+"), at, 1, db, how);
/** The same sound so many times. */
export const again = (count: number, from: number, gap: number, name: string, db: number, how: (i: number) => Play & { db?: number } = () => ({})): Cue[] => Array.from({ length: count }, (_, i): Cue => { const { db: more = 0, ...play } = how(i); return [from + i * gap, name, db + more, play]; });
