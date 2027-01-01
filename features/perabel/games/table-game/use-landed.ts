import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/** How long a throw is watched before its result is shown. No throw in 3D takes longer: sticks, and dice that are hurled into a tray. */
const WATCH_MS = 2100;
export const HURL_MS = 2700;

/** False while the dice or sticks of this throw are still tumbling, so that nothing gives the result away. */
export function useLanded(roll: number, watch = WATCH_MS) {
  const still = useReducedMotion(), [landed, setLanded] = useState(roll);
  useEffect(() => {
    if (roll === landed) return;
    const timer = setTimeout(() => setLanded(roll), still ? 0 : watch);
    return () => clearTimeout(timer);
  }, [roll, landed, still, watch]);
  return landed === roll;
}
