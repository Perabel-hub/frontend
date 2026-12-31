import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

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
    const timer = setTimeout(() => setSeen({ id, step: still ? last : step + 1 }), still ? 0 : wait);
    return () => clearTimeout(timer);
  }, [finished, id, step, last, wait, still]);
  return finished ? step : -1;
}
