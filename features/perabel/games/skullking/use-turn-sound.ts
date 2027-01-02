import { useEffect, useRef } from "react";
import type { SkullSound } from "@/features/perabel/games/skullking/skull-sound";
import type { TableGameView } from "@/features/perabel/shared/types";

/** The call comes once the card before it has landed, and the time is only told when so much of it is left. */
const AFTER = 240, LEFT = 10_000;
type Props = {
  sound: Pick<SkullSound, "play">; game: Pick<TableGameView, "turnSeconds" | "endsAt" | "serverNow" | "pausedAt">;
  /** How long the last card needs until it lies on the table. */
  lands: number;
  /** Stands for one turn of the player, or null while it is not theirs. */
  due: string | null; ticking: boolean;
};
/** Calls the player once for each turn, and once more when the time for it is almost over. Somebody who comes back to a turn is not called again. */
export function useTurnSound({ sound, game: { turnSeconds, endsAt, serverNow, pausedAt }, lands, due, ticking }: Props) {
  const known = useRef(due), now = useRef({ lands, serverNow });
  useEffect(() => { now.current = { lands, serverNow }; });
  useEffect(() => {
    if (known.current === due) return;
    known.current = due;
    // Whoever plays before that needs no call any more.
    return due === null ? undefined : sound.play("turn", { wait: now.current.lands ? now.current.lands + AFTER : 0 });
  }, [due, sound]);
  useEffect(() => {
    if (due === null || !ticking || !endsAt || pausedAt || turnSeconds * 1000 < LEFT * 1.5) return;
    const wait = endsAt - (now.current.serverNow ?? Date.now()) - LEFT;
    if (wait <= 0) return;
    const timer = setTimeout(() => sound.play("hurry"), wait);
    return () => clearTimeout(timer);
  }, [due, ticking, endsAt, pausedAt, turnSeconds, sound]);
}
