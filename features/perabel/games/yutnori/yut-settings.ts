import { useSyncExternalStore } from "react";
import { shows, type Shows } from "@/features/perabel/games/yutnori/yut-config";

export type YutSettings = {
  /** In per cent. */
  music: number; air: number;
  shows: Shows;
  /** The board shakes a little when a piece is caught. */
  shake: boolean;
  /** Shows are shorter. */
  fast: boolean;
  /** A phone buzzes when the sticks land and when a piece is caught. */
  buzz: boolean;
  /** Less motion, whatever the device asks for. */
  calm: boolean;
};
export const DEFAULTS: YutSettings = { music: 35, air: 35, shows: "fancy", shake: true, fast: false, buzz: true, calm: false };
const key = "perabel:yutnori-settings", listeners = new Set<() => void>(), query = "(prefers-reduced-motion: reduce)";
let settings: YutSettings | undefined;
const share = (value: unknown, other: number) => (typeof value === "number" && value >= 0 && value <= 100 ? value : other), yes = (value: unknown, other: boolean) => (typeof value === "boolean" ? value : other);

/** Whatever was saved, made whole. */
export function settingsFrom(saved: unknown): YutSettings {
  const own = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return { music: share(own.music, DEFAULTS.music), air: share(own.air, DEFAULTS.air), shows: shows.find((each) => each === own.shows) ?? DEFAULTS.shows, shake: yes(own.shake, DEFAULTS.shake), fast: yes(own.fast, DEFAULTS.fast), buzz: yes(own.buzz, DEFAULTS.buzz), calm: yes(own.calm, DEFAULTS.calm) };
}
export function yutSettings(): YutSettings {
  if (!settings) {
    let saved: unknown = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* What is usual is used instead. */ }
    settings = settingsFrom(saved);
  }
  return settings;
}
export function setYutSettings(change: Partial<YutSettings>) {
  settings = { ...yutSettings(), ...change };
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Private browsing keeps it for this visit. */ }
  for (const listener of listeners) listener();
}
export function onYutSettings(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const useYutSettings = () => useSyncExternalStore(onYutSettings, yutSettings, () => DEFAULTS);
function onMotion(listener: () => void) { const media = matchMedia(query); media.addEventListener("change", listener); return () => media.removeEventListener("change", listener); }
/** The player or the system asks for less motion. */
export function useCalm() { const asked = useSyncExternalStore(onMotion, () => matchMedia(query).matches, () => false); return useYutSettings().calm || asked; }
