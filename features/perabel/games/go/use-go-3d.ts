import { useState, useSyncExternalStore } from "react";

const key = "perabel:go-3d";
const changed = "perabel:go-3d-change";
let current: boolean | undefined;
function read() {
  if (current === undefined) {
    try { current = localStorage.getItem(key) === "true"; } catch { current = false; }
  }
  return current;
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  return () => window.removeEventListener(changed, listener);
}

/** Each player chooses their own view; it is never sent to the room. */
export function useGo3D() {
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
