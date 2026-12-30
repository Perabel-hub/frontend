import { useTranslation } from "@/features/i18n/language-provider";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import { GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import { PlaceSetting } from "@/features/perabel/shared/view-3d-menu";
import type { GameRoom } from "@/features/perabel/shared/types";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/places.css";

type Props = {
  room: GameRoom;
  children: ReactNode;
  options?: ReactNode;
  view3d: View3D;
  /** The 3D settings have a button of their own on this page. */
  apart?: boolean;
  /** Only what the players do, or only the rest, when a page shows them in different places. */
  part?: "actions" | "rest";
  showReturn: boolean;
  canReturn: boolean;
  onReturn: () => void;
};

export function MatchMenu({ room, children, options, view3d, apart, part, showReturn, canReturn, onReturn }: Props) {
  const t = useTranslation();
  return (
    <section className="gm-menu-controls" aria-label={t("대국 메뉴")}>
      {part !== "actions" && <div className="gm-menu-heading">
        <GameSpectators room={room} />
      </div>}
      {!apart && <>
        <label className="gm-display-toggle" title={view3d.unavailable ? t("이 기기에서는 3D 보기를 사용할 수 없어요.") : undefined}>
          <span>3D</span>
          <input type="checkbox" role="switch" checked={view3d.enabled} disabled={view3d.unavailable}
            onChange={(event) => view3d.toggle(event.target.checked)} />
        </label>
        {view3d.enabled && <PlaceSetting view3d={view3d} />}
        {view3d.enabled && <GraphicsSetting view3d={view3d} />}
      </>}
      {part !== "actions" && options}
      {part !== "rest" && <nav className="gm-actions" aria-label={t("대국 조작")}>{children}</nav>}
      {part !== "actions" && showReturn && (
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
