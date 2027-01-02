import { useSyncExternalStore } from "react";
import { shows, type Shows } from "@/features/perabel/games/janggi/janggi-config";

export type JanggiSettings = {
  /** In per cent. */
  music: number; air: number;
  shows: Shows;
  /** The board shakes a little at a heavy capture. */
  shake: boolean;
  /** Shows are shorter. */
  fast: boolean;
  /** An attack on the king is shown over the board. */
  check: boolean;
};
export const DEFAULTS: JanggiSettings = { music: 35, air: 35, shows: "fancy", shake: true, fast: false, check: true };
const key = "perabel:janggi-settings", listeners = new Set<() => void>(), query = "(prefers-reduced-motion: reduce)";
let settings: JanggiSettings | undefined;
const share = (value: unknown, other: number) => (typeof value === "number" && value >= 0 && value <= 100 ? value : other), yes = (value: unknown, other: boolean) => (typeof value === "boolean" ? value : other);

/** Whatever was saved, made whole. */
export function settingsFrom(saved: unknown): JanggiSettings {
  const own = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return { music: share(own.music, DEFAULTS.music), air: share(own.air, DEFAULTS.air), shows: shows.find((each) => each === own.shows) ?? DEFAULTS.shows, shake: yes(own.shake, DEFAULTS.shake), fast: yes(own.fast, DEFAULTS.fast), check: yes(own.check, DEFAULTS.check) };
}
export function janggiSettings(): JanggiSettings {
  if (!settings) {
    let saved: unknown = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* What is usual is used instead. */ }
    settings = settingsFrom(saved);
  }
  return settings;
}
export function setJanggiSettings(change: Partial<JanggiSettings>) {
  settings = { ...janggiSettings(), ...change };
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Private browsing keeps it for this visit. */ }
  for (const listener of listeners) listener();
}
export function onJanggiSettings(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const useJanggiSettings = () => useSyncExternalStore(onJanggiSettings, janggiSettings, () => DEFAULTS);
function onMotion(listener: () => void) { const media = matchMedia(query); media.addEventListener("change", listener); return () => media.removeEventListener("change", listener); }
/** The system asks for less motion. */
export const useCalm = () => useSyncExternalStore(onMotion, () => matchMedia(query).matches, () => false);
