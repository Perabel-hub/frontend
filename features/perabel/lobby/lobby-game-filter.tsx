import { Check, Layers3 } from "lucide-react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { GameRoom, GameType } from "@/features/perabel/shared/types";

import { GAME_TYPES, gameDetails } from "@/features/perabel/shared/game-catalog";

export type LobbyGameFilter = GameType | "all";

const choices: {value:LobbyGameFilter;label:string;description:string;Icon:typeof Layers3}[] = [
  {value:'all',label:'전체 게임',description:'모든 게임의 방을 둘러보세요',Icon:Layers3},
  ...GAME_TYPES.map(value=>({value,label:gameDetails(value).label,description:gameDetails(value).description,Icon:gameDetails(value).icon})),
];

export function LobbyGameFilterDialog({ value, rooms, onChange, onClose }: {
  value: LobbyGameFilter;
  rooms: GameRoom[];
  onChange: (value: LobbyGameFilter) => void;
  onClose: () => void;
}) {
  return (
    <GameDialog title="게임 선택" className="pb-game-filter-dialog" onClose={onClose}>
      <p>보고 싶은 게임을 선택해 주세요.</p>
      <div className="pb-game-filter-options" role="group" aria-label="게임 필터">
        {choices.map(({ value: next, label, description, Icon }) => (
          <button key={next} type="button" aria-pressed={value === next} onClick={() => { onChange(next); onClose(); }}>
            <span className="pb-game-filter-icon"><Icon size={23} aria-hidden="true" /></span>
            <span className="pb-game-filter-copy"><strong>{label}</strong><small>{description}</small></span>
            <span className="pb-game-filter-count">{rooms.filter(room => next === "all" || (room.gameType ?? "poker") === next).length}</span>
            <Check size={17} className="pb-game-filter-check" aria-hidden="true" />
          </button>
        ))}
      </div>
    </GameDialog>
  );
}
