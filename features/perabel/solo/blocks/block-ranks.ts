import { useEffect, useState } from "react";
import type { Mode } from "@/features/perabel/solo/blocks/block-engine";

/** The rules by which the server plays a game again. This number and the one in the backend are raised together with `block-engine.ts`. */
export const RULES = 1;
/** The blocks have to be there before the countdown ends. */
const PATIENCE_MS = 2500;
/** What the server takes, packed. Only a game of hours is longer. */
const LONGEST = 90_000;
export type Place = { name: string; value: number; me?: true };
export type Ranks = { top: Partial<Record<Mode, Place[]>>; mine: Partial<Record<Mode, { rank: number; value: number }>> };
export type Placed = { rank: number; best: boolean };

async function ask<T>(action: string, body: unknown, patience: number): Promise<T | null> {
  try {
    const response = await fetch(`/api/petris/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(patience) });
    return response.ok ? await response.json() : null;
  } catch { return null; }
}
/** Has the server deal a game that counts. Without an answer the game is played all the same, for its own sake. */
export const beginRanked = (mode: Mode) => ask<{ game: string; seed: number }>("start", { mode, rules: RULES }, PATIENCE_MS);

async function pack(text: string) {
  const zipped = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  let binary = "";
  for (let at = 0; at < zipped.length; at += 8192) binary += String.fromCharCode(...zipped.subarray(at, at + 8192));
  return btoa(binary);
}
export async function finishRanked(game: string, record: string): Promise<Placed | null> {
  try {
    const packed = await pack(record);
    return packed.length > LONGEST ? null : await ask<Placed>("finish", { game, record: packed }, 15_000);
  } catch { return null; }
}

/** The best of every mode, fetched whenever they are looked at. `undefined` until they are there, and null when they cannot be had. */
export function useRanks(open: boolean) {
  const [ranks, setRanks] = useState<Ranks | null>();
  useEffect(() => {
    if (!open) return;
    const stop = new AbortController();
    fetch("/api/petris/ranks", { cache: "no-store", signal: stop.signal }).then(response => (response.ok ? response.json() : null), () => null)
      .then((next: Ranks | null) => { if (!stop.signal.aborted) setRanks(before => next ?? before ?? null); }, () => { if (!stop.signal.aborted) setRanks(before => before ?? null); });
    return () => stop.abort();
  }, [open]);
  return ranks;
}
