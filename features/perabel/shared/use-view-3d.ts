import { useState, useSyncExternalStore } from "react";
import { isPlace, places, type Place } from "@/features/perabel/games/board/places";

const key = "perabel:3d";
const placeKey = "perabel:3d-place";
const changed = "perabel:3d-change";
let current: boolean | undefined;
let around: Place | undefined;
function read() {
  if (current === undefined) {
    // Go had its own switch before every game shared this one.
    try { current = (localStorage.getItem(key) ?? localStorage.getItem("perabel:go-3d")) === "true"; } catch { current = false; }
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
function save(name: string, value: string) {
  try { localStorage.setItem(name, value); } catch { /* Private browsing keeps the choice for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}

/** Each player chooses their own view and place for every game; they are never sent to the room. */
export function useView3D() {
  const chosen = useSyncExternalStore(subscribe, read, () => false);
  const place = useSyncExternalStore(subscribe, readPlace, () => places[0]);
  const [unavailable, setUnavailable] = useState(false);
  return {
    enabled: chosen && !unavailable,
    unavailable,
    place,
    markUnavailable: () => setUnavailable(true),
    toggle(next: boolean) {
      current = next;
      save(key, String(next));
    },
    moveTo(next: Place) {
      around = next;
      save(placeKey, next);
    },
  };
}
export type View3D = ReturnType<typeof useView3D>;
