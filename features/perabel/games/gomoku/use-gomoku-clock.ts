import { useEffect, useState } from "react";
import type { GomokuView } from "@/features/perabel/shared/types";
import { gomokuRemainingSeconds } from "@/features/perabel/games/gomoku/gomoku-clock";

/** Called by time displays only, so clock ticks do not render the game shell or chat. */
export function useGomokuNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const update = () => setNow(Date.now());
    const timer = setInterval(update, 250);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [running]);
  return now;
}

export function useGomokuClock(game: GomokuView, turnSeconds: number, running: boolean) {
  const now = useGomokuNow(running && game.pausedAt == null && turnSeconds > 0 && !!game.endsAt);
  return gomokuRemainingSeconds(game, turnSeconds, now);
}
/** One update at expiry keeps placement disabled without ticking the whole screen. */
export function useGomokuTurnExpired(game: GomokuView, paused: boolean) {
  const [now, setNow] = useState(() => Date.now());
  const deadline = game.endsAt ?? 0;
  useEffect(() => {
    if (!deadline || paused || game.phase === "finished") return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadline, paused, game.phase]);
  return !paused && deadline > 0 && deadline <= now;
}
