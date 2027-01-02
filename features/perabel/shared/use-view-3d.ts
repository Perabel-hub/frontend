import { useState, useSyncExternalStore } from "react";
import { isQuality, usualQuality, type Quality } from "@/features/perabel/games/table/graphics";
import { isPlace, places, type Place } from "@/features/perabel/games/table/places";

const placeKey = "perabel:3d-place";
const qualityKey = "perabel:3d-quality";
const brightKey = "perabel:brightness";
const changed = "perabel:3d-change";
let around: Place | "" | undefined;
let detail: Quality | undefined;
let light: number | undefined;
/** How bright the table may be made, in per cent of the picture itself. */
export const brightness = { least: 40, most: 115, usual: 100 };
const range = brightness.most - brightness.least;
/** Players see this range as 0 to 100 per cent. The saved value stays the real one. */
export const shownBrightness = (bright: number) => Math.round((bright - brightness.least) / range * 100);
export const realBrightness = (shown: number) => brightness.least + shown / 100 * range;
/** Empty for a player who has never chosen a place. */
function readPlace(): Place | "" {
  if (around === undefined) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(placeKey); } catch { /* The first place is used instead. */ }
    around = isPlace(saved) ? saved : "";
  }
  return around;
}
function readQuality() {
  if (detail === undefined) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(qualityKey); } catch { /* The usual level for this device is used instead. */ }
    detail = isQuality(saved) ? saved : usualQuality(matchMedia("(max-width: 760px), (pointer: coarse)").matches);
  }
  return detail;
}
function readBrightness() {
  if (light === undefined) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(brightKey); } catch { /* The usual brightness is used instead. */ }
    const value = Number(saved ?? NaN);
    light = value >= brightness.least && value <= brightness.most ? value : brightness.usual;
  }
  return light;
}
function save(name: string, value: string) {
  try { localStorage.setItem(name, value); } catch { /* Private browsing keeps the choice for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}

/** Each player chooses their own place, graphics and brightness for every game; they are never sent to the room. `usual` is the place of a game for whoever has not chosen one. */
export function useView3D(usual: Place = places[0]) {
  const place = useSyncExternalStore(subscribe, readPlace, () => usual) || usual;
  const quality = useSyncExternalStore(subscribe, readQuality, () => "high" as const);
  const bright = useSyncExternalStore(subscribe, readBrightness, () => brightness.usual);
  const [unavailable, setUnavailable] = useState(false);
  return {
    /** True once the device has turned out to be unable to draw in 3D. */
    unavailable,
    place,
    quality,
    bright,
    markUnavailable: () => setUnavailable(true),
    moveTo(next: Place) {
      around = next;
      save(placeKey, next);
    },
    draw(next: Quality) {
      detail = next;
      save(qualityKey, next);
    },
    shine(next: number) {
      light = next;
      save(brightKey, String(next));
    },
  };
}
export type View3D = ReturnType<typeof useView3D>;
