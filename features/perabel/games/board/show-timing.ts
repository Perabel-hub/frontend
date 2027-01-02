import type { Threat } from "@/features/perabel/games/board/threats";

/** All times are in milliseconds. The page and the 3D table follow the same clock. */

/** An attacked king: the piece lands first, then the arrow is drawn. */
export const threatTiming = { land: 420, arrow: 380, hop: 620, escape: 300 };

export type CallKind = "check" | "answer" | "mate" | "capture";
/** How long each step of a call stays. A mate is announced, then explained in three steps. */
export function callWaits(kind: CallKind, threat: Pick<Threat, "escapes"> | null): number[] {
  if (kind === "check") return [1800];
  if (kind === "answer") return [1500];
  if (kind === "capture") return [2200];
  return [2100, 2300, 1700 + (threat?.escapes.length ?? 0) * threatTiming.escape, 2600];
}
