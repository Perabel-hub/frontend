/** All times of Reversi in milliseconds. The board, the count on its rim, the sound and the end of a match follow the same ones. */

/** A disc falls the last bit onto its square and comes to rest; its shade is gone a little later. */
export const placeTiming = { fall: 70, rest: 130, shade: 230 };
/** The discs beside the new one leave at `first`, each next distance `step` later. One turn takes `one`, and light passes over the disc that has just come down. */
export const flipTiming = { first: 80, step: 28, one: 160, gleam: 80 };
/** How long the edge of a corner square is lit. */
export const cornerTiming = 420;
/** How long the place of the turn says that a player was passed over. */
export const passTiming = 2000;
/** What is left of the last move before the count is told, and how long the count is looked at before the result. */
export const endTiming = { told: 900, resigned: 700 };

/** When the discs at this distance, 1 being beside the new one, begin to turn. */
export const flipAt = (ring: number) => flipTiming.first + (ring - 1) * flipTiming.step;
/** When they lie still again. */
export const downAt = (ring: number) => flipAt(ring) + flipTiming.one;
/** How long a move is shown that turns discs up to this distance. */
export const moveLength = (ring: number) => (ring ? downAt(ring) + flipTiming.gleam : placeTiming.shade);

/** So close together discs are heard as one. */
const APART = 55;
/** Puts the discs that come down into a few short strokes. `counts` says how many there are at each distance, beginning with 1. */
export function strokes(counts: readonly number[]): { at: number; count: number }[] {
  const heard: { at: number; count: number }[] = [];
  counts.forEach((count, k) => {
    const at = downAt(k + 1), last = heard.at(-1);
    if (!count) return;
    if (last && at - last.at < APART) last.count += count; else heard.push({ at, count });
  });
  return heard;
}
/** How loud each stroke is beside a disc that is put down. However many discs there are, all strokes together stay below it. */
export function strokeLoudness(all: readonly { count: number }[]): number[] {
  return all.map(({ count }, k) => (0.46 + 0.05 * Math.min(4, count - 1)) / Math.sqrt(all.length) * 0.94 ** k);
}
