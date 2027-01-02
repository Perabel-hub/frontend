import { useEffect, useRef } from "react";
import type { GoSound } from "@/features/perabel/games/go/sound/go-sound";
import { runOf } from "@/features/perabel/games/go/use-go-count";
import type { BoardView } from "@/features/perabel/shared/types";

/** The seconds left at which something is heard: one sign at ten, then the last five. */
export const TOLD = [10, 5, 4, 3, 2, 1];
/** Which of them comes next, and in how many milliseconds. `least` is the last one that was heard in this turn. */
export function nextTold(left: number, turnSeconds: number, least = Infinity) {
  // A turn that only has ten seconds does not begin with a warning.
  const second = TOLD.find((each) => each < least && each < turnSeconds && each * 1000 <= left + 150);
  return second === undefined ? null : { second, wait: Math.max(0, left - second * 1000) };
}

/** Lets the last seconds of a turn be heard. The time itself is the server's; hearing from it again never rings twice. */
export function useGoClock(g: BoardView, { running, viewerId }: { running: boolean; viewerId: string }, sound: GoSound) {
  const heard = useRef({ turn: "", least: Infinity }), turn = `${runOf(g)}/${g.moves.length}/${g.turnId}`, own = g.turnId === viewerId;
  const live = running && g.phase === "playing" && g.pausedAt == null && !g.drawClock, { endsAt, serverNow, turnSeconds = 0 } = g;
  useEffect(() => {
    if (!live || !endsAt || !turnSeconds) return;
    if (heard.current.turn !== turn) heard.current = { turn, least: Infinity };
    const ends = endsAt - (serverNow === undefined ? 0 : serverNow - Date.now());
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      const next = nextTold(ends - Date.now(), turnSeconds, heard.current.least);
      if (!next) return;
      timer = setTimeout(() => {
        heard.current.least = next.second;
        // A page that slept does not catch up on what it missed.
        if (Math.abs(ends - Date.now() - next.second * 1000) < 400) sound.clock(next.second, own);
        wait();
      }, next.wait);
    };
    wait();
    return () => clearTimeout(timer);
  }, [live, endsAt, serverNow, turnSeconds, turn, own, sound]);
}
