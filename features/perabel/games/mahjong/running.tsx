"use client";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { clock } from "@/features/perabel/shared/effects/clock";

/** A number that runs up or down to its new value. */
export function Running({ from, to }: { from: number; to: number }) {
  const still = useReducedMotion(), [shown, setShown] = useState(from);
  useEffect(() => {
    if (still) return;
    let frame = 0, start = 0;
    const run = (stamp: number) => {
      const at = clock.stamp(stamp); start ||= at;
      const k = Math.min(1, (at - start) / 1100);
      setShown(Math.round((from + (to - from) * (1 - (1 - k) ** 3)) / 100) * 100);
      if (k < 1) frame = requestAnimationFrame(run); else setShown(to);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [from, to, still]);
  return <>{(still ? to : shown).toLocaleString()}</>;
}
