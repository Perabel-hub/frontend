"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { qualities, qualityNames } from "@/features/perabel/games/table/graphics";
import type { View3D } from "@/features/perabel/shared/use-view-3d";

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
