import type { PokerView } from "@/features/perabel/shared/types";

export type GoldTransfer = { playerId: string; amount: number; kind: "bet" | "payout" };

// Contribution changes also capture a final bet that settles in the same update.
export function goldTransfers(previous: PokerView, next: PokerView): GoldTransfer[] {
  const sameRound = previous.id === next.id;
  const transfers: GoldTransfer[] = [];
  for (const playerId of next.players) {
    if (!(playerId in previous.gold)) continue;
    const paid = Math.max(0, (next.contributed[playerId] ?? 0) - (sameRound ? previous.contributed[playerId] ?? 0 : 0));
    if (paid) transfers.push({ playerId, amount: paid, kind: "bet" });
    if (sameRound) {
      const received = next.gold[playerId] - previous.gold[playerId] + paid;
      if (received > 0) transfers.push({ playerId, amount: received, kind: "payout" });
    }
  }
  return transfers;
}
