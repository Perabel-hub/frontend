import { useSyncExternalStore } from "react";
import { shows, type Shows } from "@/features/perabel/games/quoridor/quoridor-config";

/** In per cent. The moves themselves follow the effects volume of the whole site. */
export type QuoridorSettings = { /** Choosing, turning and the sign of one's own turn. */ hands: number; victory: number; /** The quiet of the room. */ air: number; shows: Shows };
export const DEFAULTS: QuoridorSettings = { hands: 60, victory: 60, air: 35, shows: "fancy" };
const key = "perabel:quoridor-settings", listeners = new Set<() => void>(), query = "(prefers-reduced-motion: reduce)";
let settings: QuoridorSettings | undefined;
const share = (value: unknown, other: number) => (typeof value === "number" && value >= 0 && value <= 100 ? value : other);

/** Whatever was saved, made whole. */
export function settingsFrom(saved: unknown): QuoridorSettings {
  const own = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return { hands: share(own.hands, DEFAULTS.hands), victory: share(own.victory, DEFAULTS.victory), air: share(own.air, DEFAULTS.air), shows: shows.find((each) => each === own.shows) ?? DEFAULTS.shows };
}
export function quoridorSettings(): QuoridorSettings {
  if (!settings) {
    let saved: unknown = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* What is usual is used instead. */ }
    settings = settingsFrom(saved);
  }
  return settings;
}
export function setQuoridorSettings(change: Partial<QuoridorSettings>) {
  settings = { ...quoridorSettings(), ...change };
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Private browsing keeps it for this visit. */ }
  for (const listener of listeners) listener();
}
export function onQuoridorSettings(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const useQuoridorSettings = () => useSyncExternalStore(onQuoridorSettings, quoridorSettings, () => DEFAULTS);
function onMotion(listener: () => void) { const media = matchMedia(query); media.addEventListener("change", listener); return () => media.removeEventListener("change", listener); }
/** The system asks for less motion. */
export const useCalm = () => useSyncExternalStore(onMotion, () => matchMedia(query).matches, () => false);
