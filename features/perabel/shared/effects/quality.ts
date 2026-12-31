export type PaceOptions = {
  /** The pace that is wanted, and the one at which something has to give, in milliseconds. */
  wanted: number; slow: number;
  /** The most and the fewest pixels of a picture. */
  most: number; least: number;
  /** Leaves out one more effect. Returns false when nothing is left. */
  spare: () => boolean;
  /** The number of pixels has changed. */
  onPixels: () => void;
};
/** Keeps the pace of a device: first costly effects go, then small things that fly, and only then pixels. */
export function createPace({ wanted, slow, most, least, spare, onPixels }: PaceOptions) {
  const SAMPLES = 24, REST = 8;
  let gaps: number[] = [], skip = REST, pixels = most, crowd = 1;
  return {
    get pixels() { return pixels; },
    /** How many of the small things that fly the device can take, from 0 to 1. */
    get crowd() { return crowd; },
    /** The next pictures say nothing about the device. */
    rest() { skip = REST; },
    /** Takes the time between two pictures that followed each other at once, and the pixels of the last one. */
    note(gap: number, drawn: number) {
      if (skip > 0) { skip--; return; }
      gaps.push(gap);
      if (gaps.length < SAMPLES) return;
      const usual = gaps.sort((a, b) => a - b)[SAMPLES >> 1];
      gaps = [];
      if (usual < slow) return;
      crowd = Math.max(.35, crowd * .75);
      if (!spare() && pixels > least) {
        // Worked out at once, because every change of size costs a moment itself.
        pixels = Math.max(least, Math.min(pixels, drawn) * Math.min(.8, Math.max(.3, wanted / usual)));
        onPixels();
      }
      skip = REST;
    },
  };
}
