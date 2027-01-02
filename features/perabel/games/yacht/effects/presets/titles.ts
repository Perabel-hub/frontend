import type { Lettering } from "@/features/perabel/games/yacht/effects/core/titles";

const GOLD = { way: 0, low: "#5a2c04", mid: "#dc9a30", high: "#fff3cb", aura: "#ffb43c" } as const;
/** What is written over the table for the great lines. */
export const TITLES: Record<string, Lettering> = {
  fourKind: { text: "FOUR OF A KIND", way: 1, low: "#2b0603", mid: "#b8341a", high: "#ffc08a", aura: "#ff4a14" },
  fullHouse: { text: "FULL HOUSE", way: 2, low: "#1c1f3c", mid: "#8d97c0", high: "#ffffff", aura: "#9a5cff" },
  smallStraight: { text: "SMALL STRAIGHT", typed: true, way: 3, low: "#04233f", mid: "#2c9fd4", high: "#eaffff", aura: "#1fc4ff" },
  largeStraight: { text: "LARGE STRAIGHT", typed: true, way: 4, low: "#1d2350", mid: "#98a6dc", high: "#ffffff", aura: "#8ea4ff" },
  yacht: { text: "YACHT!", ...GOLD },
  bonus: { text: "BONUS +35", ...GOLD },
};
/** The metal of the points. */
export const POINTS: Record<string, Omit<Lettering, "text">> = {
  ones: { way: 0, low: "#3c5272", mid: "#a9c2e2", high: "#ffffff", aura: "#9cc4ff" }, twos: { way: 0, low: "#06305f", mid: "#3a9ce6", high: "#e4f6ff", aura: "#3aa0ff" }, threes: { way: 0, low: "#05483a", mid: "#38cda2", high: "#e6fff7", aura: "#40e8b8" },
  fours: { way: 0, low: "#033a22", mid: "#1fb56c", high: "#d8ffe9", aura: "#1fd07c" }, fives: { way: 0, low: "#2a0f66", mid: "#9160ea", high: "#f8eaff", aura: "#9a62ff" }, sixes: { ...GOLD, aura: "#ff8f1e" }, choice: { way: 0, low: "#2f3a4c", mid: "#a5b0c4", high: "#ffffff", aura: "#b8c6e0" },
  fourKind: { ...GOLD, aura: "#ff5a1e" }, fullHouse: { ...TITLES.fullHouse }, smallStraight: { ...TITLES.smallStraight, typed: false }, largeStraight: { ...TITLES.largeStraight, typed: false }, yacht: GOLD,
};
