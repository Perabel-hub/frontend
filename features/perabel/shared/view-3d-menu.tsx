"use client";
import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Coffee, House, RotateCcw, Wine } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { placeNames, places } from "@/features/perabel/games/table/places";
import { GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/table/places.css";
import "@/features/perabel/shared/view-3d-menu.css";

const placeIcons = { cafe: Coffee, tavern: Wine, hanok: House, study: BookOpen };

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

/** One round button that holds everything about the 3D view. */
export function View3DMenu({ view3d, onReset, onOpen }: { view3d: View3D; onReset: () => void; onOpen?: () => void }) {
  const t = useTranslation(), id = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    addEventListener("pointerdown", outside, true);
    addEventListener("keydown", escape);
    return () => { removeEventListener("pointerdown", outside, true); removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <div ref={box} className="view-3d-menu">
      <button ref={button} type="button" className="view-3d-button" data-on={view3d.enabled} aria-label={t("3D 설정")} title={t("3D 설정")}
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}>3D</button>
      {open && (
        <div id={id} className="view-3d-panel" role="group" aria-label={t("3D 설정")}>
          <label className="gm-display-toggle" title={view3d.unavailable ? t("이 기기에서는 3D 보기를 사용할 수 없어요.") : undefined}>
            <span>{t("3D 보기")}</span>
            <input type="checkbox" role="switch" checked={view3d.enabled} disabled={view3d.unavailable}
              onChange={(event) => view3d.toggle(event.target.checked)} />
          </label>
          {view3d.enabled && <>
            <button type="button" className="view-3d-reset" onClick={onReset}>
              <RotateCcw size={16} aria-hidden="true" />
              <span>{t("화면 원위치")}</span>
              <kbd>{t("스페이스바")}</kbd>
            </button>
            <GraphicsSetting view3d={view3d} />
            <span className="view-3d-heading">{t("배경")}</span>
            <PlaceSetting view3d={view3d} />
          </>}
        </div>
      )}
    </div>
  );
}
