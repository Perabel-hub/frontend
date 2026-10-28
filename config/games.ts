export type GameDefinition = {
  id: string;
  href: `/${string}`;
  title: string;
  description: string;
};

export const snakeGame = {
  id: "snake",
  href: "/snake",
  title: "스네이크 게임",
  description: "먹이를 모으고, 한 칸씩 더 멀리. 나만의 기록에 도전해 보세요.",
} as const satisfies GameDefinition;

// One registry drives both the home catalog and the navigation.
export const perabelGame = {
  id: "perabel",
  href: "/perabel",
  title: "Perabel",
  description: "한 테이블에 모여, 함께 시작하는 온라인 보드게임.",
} as const satisfies GameDefinition;

export const games: readonly GameDefinition[] = [perabelGame, snakeGame];
