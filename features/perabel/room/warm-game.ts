import { loadChess3D } from "@/features/perabel/games/chess/chess-table";
import { loadGo3D } from "@/features/perabel/games/go/go-table";
import { loadGomoku3D } from "@/features/perabel/games/gomoku/gomoku-table";
import { loadJanggi3D } from "@/features/perabel/games/janggi/janggi-table";
import { loadYut3D } from "@/features/perabel/games/yutnori/yut-table";
import { loadOthello3D } from "@/features/perabel/games/othello/othello-table";
import { loadQuoridor3D } from "@/features/perabel/games/quoridor/quoridor-table";
import { loadThings3D } from "@/features/perabel/games/table-game/lazy-things-3d";
import { loadGuide } from "@/features/perabel/guide/guide-window";
import { bannerPicture, previewPicture } from "@/features/perabel/shared/game-pictures";
import { GAME_TYPES } from "@/features/perabel/shared/game-catalog";
import type { GameType } from "@/features/perabel/shared/types";
import type { Warm } from "@/features/perabel/shared/warm";

// What is fetched ahead has to be imported at the same place as what is shown, or the browser gets a second copy.
/** The screen of each game. */
export const screens = {
  gomoku: () => import("@/features/perabel/games/gomoku/gomoku-game"),
  go: () => import("@/features/perabel/games/go/go-game"),
  janggi: () => import("@/features/perabel/games/janggi/janggi-game"),
  chess: () => import("@/features/perabel/games/chess/chess-game"),
  othello: () => import("@/features/perabel/games/othello/othello-game"),
  quoridor: () => import("@/features/perabel/games/quoridor/quoridor-game"),
  yutnori: () => import("@/features/perabel/games/yutnori/yutnori-game"),
  skullking: () => import("@/features/perabel/games/skullking/skullking-game"),
  tichu: () => import("@/features/perabel/games/tichu/tichu-game"),
  mighty: () => import("@/features/perabel/games/mighty/mighty-game"),
  yacht: () => import("@/features/perabel/games/yacht/yacht-game"),
  mahjong: () => import("@/features/perabel/games/mahjong/mahjong-game"),
} satisfies Record<GameType, () => Promise<unknown>>;
/** The 3D table of each game that has one of its own. */
const tables: Partial<Record<GameType, Warm>> = { gomoku: loadGomoku3D, go: loadGo3D, janggi: loadJanggi3D, chess: loadChess3D, othello: loadOthello3D, quoridor: loadQuoridor3D, yutnori: loadYut3D };

/** The guide of a game with everything in it. */
export const guideOf = (type: GameType | "petris"): Warm => () => loadGuide().then(({ warmGuide }) => warmGuide(type));
/** What a dialog in which a game is chosen shows: first the small pictures, then those behind its title. */
export const choosing: readonly Warm[] = [...GAME_TYPES.map(previewPicture), ...GAME_TYPES.map(bannerPicture)];
/** What is opened from a waiting room, with the game that is about to start. */
export const waitingFor = (type: GameType): readonly Warm[] => [bannerPicture(type), guideOf(type), screens[type], tables[type] ?? loadThings3D, ...choosing];
/** What is opened during a game. */
export const playing = (type: GameType): readonly Warm[] => [bannerPicture(type), guideOf(type)];
