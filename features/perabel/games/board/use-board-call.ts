import { useEffect, useMemo, useState } from "react";
import { callWaits, type CallKind } from "@/features/perabel/games/board/show-timing";
import { findThreat, type Threat } from "@/features/perabel/games/board/threats";
import type { BoardView } from "@/features/perabel/shared/types";

export type BoardCall = {
  kind: CallKind;
  /** The attacked king was saved by a move that attacks the other one. */
  answered: boolean;
  threat: Threat | null;
};
type Seen = { key: string; id: string; moves: number; threat: Threat | null; call: BoardCall | null; step: number };

/** What the last move calls out. `before` is the position it was played from. */
export function nextCall(g: BoardView, before: Pick<Seen, "id" | "moves" | "threat">, threat: Threat | null): BoardCall | null {
  // Only a move that was just played is called out, not a match that is opened again or a move taken back.
  if (before.id !== g.id || g.moves.length !== before.moves + 1) return null;
  const saved = !!before.threat && before.threat.side !== threat?.side, janggi = g.type === "janggi";
  if (threat) return { kind: threat.mate ? "mate" : "check", answered: janggi && saved, threat };
  if (g.phase === "playing") return janggi && saved ? { kind: "answer", answered: true, threat: null } : null;
  return g.type === "chess" && g.winnerId && (!g.board.includes("k") || !g.board.includes("K")) ? { kind: "capture", answered: false, threat: null } : null;
}

/** Follows the match and says what is called out now, step by step. */
export function useBoardCall(g: BoardView) {
  const threat = useMemo(() => findThreat(g), [g]);
  const key = `${g.id}/${g.moves.length}/${g.phase}`;
  const [seen, setSeen] = useState<Seen>(() => ({ key, id: g.id, moves: g.moves.length, threat, call: null, step: 0 }));
  if (seen.key !== key) setSeen({ key, id: g.id, moves: g.moves.length, threat, call: nextCall(g, seen, threat), step: 0 });
  const { call, step } = seen;
  useEffect(() => {
    if (!call) return;
    const waits = callWaits(call.kind, call.threat);
    const timer = setTimeout(() => setSeen(now => (now.call !== call ? now : step + 1 < waits.length ? { ...now, step: step + 1 } : { ...now, call: null })), waits[step]);
    return () => clearTimeout(timer);
  }, [call, step]);
  return { threat, call, step, skip: () => setSeen(now => ({ ...now, call: null })) };
}
export type BoardCallState = ReturnType<typeof useBoardCall>;
