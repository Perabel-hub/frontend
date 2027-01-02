import { useSyncExternalStore } from "react";
import { isBetter, modes, type Mode } from "@/features/perabel/solo/blocks/block-engine";

/** The fewest seconds of each race, and the most points of every other mode. */
export type Bests = Partial<Record<Mode, number>>;
/** Records from before the modes had their names of today are kept under the old ones. */
const old: Partial<Record<Mode, string>> = { marathon: "", sprint40: "-sprint", sprint100: "-marathon", dig: "-rising" };
const keyOf = (mode: Mode) => `perabel:blocks-best${old[mode] ?? `-${mode}`}`;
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
/** Whether this would be a record over an earlier one. The first game of a mode is none. */
export const beatsBest = (mode: Mode, made: number) => { const best = read()[mode]; return best !== undefined && isBetter(mode, made, best); };
export function saveBlockBest(mode: Mode, made: number) {
  if (!isBetter(mode, made, read()[mode])) return;
  bests = { ...read(), [mode]: made };
  try { localStorage.setItem(keyOf(mode), String(made)); } catch { /* Private browsing keeps it for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
