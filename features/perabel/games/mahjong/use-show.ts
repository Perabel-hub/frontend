import { useCallback, useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { clock } from "@/features/perabel/shared/effects/clock";

/**
 * Counts through the show at the end of a hand, `waits` being the time before each further step, and lets its viewer go on earlier.
 * It is -1 without a `key`, and `waits.length` once everything has been shown. `from` is asked only when the page is opened while a
 * show is going on, and `calm` is where it begins for a player who wants less motion.
 */
export function useShow(key: string | null, waits: number[], from: () => number, calm: number) {
  const still = useReducedMotion(), [seen, setSeen] = useState(() => ({ key, step: key === null ? 0 : from() }));
  const step = seen.key === key ? seen.step : still ? calm : 0, wait = waits[step];
  useEffect(() => {
    if (key === null || wait === undefined) return;
    return clock.after(wait, () => setSeen({ key, step: step + 1 }));
  }, [key, step, wait]);
  const go = useCallback((to: number) => setSeen({ key, step: to }), [key]);
  return [key === null ? -1 : step, go] as const;
}
