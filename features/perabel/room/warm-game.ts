import { bannerPicture, previewPicture } from "@/features/perabel/shared/game-pictures";
import { GAME_TYPES } from "@/features/perabel/shared/game-catalog";
import type { GameType } from "@/features/perabel/shared/types";
import type { Warm } from "@/features/perabel/shared/warm";

const board = () => import("@/features/perabel/games/board/board-3d"), things = () => import("@/features/perabel/games/table-game/things-3d");
/** The screen of each game and its 3D table. */
const screens: Record<GameType, (() => Promise<unknown>)[]> = {
  gomoku: [() => import("@/features/perabel/games/gomoku/gomoku-game"), board],
  go: [() => import("@/features/perabel/games/go/go-game"), board],
  janggi: [() => import("@/features/perabel/games/janggi/janggi-game"), board],
  chess: [() => import("@/features/perabel/games/chess/chess-game"), board],
  othello: [() => import("@/features/perabel/games/othello/othello-game"), board],
  quoridor: [() => import("@/features/perabel/games/quoridor/quoridor-game"), things],
  yutnori: [() => import("@/features/perabel/games/yutnori/yutnori-game"), things],
  skullking: [() => import("@/features/perabel/games/skullking/skullking-game"), things],
  tichu: [() => import("@/features/perabel/games/tichu/tichu-game"), things],
  mighty: [() => import("@/features/perabel/games/mighty/mighty-game"), things],
  yacht: [() => import("@/features/perabel/games/yacht/yacht-game"), things],
  mahjong: [() => import("@/features/perabel/games/mahjong/mahjong-game"), things],
};

/** The guide of a game with everything in it. */
export const guideOf = (type: GameType | "petris"): Warm => () => import("@/features/perabel/guide/game-guide").then(({ warmGuide }) => warmGuide(type));
/** What a dialog in which a game is chosen shows: first the small pictures, then those behind its title. */
export const choosing: readonly Warm[] = [...GAME_TYPES.map(previewPicture), ...GAME_TYPES.map(bannerPicture)];
/** What is opened from a waiting room, with the game that is about to start. */
export const waitingFor = (type: GameType): readonly Warm[] => [bannerPicture(type), guideOf(type), ...screens[type], ...choosing];
/** What is opened during a game. */
export const playing = (type: GameType): readonly Warm[] => [bannerPicture(type), guideOf(type)];
