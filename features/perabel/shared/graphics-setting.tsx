"use client";
import { useId, type CSSProperties } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { qualities, qualityNames } from "@/features/perabel/games/table/graphics";
import { brightness, realBrightness, shownBrightness, type View3D } from "@/features/perabel/shared/use-view-3d";

/** Makes the table darker for tired eyes, or brighter; the choice stays on this device. */
export function BrightnessSetting({ view3d }: { view3d: View3D }) {
  const t = useTranslation(), id = useId(), { usual } = brightness, shown = shownBrightness(view3d.bright);
  return (
    <div className="game-setting">
      <label htmlFor={id}>{t("화면 밝기")}</label>
      <button type="button" disabled={view3d.bright === usual} aria-label={t("기본 밝기로")} title={t("기본 밝기로")} onClick={() => view3d.shine(usual)}>{shown}%</button>
      <input id={id} type="range" min={0} max={100} value={shown} aria-valuetext={`${shown}%`}
        style={{ "--filled": `${shown}%` } as CSSProperties} onChange={(event) => view3d.shine(realBrightness(Number(event.target.value)))} />
    </div>
  );
}

/** The player chooses how much work the 3D picture may be; the choice stays on this device. */
export function GraphicsSetting({ view3d }: { view3d: View3D }) {
  const t = useTranslation(), id = useId();
  return (
    <div className="game-setting" role="group" aria-labelledby={id}>
      <span id={id}>{t("그래픽 품질")}</span>
      <div className="game-setting-choices">
        {qualities.map((quality) => (
          <button key={quality} type="button" aria-pressed={view3d.quality === quality} onClick={() => view3d.draw(quality)}>{t(qualityNames[quality])}</button>
        ))}
      </div>
    </div>
  );
}
