"use client";
import { useEffect, useMemo, useState } from "react";
import { isDealt, type MahjongCue } from "@/features/perabel/games/mahjong/effects/table/events";
import { useEntrance } from "@/features/perabel/room/room-entrance";
import { clock } from "@/features/perabel/shared/effects/clock";

/** How long the tiles of a new hand are on their way. */
const DEAL_MS = 2600;
/** Hands the state of the game to the shows on the table, whenever it has changed, and tells while a new hand is being dealt. */
export function useTableCue(make: () => MahjongCue, parts: unknown[], calm: boolean) {
  // The parts are everything the cue is made of: it stays the same one until one of them has changed.
  const [kept, keep] = useState(() => ({ parts, cue: make() })), same = parts.every((part, i) => Object.is(part, kept.parts[i])), told = kept.cue, { phase: doors } = useEntrance();
  if (!same) keep({ parts, cue: make() });
  // The first hand is dealt when the doors open, and never again for somebody who comes back to it.
  const [begins] = useState(doors !== null && isDealt(told)), shut = begins && (doors === "closing" || doors === "closed"), cue = useMemo(() => shut ? { ...told, round: "" } : told, [told, shut]);
  const { round } = cue, [known, setKnown] = useState(round), [dealing, setDealing] = useState(false);
  if (known !== round) { setKnown(round); setDealing(!calm && isDealt(cue)); }
  useEffect(() => {
    if (!dealing) return;
    // Nobody has to wait for it: whoever reaches for the hand has it at once.
    const end = () => setDealing(false), stop = clock.after(DEAL_MS, end);
    addEventListener("pointerdown", end); addEventListener("keydown", end);
    return () => { stop(); removeEventListener("pointerdown", end); removeEventListener("keydown", end); };
  }, [dealing, round]);
  return { cue, dealing };
}
