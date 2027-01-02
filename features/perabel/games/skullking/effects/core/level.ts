import type { Graphics } from "@/features/perabel/games/table/graphics";

/** What a device can show. The first is only reached by one that draws the second with ease. */
export const tiers = ["low", "medium", "high", "ultra"] as const;
export type Tier = (typeof tiers)[number];
/** How many particles may fly, and which part of the full number a show sends. */
export const BUDGET: Record<Tier, { most: number; part: number; bodies: number }> = {
  low: { most: 260, part: 0.3, bodies: 24 }, medium: { most: 400, part: 0.5, bodies: 48 }, high: { most: 700, part: 0.75, bodies: 90 }, ultra: { most: 1500, part: 1.15, bodies: 130 },
};
export type Level = {
  readonly tier: Tier;
  /** The picture is finished in a last pass, which can bend it and lets light shine beyond its edges. */
  post: boolean;
  /** How many of these fly here, at least so many. */
  much: (full: number, least?: number) => number;
  /** Takes the time between two pictures that followed each other at once. */
  note: (gap: number) => void;
};
const SAMPLES = 24, SLOW_MS = 26, EASY_MS = 11, LEAST = 0.4;
/** What has been learned about the device stays for the whole visit. */
let crowd = 1, strong = false, forced: Tier | null = null;
/** An administrator who looks at the shows may choose the level. */
export const forceTier = (tier: Tier | null) => { forced = tier; };

export function createLevel(graphics: Pick<Graphics, "colorGrade" | "lens">, compact: boolean): Level {
  const usual: Tier = !graphics.colorGrade ? "low" : compact || !graphics.lens ? "medium" : "high";
  let slow = 0, easy = 0, seen = 0;
  const tier = () => forced ?? (usual === "high" && strong && crowd === 1 ? "ultra" : usual);
  return {
    get tier() { return tier(); },
    post: graphics.colorGrade,
    much: (full, least = 1) => Math.max(least, Math.round(full * BUDGET[tier()].part * crowd)),
    note(gap) {
      if (gap > 250 || gap <= 0) return;
      seen++;
      if (gap > SLOW_MS) slow++; else if (gap < EASY_MS) easy++;
      if (seen < SAMPLES) return;
      if (slow > SAMPLES / 2) { crowd = Math.max(LEAST, crowd * 0.8); strong = false; } else if (easy > SAMPLES * 0.8) strong = true;
      seen = slow = easy = 0;
    },
  };
}
