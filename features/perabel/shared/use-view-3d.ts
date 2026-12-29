import { useState, useSyncExternalStore } from "react";

const key = "perabel:3d";
const changed = "perabel:3d-change";
let current: boolean | undefined;
function read() {
  if (current === undefined) {
    // Go had its own switch before every game shared this one.
    try { current = (localStorage.getItem(key) ?? localStorage.getItem("perabel:go-3d")) === "true"; } catch { current = false; }
  }
  return current;
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}

/** Each player chooses their own view for every game; it is never sent to the room. */
export function useView3D() {
  const chosen = useSyncExternalStore(subscribe, read, () => false);
  const [unavailable, setUnavailable] = useState(false);
  return {
    enabled: chosen && !unavailable,
    unavailable,
    markUnavailable: () => setUnavailable(true),
    toggle(next: boolean) {
      current = next;
      try { localStorage.setItem(key, String(next)); } catch { /* Private browsing keeps the choice for this visit. */ }
      window.dispatchEvent(new Event(changed));
    },
  };
}
export type View3D = ReturnType<typeof useView3D>;
