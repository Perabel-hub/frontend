"use client";
import type { ReactNode } from "react";
import { BookOpen, Coffee, House, RectangleHorizontal, RotateCcw, Wine } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { placeNames, places } from "@/features/perabel/games/table/places";
import { RoundMenu } from "@/features/perabel/shared/round-menu";
import { BrightnessSetting, GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/places.css";
import "@/features/perabel/shared/view-3d-menu.css";

const placeIcons = { cafe: Coffee, tavern: Wine, hanok: House, study: BookOpen, plain: RectangleHorizontal };

/** The surroundings of the 3D table. */
export function PlaceSetting({ view3d }: { view3d: View3D }) {
  const t = useTranslation();
  return (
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
  );
}

/** One round button that holds everything about the 3D view. The settings can be chosen before 3D is turned on.
 *  A game with surroundings of its own passes what the player can choose about them; the space bar and the places belong to the tables. */
export function View3DMenu({ view3d, onReset, onOpen, children }: { view3d: View3D; onReset: () => void; onOpen?: () => void; children?: ReactNode }) {
  const t = useTranslation();
  return (
    <RoundMenu label={t("3D 설정")} face="3D" className="view-3d-menu" on={view3d.enabled} onOpen={onOpen}>
      <label className="gm-display-toggle" title={view3d.unavailable ? t("이 기기에서는 3D 보기를 사용할 수 없어요.") : undefined}>
        <span>{t("3D 보기")}</span>
        <input type="checkbox" role="switch" data-closes checked={view3d.enabled} disabled={view3d.unavailable}
          onChange={(event) => view3d.toggle(event.target.checked)} />
      </label>
      <button type="button" className="view-3d-reset" disabled={!view3d.enabled} onClick={onReset}>
        <RotateCcw size={16} aria-hidden="true" />
        <span>{t("화면 원위치")}</span>
        {!children && <kbd>{t("스페이스바")}</kbd>}
      </button>
      <BrightnessSetting view3d={view3d} />
      <GraphicsSetting view3d={view3d} />
      {children ?? <>
        <span className="view-3d-heading">{t("배경")}</span>
        <PlaceSetting view3d={view3d} />
      </>}
    </RoundMenu>
  );
}
