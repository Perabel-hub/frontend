"use client";
import { useId, type CSSProperties } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { qualities, qualityNames } from "@/features/perabel/games/table/graphics";
import { brightness, type View3D } from "@/features/perabel/shared/use-view-3d";

/** Makes the table darker for tired eyes, or brighter; the choice stays on this device. */
export function BrightnessSetting({ view3d }: { view3d: View3D }) {
  const t = useTranslation(), id = useId(), { least, most, usual, step } = brightness;
  return (
    <div className="gm-graphics gm-brightness">
      <label htmlFor={id}>{t("화면 밝기")}</label>
      <button type="button" disabled={view3d.bright === usual} aria-label={t("기본 밝기로")} title={t("기본 밝기로")} onClick={() => view3d.shine(usual)}>{view3d.bright}%</button>
      <input id={id} type="range" min={least} max={most} step={step} value={view3d.bright} aria-valuetext={`${view3d.bright}%`}
        style={{ "--filled": `${(view3d.bright - least) / (most - least) * 100}%` } as CSSProperties} onChange={(event) => view3d.shine(Number(event.target.value))} />
    </div>
  );
}

/** The player chooses how much work the 3D picture may be; the choice stays on this device. */
export function GraphicsSetting({ view3d }: { view3d: View3D }) {
  const t = useTranslation(), id = useId();
  return (
    <div className="gm-graphics" role="group" aria-labelledby={id}>
      <span id={id}>{t("그래픽 설정")}</span>
      <div>
        {qualities.map((quality) => (
          <button key={quality} type="button" aria-pressed={view3d.quality === quality} onClick={() => view3d.draw(quality)}>{t(qualityNames[quality])}</button>
        ))}
      </div>
    </div>
  );
}
