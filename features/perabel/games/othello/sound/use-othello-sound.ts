import { useEffect, useState } from "react";
import { createOthelloSound } from "@/features/perabel/games/othello/sound/othello-sound";
import { loudness, onVolume } from "@/features/perabel/shared/use-effects-volume";

/** The sounds of one match. The browser only allows them once the player has touched the page. */
export function useOthelloSound() {
  const [sound] = useState(createOthelloSound);
  useEffect(() => {
    const follow = () => sound.loud(loudness()), stop = onVolume(follow);
    follow();
    window.addEventListener("pointerdown", sound.unlock);
    window.addEventListener("keydown", sound.unlock);
    // A page that has been touched before, as on the way here from the waiting room, may sound at once.
    if (navigator.userActivation?.hasBeenActive) sound.unlock();
    return () => {
      stop();
      window.removeEventListener("pointerdown", sound.unlock);
      window.removeEventListener("keydown", sound.unlock);
      sound.dispose();
    };
  }, [sound]);
  return sound;
}
