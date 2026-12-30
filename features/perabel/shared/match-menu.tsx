import { useTranslation } from "@/features/i18n/language-provider";
import type { ReactNode } from "react";
import { ArrowLeft, BookOpen, Coffee, House, Wine } from "lucide-react";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import { GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import { placeNames, places } from "@/features/perabel/games/table/places";
import type { GameRoom } from "@/features/perabel/shared/types";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/places.css";

const placeIcons = { cafe: Coffee, tavern: Wine, hanok: House, study: BookOpen };

type Props = {
  room: GameRoom;
  children: ReactNode;
  options?: ReactNode;
  view3d: View3D;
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
      <label className="gm-display-toggle" title={view3d.unavailable ? t("이 기기에서는 3D 보기를 사용할 수 없어요.") : undefined}>
        <span>3D</span>
        <input type="checkbox" role="switch" checked={view3d.enabled} disabled={view3d.unavailable}
          onChange={(event) => view3d.toggle(event.target.checked)} />
      </label>
      {view3d.enabled && (
        <div className="gm-places" role="group" aria-label={t("3D 배경")}>
          {places.map((place) => {
            const Icon = placeIcons[place];
            return (
              <button key={place} type="button" aria-pressed={view3d.place === place} onClick={() => view3d.moveTo(place)}>
                <Icon size={17} aria-hidden="true" />
                <span>{t(placeNames[place])}</span>
              </button>
            );
          })}
        </div>
      )}
      {view3d.enabled && <GraphicsSetting view3d={view3d} />}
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
