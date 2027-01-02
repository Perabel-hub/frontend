import { useSyncExternalStore } from "react";
import { effectsVolume, onVolume, USUAL_VOLUME } from "@/features/perabel/shared/use-effects-volume";

/** Whose names the announcer calls out. */
export const LINES = ["all", "special", "none"] as const;
export type SoundSettings = {
  /** Over everything in Skull King, in per cent. */
  master: number;
  /** In per cent, or null as long as the player has not chosen one: then it goes with the effects, as it always did. */
  voice: number | null;
  alert: number | null;
  lines: (typeof LINES)[number];
  /** Softer blows, less of the deep and the shrill, a smaller room and fewer ornaments. */
  calm: boolean;
};
export const DEFAULTS: SoundSettings = { master: 100, voice: null, alert: null, lines: "special", calm: false };
const key = "perabel:skullking-sound", listeners = new Set<() => void>();
let settings: SoundSettings | undefined;

const share = (value: unknown, other: number | null) => typeof value === "number" && value >= 0 && value <= 100 ? value : other;
/** Whatever was saved, made whole. */
export function settingsFrom(saved: unknown): SoundSettings {
  const own = (typeof saved === "object" && saved !== null ? saved : {}) as Record<string, unknown>;
  return { master: share(own.master, DEFAULTS.master)!, voice: share(own.voice, null), alert: share(own.alert, null), lines: LINES.find((each) => each === own.lines) ?? DEFAULTS.lines, calm: own.calm === true };
}
export function soundSettings(): SoundSettings {
  if (!settings) {
    let saved: unknown = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* What is usual is used instead. */ }
    settings = settingsFrom(saved);
  }
  return settings;
}
export function setSoundSettings(change: Partial<SoundSettings>) {
  settings = { ...soundSettings(), ...change };
  try { localStorage.setItem(key, JSON.stringify(settings)); } catch { /* Private browsing keeps it for this visit. */ }
  for (const listener of listeners) listener();
}
export function onSettings(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const useSoundSettings = () => useSyncExternalStore(onSettings, soundSettings, () => DEFAULTS);

/** How loud each kind of sound is made. At the usual volume all of them are as loud as they were mixed. */
export function strengths({ master, voice, alert } = soundSettings(), effects = effectsVolume()) {
  const all = master / 100 / USUAL_VOLUME;
  return { effects: effects * all, voice: (voice ?? effects) * all, alert: (alert ?? effects) * all };
}
/** Hears of every change that makes something louder or softer. */
export function onStrengths(listener: () => void) {
  const stops = [onSettings(listener), onVolume(listener)];
  return () => { for (const stop of stops) stop(); };
}
