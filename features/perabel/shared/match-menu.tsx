import { useTranslation } from "@/features/i18n/language-provider";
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

/** What the menu button of a match holds. A press on anything marked with `data-closes` also closes the menu. */
export function MatchMenu({ room, children, options, showReturn, canReturn, onReturn }: Props) {
  const t = useTranslation();
  return (
    <section className="gm-menu-controls" aria-label={t("대국 메뉴")}>
      <div className="gm-menu-heading">
        <GameSpectators room={room} />
      </div>
      {options}
      <nav className="gm-actions" aria-label={t("대국 조작")} data-closes>{children}</nav>
      {showReturn && (
        <div className="gm-return-area" data-closes>
          <button type="button" className="gm-return-button" disabled={!canReturn}
            onClick={() => { if (canReturn) onReturn(); }}>
            <ArrowLeft size={17} aria-hidden="true" />
            <span>{t("대기실로 돌아가기")}</span>
          </button>
        </div>
      )}
    </section>
  );
}
