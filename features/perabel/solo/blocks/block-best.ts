import { useSyncExternalStore } from "react";
import { isBetter, modes, type Mode } from "@/features/perabel/solo/blocks/block-engine";

/** The best points of the endless mode, and the fewest seconds of each race. */
export type Bests = Partial<Record<Mode, number>>;
const keyOf = (mode: Mode) => mode === "classic" ? "perabel:blocks-best" : `perabel:blocks-best-${mode}`;
const changed = "perabel:blocks-best-change", none: Bests = {};
let bests: Bests | undefined;
function read() {
  if (!bests) {
    bests = {};
    for (const mode of Object.keys(modes) as Mode[]) {
      try {
        const kept = Number(localStorage.getItem(keyOf(mode)));
        if (kept > 0) bests[mode] = kept;
      } catch { /* Without storage every visit starts afresh. */ }
    }
  }
  return bests;
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}
/** The best results are kept on this device only. */
export const useBlockBests = () => useSyncExternalStore(subscribe, read, () => none);
export function saveBlockBest(mode: Mode, made: number) {
  if (!isBetter(mode, made, read()[mode])) return;
  bests = { ...read(), [mode]: made };
  try { localStorage.setItem(keyOf(mode), String(made)); } catch { /* Private browsing keeps it for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
