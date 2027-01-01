import { useSyncExternalStore } from "react";

const key = "perabel:effects-volume", changed = "perabel:effects-volume-change";
/** Where Petris kept the same setting before all games shared it. */
const former = "perabel:blocks-controls";
/** In per cent. At the usual volume sounds are as loud as they were made. */
export const USUAL_VOLUME = 60;
let volume: number | undefined;
const valid = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 100;

/** How loud the effects of every game are on this device, from 0 to 100. */
export function effectsVolume(): number {
  if (volume === undefined) {
    let saved: unknown;
    try {
      const own = localStorage.getItem(key);
      saved = own === null ? JSON.parse(localStorage.getItem(former) ?? "null")?.volume : Number(own);
    } catch { /* The usual volume is used instead. */ }
    volume = valid(saved) ? saved : USUAL_VOLUME;
  }
  return volume;
}
export function setEffectsVolume(next: number) {
  if (next === volume) return;
  volume = next;
  try { localStorage.setItem(key, String(next)); } catch { /* Private browsing keeps it for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
/** By how much a sound is made louder or softer. */
export const loudness = () => effectsVolume() / USUAL_VOLUME;
export function onVolume(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}
export const useEffectsVolume = () => useSyncExternalStore(onVolume, effectsVolume, () => USUAL_VOLUME);
