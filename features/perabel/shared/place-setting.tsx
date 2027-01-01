"use client";
import { BookOpen, Coffee, House, RectangleHorizontal, Wine } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { placeNames, places } from "@/features/perabel/games/table/places";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/places.css";

const placeIcons = { cafe: Coffee, tavern: Wine, hanok: House, study: BookOpen, plain: RectangleHorizontal };

/** The theme of a match: the surroundings of the 3D table. */
export function PlaceSetting({ view3d }: { view3d: View3D }) {
  const t = useTranslation();
  return (
    <div className="gm-places" role="group" aria-label={t("테마")}>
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
