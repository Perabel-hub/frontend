import { useSyncExternalStore } from "react";
import { PACES, type Pace } from "@/features/perabel/games/mahjong/timeline";

const key = "perabel:mahjong-pace", changed = "perabel:mahjong-pace-change";
let pace: Pace | undefined;
function read() {
  if (!pace) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* The usual pace is used instead. */ }
    pace = PACES.find((one) => one === saved) ?? "normal";
  }
  return pace;
}
function subscribe(listener: () => void) { window.addEventListener(changed, listener); return () => window.removeEventListener(changed, listener); }
/** How fast this player wants to see the shows. It is never sent to the room, so nobody else sees less because of it. */
export const usePace = () => useSyncExternalStore(subscribe, read, () => "normal" as const);
export function setPace(next: Pace) {
  pace = next;
  try { localStorage.setItem(key, next); } catch { /* Private browsing keeps the choice for this visit. */ }
  window.dispatchEvent(new Event(changed));
}
