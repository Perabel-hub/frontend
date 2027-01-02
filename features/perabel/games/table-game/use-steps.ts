import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { clock } from "@/features/perabel/shared/effects/clock";

/**
 * Counts through a show that takes place while the table waits, `waits` being the time before each further step.
 * It is -1 without a `key`, and `waits.length` once everything has been shown. A show that was already going on when the page
 * was opened, and any show for a player who wants less motion, begins at `from`, which is its end unless something else is said.
 */
export function useSteps(key: string | null, waits: number[], from = waits.length) {
  const still = useReducedMotion(), [seen, setSeen] = useState({ key, step: key === null ? 0 : from });
  const step = seen.key === key ? seen.step : still ? from : 0, wait = waits[step];
  useEffect(() => {
    if (key === null || wait === undefined) return;
    return clock.after(wait, () => setSeen({ key, step: step + 1 }));
  }, [key, step, wait]);
  return key === null ? -1 : step;
}
