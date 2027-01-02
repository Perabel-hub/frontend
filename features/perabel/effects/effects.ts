import type { Effect, EffectTools } from "@/features/perabel/effects/effect";
import type { GameType } from "@/features/perabel/shared/types";

/** The shows of every game. They are only loaded when an administrator opens the menu. A new one is added to the list of its game. */
const lists: Record<GameType, () => Promise<{ effects: Effect[]; tools?: EffectTools }>> = {
  gomoku: () => import("@/features/perabel/games/gomoku/gomoku-effects"),
  go: () => import("@/features/perabel/games/go/go-effects"),
  janggi: () => import("@/features/perabel/games/janggi/janggi-effects"),
  chess: () => import("@/features/perabel/games/chess/chess-effects"),
  othello: () => import("@/features/perabel/games/othello/othello-effects"),
  quoridor: () => import("@/features/perabel/games/quoridor/quoridor-effects"),
  yutnori: () => import("@/features/perabel/games/yutnori/yutnori-effects"),
  skullking: () => import("@/features/perabel/games/skullking/skullking-effects"),
  tichu: () => import("@/features/perabel/games/tichu/tichu-effects"),
  mighty: () => import("@/features/perabel/games/mighty/mighty-effects"),
  yacht: () => import("@/features/perabel/games/yacht/yacht-effects"),
  mahjong: () => import("@/features/perabel/games/mahjong/mahjong-effects"),
};
export const loadEffects = (type: GameType) => lists[type]();
