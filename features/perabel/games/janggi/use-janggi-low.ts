import { useEffect, useState } from "react";
import type { BoardView } from "@/features/perabel/shared/types";

/** From this many seconds on the table tells that little time is left. */
export const LOW_SECONDS = 10;
/** Whether hardly any time is left for this turn. It changes once for each turn and never counts the seconds. */
export function useJanggiLow(game: BoardView, running: boolean) {
  const [low, setLow] = useState("");
  const key = `${game.id}/${game.moves.length}/${game.endsAt ?? 0}`;
  useEffect(() => {
    if (!running || game.phase !== "playing" || !game.endsAt || !game.turnSeconds || game.pausedAt) return;
    // The clock of the server decides; this only translates it to the clock of the device.
    const ahead = game.serverNow === undefined ? 0 : game.serverNow - Date.now();
    const timer = setTimeout(() => setLow(key), Math.max(0, game.endsAt - ahead - Date.now() - LOW_SECONDS * 1000));
    return () => clearTimeout(timer);
  }, [key, running, game.phase, game.endsAt, game.turnSeconds, game.pausedAt, game.serverNow]);
  return running && game.phase === "playing" && low === key;
}
