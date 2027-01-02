"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { setPace, usePace } from "@/features/perabel/games/mahjong/pace";
import { PACES } from "@/features/perabel/games/mahjong/timeline";

const paceNames = { normal: "기본 속도", fast: "빠르게", brief: "간소화" } as const;

/** What a player can change about mahjong alone. Nobody else in the room sees less because of it. */
export function MahjongSettingsPanel() {
  const t = useTranslation(), id = useId(), pace = usePace();
  return <section aria-label={t("마작 연출")}>
    <h3>{t("마작 연출")}</h3>
    <div className="game-setting" role="group" aria-labelledby={`${id}-pace`}>
      <span id={`${id}-pace`}>{t("승리 연출 속도")}<small>{t("간소화하면 역만 장면의 절정만 짧게 보여요.")}</small></span>
      <div className="game-setting-choices">{PACES.map((each) => <button key={each} type="button" aria-pressed={pace === each} onClick={() => setPace(each)}>{t(paceNames[each])}</button>)}</div>
    </div>
  </section>;
}
