import { useSyncExternalStore } from "react";

/** Where the 3D machine stands. */
export const themes = ["arcade", "sea"] as const;
export type Theme = (typeof themes)[number];
export const themeNames: Record<Theme, string> = { arcade: "오락실", sea: "바다" };
const key = "perabel:blocks-theme", changed = "perabel:blocks-theme-change";
let current: Theme | undefined;
function read(): Theme {
  if (!current) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* The first theme is used instead. */ }
    current = themes.find(theme => theme === saved) ?? themes[0];
  }
  return current;
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}
/** The choice stays on this device. */
export const useBlockTheme = () => useSyncExternalStore(subscribe, read, () => themes[0]);
export function saveBlockTheme(next: Theme) {
  current = next;
  try { localStorage.setItem(key, next); } catch { /* Private browsing keeps the choice for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
