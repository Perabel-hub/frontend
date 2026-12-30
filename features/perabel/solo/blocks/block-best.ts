import { useSyncExternalStore } from "react";

const key = "perabel:blocks-best";
const changed = "perabel:blocks-best-change";
let best: number | undefined;
function read() {
  if (best === undefined) {
    try { best = Math.max(0, Number(localStorage.getItem(key)) || 0); } catch { best = 0; }
  }
  return best;
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}
/** The best score is kept on this device only. */
export const useBlockBest = () => useSyncExternalStore(subscribe, read, () => 0);
export function saveBlockBest(score: number) {
  if (score <= read()) return;
  best = score;
  try { localStorage.setItem(key, String(score)); } catch { /* Private browsing keeps the score for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
