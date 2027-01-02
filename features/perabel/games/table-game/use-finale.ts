import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { clock } from "@/features/perabel/shared/effects/clock";

/**
 * Counts through the show at the end of a game, `waits` being the time before each step.
 * It is -1 during the game and `waits.length` once the show is over, which it always is for a game that had ended before.
 */
export function useFinale({ id, phase }: { id: string; phase: string }, waits: number[]) {
  const still = useReducedMotion(), finished = phase === "finished", last = waits.length;
  const [seen, setSeen] = useState({ id: finished ? id : "", step: finished ? last : 0 });
  const step = seen.id === id ? seen.step : 0, wait = waits[step];
  useEffect(() => {
    if (!finished || step >= last) return;
    // The clock of the shows, so that an administrator can slow the end of a match down as well.
    return clock.after(still ? 0 : wait, () => setSeen({ id, step: still ? last : step + 1 }));
  }, [finished, id, step, last, wait, still]);
  return finished ? step : -1;
}
