import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import type { GameRoom } from "@/features/perabel/shared/types";

type Props = {
  room: GameRoom;
  children: ReactNode;
  options?: ReactNode;
  showReturn: boolean;
  canReturn: boolean;
  onReturn: () => void;
};

export function MatchMenu({ room, children, options, showReturn, canReturn, onReturn }: Props) {
  return (
    <section className="gm-menu-controls" aria-label="대국 메뉴">
      <div className="gm-menu-heading">
        <span>대국 메뉴</span>
        <GameSpectators room={room} />
      </div>
      {options}
      <nav className="gm-actions" aria-label="대국 조작">{children}</nav>
      {showReturn && (
        <div className="gm-return-area">
          <button type="button" className="gm-return-button" disabled={!canReturn}
            onClick={() => { if (canReturn) onReturn(); }}>
            <ArrowLeft size={17} aria-hidden="true" />
            <span>대기실로 돌아가기</span>
          </button>
        </div>
      )}
    </section>
  );
}
