import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** How long a place stays as lively as it is after the last good move, in seconds, and how long it then takes to lose most of it. */
const KEEP = 7, FADE = 34;
const gains = [0, .05, .1, .17, .28];

/** How much a place has woken up: it grows with every cleared row and more with a series, never beyond 1, and sinks slowly. One bad move takes nothing away. */
export function createHeat() {
  let much = 0, shown = 0, calm = 0;
  return {
    /** What the place shows now, from 0 to 1. It follows what was won without a jump. */
    get at() { return shown; },
    feel({ kind, rows, combo }: Pick<Moment, "kind" | "rows" | "combo">) {
      const won = kind === "perfect" ? .5 : kind === "goal" || kind === "record" ? .4 : kind === "clear" ? gains[Math.min(4, rows)] + Math.min(.16, Math.max(0, combo - 1) * .035) : 0;
      if (won) { much = Math.min(1, much + won); calm = 0; }
      // After its end a game leaves only a trace.
      if (kind === "over") { much *= .35; calm = KEEP; }
    },
    /** Returns whether it still changes. */
    step(seconds: number) {
      calm += seconds;
      if (calm > KEEP) much *= Math.exp(-seconds / (FADE / 2));
      if (much < .004) much = 0;
      shown += (much - shown) * (1 - Math.exp(-seconds * (much > shown ? 1.6 : .9)));
      if (Math.abs(much - shown) < .002) shown = much;
    },
    clear() { much = calm = 0; },
  };
}
export type Heat = ReturnType<typeof createHeat>;
