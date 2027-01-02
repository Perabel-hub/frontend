import { useEffect, useState } from "react";
import { onQuoridorSettings } from "@/features/perabel/games/quoridor/quoridor-settings";
import { createQuoridorSound, type QuoridorSound } from "@/features/perabel/games/quoridor/sound/quoridor-sound";
import { onVolume } from "@/features/perabel/shared/use-effects-volume";

/** The match that is heard now, for the settings and for an administrator. */
let current: QuoridorSound | null = null;
export const currentQuoridorSound = () => current;

/** The sounds of one match. The browser only allows them once the player has touched the page. */
export function useQuoridorSound() {
  const [holder] = useState(() => { let made: QuoridorSound | null = null; return { get: () => (made ??= createQuoridorSound()), drop: () => { made?.dispose(); made = null; } }; });
  // One object for the whole match, whatever happens to the sound behind it.
  const [sound] = useState((): QuoridorSound => ({
    unlock: () => holder.get().unlock(), follow: () => holder.get().follow(), play: (...all) => holder.get().play(...all), hush: () => holder.get().hush(), scene: (next) => holder.get().scene(next), mute: (on) => holder.get().mute(on), rest: () => holder.get().rest(), meter: () => holder.get().meter(), get voices() { return holder.get().voices; }, dispose: () => holder.drop(),
  }));
  useEffect(() => {
    current = sound;
    const stops = [onVolume(sound.follow), onQuoridorSettings(sound.follow)];
    window.addEventListener("pointerdown", sound.unlock); window.addEventListener("keydown", sound.unlock); document.addEventListener("visibilitychange", sound.rest);
    // A page that has been touched before, as on the way here from the waiting room, may sound at once.
    if (navigator.userActivation?.hasBeenActive) sound.unlock();
    return () => {
      if (current === sound) current = null;
      for (const stop of stops) stop();
      window.removeEventListener("pointerdown", sound.unlock); window.removeEventListener("keydown", sound.unlock); document.removeEventListener("visibilitychange", sound.rest);
      holder.drop();
    };
  }, [sound, holder]);
  return sound;
}
