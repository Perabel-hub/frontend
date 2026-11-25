"use client";
import { useSyncExternalStore } from "react";
const query = "(pointer: coarse)";
function subscribe(listener: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
// Use the primary input rather than screen width: a narrow PC window still clicks directly.
export function useTouchDevice() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
