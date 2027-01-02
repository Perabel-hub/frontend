import { useEffect, useState, useSyncExternalStore } from "react";
import { AMBIENCES, type AmbienceName } from "@/features/perabel/games/go/sound/go-ambience";
import { createGoSound } from "@/features/perabel/games/go/sound/go-sound";
import { loudness, onVolume } from "@/features/perabel/shared/use-effects-volume";

const key = "perabel:go-ambience", listeners = new Set<() => void>();
let chosen: AmbienceName | undefined;
/** Which air is heard under a match on this device. Without a choice there is none. */
export function ambience(): AmbienceName {
  if (chosen === undefined) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* Silence is used instead. */ }
    chosen = AMBIENCES.find((name) => name === saved) ?? "off";
  }
  return chosen;
}
export function setAmbience(next: AmbienceName) {
  chosen = next;
  try { localStorage.setItem(key, next); } catch { /* Private browsing keeps it for this visit. */ }
  for (const listener of listeners) listener();
}
const onAmbience = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useAmbience = () => useSyncExternalStore(onAmbience, ambience, () => "off" as const);

/** The sounds of one match. The browser only allows them once the player has touched the page. */
export function useGoSound() {
  const [sound] = useState(createGoSound);
  useEffect(() => {
    const follow = () => sound.loud(loudness()), air = () => sound.ambience(ambience()), stops = [onVolume(follow), onAmbience(air)];
    follow(); air();
    window.addEventListener("pointerdown", sound.unlock);
    window.addEventListener("keydown", sound.unlock);
    document.addEventListener("visibilitychange", sound.rest);
    // A page that has been touched before, as on the way here from the waiting room, may sound at once.
    if (navigator.userActivation?.hasBeenActive) sound.unlock();
    return () => {
      for (const stop of stops) stop();
      window.removeEventListener("pointerdown", sound.unlock);
      window.removeEventListener("keydown", sound.unlock);
      document.removeEventListener("visibilitychange", sound.rest);
      sound.dispose();
    };
  }, [sound]);
  return sound;
}
