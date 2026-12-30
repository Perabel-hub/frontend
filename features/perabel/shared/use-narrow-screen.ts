"use client";
import { useSyncExternalStore } from "react";
const query = "(max-width: 900px)";
function subscribe(listener: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
/** Whether the room uses the layout of a phone, with its menu in the header. */
export function useNarrowScreen() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
