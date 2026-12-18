import { Check, Layers3 } from "lucide-react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { GameType } from "@/features/perabel/shared/types";
import { GAME_CATEGORIES } from "@/features/perabel/shared/game-catalog";
import { GamePreview } from "@/features/perabel/shared/game-preview";

export type LobbyGameFilter = GameType | "all";

export function LobbyGameFilterDialog({ value, onChange, onClose }: {
  value: LobbyGameFilter;
  onChange: (value: LobbyGameFilter) => void;
  onClose: () => void;
}) {
  function select(next: LobbyGameFilter) {
    onChange(next);
    onClose();
  }
  return (
    <GameDialog title="게임 선택" className="pb-game-filter-dialog" onClose={onClose}>
      <div className="pb-game-filter-options" role="group" aria-label="게임 종류">
        <button type="button" className="pb-game-filter-all" aria-pressed={value === "all"} onClick={() => select("all")}>
          <span className="pb-game-filter-icon"><Layers3 size={22} aria-hidden="true" /></span>
          <strong>전체 게임</strong>
          <Check size={17} className="pb-game-filter-check" aria-hidden="true" />
        </button>
        {GAME_CATEGORIES.map(category => (
          <section key={category.id} className="pb-game-category" aria-label={category.label}>
            <h3>{category.label}</h3>
            <div className="pb-game-filter-grid">
              {category.games.map(type => (
                <button key={type} type="button" data-game={type} aria-pressed={value === type} onClick={() => select(type)}>
                  <GamePreview type={type} />
                  <Check size={17} className="pb-game-filter-check" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </GameDialog>
  );
}
