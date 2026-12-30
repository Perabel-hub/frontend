import { useState, useSyncExternalStore } from "react";
import { isQuality, usualQuality, type Quality } from "@/features/perabel/games/table/graphics";
import { isPlace, places, type Place } from "@/features/perabel/games/table/places";

const key = "perabel:view-3d";
/** Where the choice was kept while every game still started flat. */
const oldKeys = ["perabel:3d", "perabel:go-3d"];
const placeKey = "perabel:3d-place";
const qualityKey = "perabel:3d-quality";
const brightKey = "perabel:brightness";
const changed = "perabel:3d-change";
let current: boolean | null | undefined;
let around: Place | undefined;
let detail: Quality | undefined;
let light: number | undefined;
/** How bright the table may be made, in per cent of the picture itself. */
export const brightness = { least: 40, most: 115, usual: 100 };
const range = brightness.most - brightness.least;
/** Players see this range as 0 to 100 per cent. The saved value stays the real one. */
export const shownBrightness = (bright: number) => Math.round((bright - brightness.least) / range * 100);
export const realBrightness = (shown: number) => brightness.least + shown / 100 * range;
function read() {
  if (current === undefined) {
    let saved: string | null = null;
    try {
      // Turning 3D off back then does not keep a game from starting the way it does now.
      saved = localStorage.getItem(key) ?? (oldKeys.some(old => localStorage.getItem(old) === "true") ? "true" : null);
    } catch { /* The usual view of the game is used instead. */ }
    current = saved === null ? null : saved === "true";
  }
  return current;
}
function readPlace() {
  if (around === undefined) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(placeKey); } catch { /* The first place is used instead. */ }
    around = isPlace(saved) ? saved : places[0];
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

/** Each player chooses their own view and place for every game; they are never sent to the room.
 *  Games are played in 3D by players who have not chosen yet. */
export function useView3D() {
  const chosen = useSyncExternalStore(subscribe, () => read() ?? true, () => false);
  const place = useSyncExternalStore(subscribe, readPlace, () => places[0]);
  const quality = useSyncExternalStore(subscribe, readQuality, () => "high" as const);
  const bright = useSyncExternalStore(subscribe, readBrightness, () => brightness.usual);
  const [unavailable, setUnavailable] = useState(false);
  return {
    enabled: chosen && !unavailable,
    unavailable,
    place,
    quality,
    bright,
    markUnavailable: () => setUnavailable(true),
    toggle(next: boolean) {
      current = next;
      save(key, String(next));
    },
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
