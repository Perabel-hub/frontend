"use client";

import { useState, type ReactNode } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { GAME_CATEGORIES } from "@/features/perabel/shared/game-catalog";
import type { GameType } from "@/features/perabel/shared/types";
import "@/features/perabel/shared/game-categories.css";

export function GameCategories({ selected, onBrowse, children }: {
  selected: GameType | "all";
  onBrowse?: (type: GameType) => void;
  children: (games: readonly GameType[]) => ReactNode;
}) {
  const t = useTranslation();
  const [active, setActive] = useState(() =>
    GAME_CATEGORIES.find(group => selected !== "all" && group.games.includes(selected)) ?? GAME_CATEGORIES[0]
  );
  return (
    <>
      <div className="pb-category-tabs" role="group" aria-label={t("게임 종류")}>
        {GAME_CATEGORIES.map(group => (
          <button type="button" key={group.id} aria-pressed={group === active}
            onClick={() => {
              if (group === active) return;
              setActive(group);
              onBrowse?.(group.games[0]);
            }}>
            {t(group.label)}
          </button>
        ))}
      </div>
      <section className="pb-game-category lounge-game-category" aria-label={t(active.label)}>
        {children(active.games)}
      </section>
    </>
  );
}
