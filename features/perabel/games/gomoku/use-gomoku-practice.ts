import { useSyncExternalStore } from "react";

const key = "perabel:gomoku-practice", changed = "perabel:gomoku-practice-change";
let shown: boolean | undefined;
function read() {
  if (shown === undefined) { try { shown = localStorage.getItem(key) === "on"; } catch { shown = false; } }
  return shown;
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}
/** Whether this device marks rows of three and four in practice. It is off until the player turns it on. */
export const useGomokuPractice = () => useSyncExternalStore(subscribe, read, () => false);
export function setGomokuPractice(next: boolean) {
  shown = next;
  try { localStorage.setItem(key, next ? "on" : "off"); } catch { /* Private browsing keeps it for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
