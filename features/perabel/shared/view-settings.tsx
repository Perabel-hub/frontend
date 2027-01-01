"use client";
import { BookOpen, Coffee, House, RectangleHorizontal, Wine } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { placeNames, places } from "@/features/perabel/games/table/places";
import { BrightnessSetting, GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/places.css";
import "@/features/perabel/shared/view-settings.css";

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

/** What a player can change about the picture of the table. It stands in the menu of a match. */
export function ViewSettings({ view3d }: { view3d: View3D }) {
  const t = useTranslation();
  return (
    <section className="view-settings" aria-label={t("화면 설정")}>
      <BrightnessSetting view3d={view3d} />
      <GraphicsSetting view3d={view3d} />
      <span className="view-settings-heading">{t("배경")}</span>
      <PlaceSetting view3d={view3d} />
    </section>
  );
}
