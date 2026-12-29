import { useTranslation } from "@/features/i18n/language-provider";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import type { GameRoom } from "@/features/perabel/shared/types";

/** Games without a 3D view leave the switch off and disabled. */
export type View3D = { enabled: boolean; unavailable: boolean; toggle: (next: boolean) => void };

type Props = {
  room: GameRoom;
  children: ReactNode;
  options?: ReactNode;
  view3d?: View3D;
  showReturn: boolean;
  canReturn: boolean;
  onReturn: () => void;
};

export function MatchMenu({ room, children, options, view3d, showReturn, canReturn, onReturn }: Props) {
  const t = useTranslation();
  return (
    <section className="gm-menu-controls" aria-label={t("대국 메뉴")}>
      <div className="gm-menu-heading">
        <GameSpectators room={room} />
      </div>
      <label className="gm-display-toggle" title={view3d?.unavailable ? t("이 기기에서는 3D 보기를 사용할 수 없어요.") : undefined}>
        <span>3D</span>
        <input type="checkbox" role="switch" checked={!!view3d?.enabled} disabled={!view3d || view3d.unavailable}
          onChange={(event) => view3d?.toggle(event.target.checked)} />
      </label>
      {options}
      <nav className="gm-actions" aria-label={t("대국 조작")}>{children}</nav>
      {showReturn && (
        <div className="gm-return-area">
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
