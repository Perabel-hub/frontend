import { useEffect, useState } from "react";
import { onYutSettings } from "@/features/perabel/games/yutnori/yut-settings";
import { createYutSound, type YutSound } from "@/features/perabel/games/yutnori/sound/yut-sound";
import { onVolume } from "@/features/perabel/shared/use-effects-volume";

/** The match that is heard now, for the settings and for an administrator. */
let current: YutSound | null = null;
export const currentYutSound = () => current;

/** The sounds of one match. The browser only allows them once the player has touched the page. */
export function useYutSound() {
  const [holder] = useState(() => { let made: YutSound | null = null; return { get: () => (made ??= createYutSound()), drop: () => { made?.dispose(); made = null; } }; });
  // One object for the whole match, whatever happens to the sound behind it.
  const [sound] = useState((): YutSound => ({
    unlock: () => holder.get().unlock(), follow: () => holder.get().follow(), play: (...all) => holder.get().play(...all), hush: (...all) => holder.get().hush(...all), scene: (next) => holder.get().scene(next), buzz: (pattern) => holder.get().buzz(pattern), rest: () => holder.get().rest(), meter: () => holder.get().meter(), get voices() { return holder.get().voices; }, dispose: () => holder.drop(),
  }));
  useEffect(() => {
    current = sound;
    const stops = [onVolume(sound.follow), onYutSettings(sound.follow)];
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
