import type { PokerView } from "@/features/perabel/shared/types";

export function bettingOptions(
  game: PokerView,
  playerId: string,
  percent: number,
) {
  const gold = game.gold[playerId] ?? 0;
  const call = Math.max(0, game.currentBet - (game.bets[playerId] ?? 0));
  const minimum = Math.min(
    gold,
    call + (game.minRaise ?? (game.street < 2 ? 20 : 40)),
  );
  const amount = Math.min(
    gold,
    Math.max(
      minimum,
      Math.floor((gold * Math.min(100, Math.max(0, percent))) / 100),
    ),
  );
  return {
    gold,
    call,
    minimum,
    amount,
    canRaise: game.canRaise !== false && gold > call,
  };
}

// Rotate the table around the viewer, keeping the clockwise seat order intact.
export function tableOpponents(players: string[], viewerId: string) {
  const index = players.indexOf(viewerId);
  return index < 0
    ? players
    : [...players.slice(index + 1), ...players.slice(0, index)];
}
