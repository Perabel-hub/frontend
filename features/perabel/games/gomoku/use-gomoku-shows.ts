import { useSyncExternalStore } from "react";

const key = "perabel:gomoku-shows", changed = "perabel:gomoku-shows-change", query = "(prefers-reduced-motion: reduce)";
let full: boolean | undefined;
function read() {
  if (full === undefined) { try { full = localStorage.getItem(key) !== "calm"; } catch { full = true; } }
  return full;
}
function subscribe(listener: () => void) {
  const media = window.matchMedia(query);
  window.addEventListener(changed, listener);
  media.addEventListener("change", listener);
  return () => { window.removeEventListener(changed, listener); media.removeEventListener("change", listener); };
}
/** Whether stones, particles and the show at the end move on this device. */
export const useGomokuShows = () => useSyncExternalStore(subscribe, read, () => false);
/** The same, unless the system asks for less motion. */
export const useGomokuMotion = () => useSyncExternalStore(subscribe, () => read() && !window.matchMedia(query).matches, () => false);
export function setGomokuShows(next: boolean) {
  full = next;
  try { localStorage.setItem(key, next ? "full" : "calm"); } catch { /* Private browsing keeps it for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
