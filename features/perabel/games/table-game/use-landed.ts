import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/** How long a throw is watched before its result is shown. No throw in 3D takes longer. */
const WATCH_MS = 2100;

/** False while the dice or sticks of this throw are still tumbling, so that nothing gives the result away. */
export function useLanded(roll: number) {
  const still = useReducedMotion(), [landed, setLanded] = useState(roll);
  useEffect(() => {
    if (roll === landed) return;
    const timer = setTimeout(() => setLanded(roll), still ? 0 : WATCH_MS);
    return () => clearTimeout(timer);
  }, [roll, landed, still]);
  return landed === roll;
}
