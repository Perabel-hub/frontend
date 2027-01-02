import { useEffect, useRef, useState } from "react";
import { chessEnding, clockTiming, planOf, readDeed, resultAfter, speeds } from "@/features/perabel/games/chess/chess-config";
import { chessSettings } from "@/features/perabel/games/chess/chess-settings";
import { createChessSound, type ChessSound } from "@/features/perabel/games/chess/sound/chess-sound";
import { clock } from "@/features/perabel/shared/effects/clock";
import type { BoardView } from "@/features/perabel/shared/types";

/** The sounds of one match. The browser only allows them once the player has touched the page. */
export function useChessSound() {
  const [sound] = useState(createChessSound);
  useEffect(() => sound.open(), [sound]);
  return sound;
}

type Seen = { key: string; id: string; board: string[]; moves: number; phase: string };
export type ChessCall = { key: string; kind: "check" | "double" | "mate"; wait: number };
/**
 * Follows the match by the same plan as the board: when the word for a check appears, and how long the result waits for the board.
 * A match that is already over when the page opens waits for nothing.
 */
export function useChessShow(g: BoardView, attackers: number, mate: boolean, calm: boolean) {
  const key = `${g.id}/${g.moves.length}/${g.phase}`, now = (): Seen => ({ key, id: g.id, board: g.board, moves: g.moves.length, phase: g.phase });
  const [seen, setSeen] = useState<{ last: Seen; call: ChessCall | null; until: string | null; wait: number }>(() => ({ last: now(), call: null, until: null, wait: 0 }));
  if (seen.last.key !== key) {
    const { last } = seen, same = last.id === g.id, move = g.moves.at(-1), ending = chessEnding(g);
    const deed = same ? readDeed({ board: last.board, moves: last.moves }, { board: g.board, moves: g.moves.length, last: move?.to, from: move?.from }) : null;
    const plan = planOf(calm ? null : deed, speeds[chessSettings().speed]), ends = same && last.phase !== "finished" && ending;
    setSeen({
      last: now(), call: deed && attackers ? { key, kind: mate ? "mate" : attackers > 1 ? "double" : "check", wait: calm ? 0 : plan.check } : null,
      until: ends ? key : null, wait: ends ? (calm ? 700 : (deed ? plan.end : 0) + resultAfter[ending]) : 0,
    });
  }
  const { until, wait, call } = seen;
  useEffect(() => (until ? clock.after(wait, () => setSeen((now) => (now.until === until ? { ...now, until: null } : now))) : undefined), [until, wait]);
  return { call: call?.key === key ? call : null, waiting: until !== null };
}

/** Lets a small clock tick in the last seconds of the player's own turn. The time itself is the server's. */
export function useChessClock(g: BoardView, { running, viewerId }: { running: boolean; viewerId: string }, sound: ChessSound) {
  const heard = useRef({ turn: "", least: Infinity }), turn = `${g.id}/${g.moves.length}/${g.turnId}`, live = running && g.phase === "playing" && g.turnId === viewerId && g.pausedAt == null && !g.drawClock;
  const { endsAt, serverNow, turnSeconds = 0 } = g;
  useEffect(() => {
    if (!live || !endsAt || !turnSeconds) return;
    if (heard.current.turn !== turn) heard.current = { turn, least: Infinity };
    const ends = endsAt - (serverNow === undefined ? 0 : serverNow - Date.now()); let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      const left = ends - Date.now(), second = Math.min(clockTiming.tick, heard.current.least - 1, turnSeconds - 1, Math.floor((left + 150) / 1000));
      if (second < 1) return;
      timer = setTimeout(() => {
        heard.current.least = second;
        // A page that slept does not catch up on what it missed.
        if (Math.abs(ends - Date.now() - second * 1000) < 400) sound.tick(second);
        wait();
      }, Math.max(0, left - second * 1000));
    };
    wait();
    return () => clearTimeout(timer);
  }, [live, endsAt, serverNow, turnSeconds, turn, sound]);
}
