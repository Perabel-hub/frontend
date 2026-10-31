export type GameDefinition = {
  id: string;
  href: `/${string}`;
  title: string;
  description: string;
};

// One registry drives both the home catalog and the navigation.
export const perabelGame = {
  id: "perabel",
  href: "/perabel",
  title: "Perabel",
  description: "한 테이블에 모여, 함께 시작하는 온라인 보드게임.",
} as const satisfies GameDefinition;

export const games: readonly GameDefinition[] = [perabelGame];
