import { useSyncExternalStore } from "react";

const key = "perabel:mahjong-ultra", changed = "perabel:mahjong-ultra-change";
let ultra: boolean | undefined;
function read() {
  if (ultra === undefined) { try { ultra = localStorage.getItem(key) === "1"; } catch { ultra = false; } }
  return ultra;
}
function subscribe(listener: () => void) { window.addEventListener(changed, listener); return () => window.removeEventListener(changed, listener); }
/** Whether the films of great hands may take all that a strong graphics card has. Only this device knows of it, and only with the highest quality does it count. */
export const useUltra = () => useSyncExternalStore(subscribe, read, () => false);
export function setUltra(next: boolean) {
  ultra = next;
  try { localStorage.setItem(key, next ? "1" : "0"); } catch { /* Private browsing keeps the choice for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
