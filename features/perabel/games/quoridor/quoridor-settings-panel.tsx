"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { shows, type Shows } from "@/features/perabel/games/quoridor/quoridor-config";
import { DEFAULTS, setQuoridorSettings, useQuoridorSettings } from "@/features/perabel/games/quoridor/quoridor-settings";
import { currentQuoridorSound } from "@/features/perabel/games/quoridor/sound/use-quoridor-sound";
import { VolumeSetting } from "@/features/perabel/shared/volume-setting";

const names: Record<Shows, string> = { basic: "간소화", simple: "기본", fancy: "화려함" };
/** What a player can change about Quoridor alone. Everything is seen and heard at once. */
export function QuoridorSettingsPanel() {
  const t = useTranslation(), id = useId(), { hands, victory, air, shows: much } = useQuoridorSettings();
  return (
    <section aria-label={t("쿼리도 소리와 연출")}>
      <h3>{t("쿼리도 소리와 연출")}</h3>
      <VolumeSetting label={t("조작 소리")} volume={hands} usual={DEFAULTS.hands} onChange={(next) => setQuoridorSettings({ hands: next })} onSettle={() => currentQuoridorSound()?.play("turn")} />
      <VolumeSetting label={t("승리 소리")} volume={victory} usual={DEFAULTS.victory} onChange={(next) => setQuoridorSettings({ victory: next })} onSettle={() => currentQuoridorSound()?.play("won")} />
      <VolumeSetting label={t("환경음")} volume={air} usual={DEFAULTS.air} onChange={(next) => setQuoridorSettings({ air: next })} />
      <div className="game-setting" role="group" aria-labelledby={`${id}-shows`}>
        <span id={`${id}-shows`}>{t("연출 강도")}</span>
        <div className="game-setting-choices">{shows.map((each) => <button key={each} type="button" aria-pressed={much === each} onClick={() => setQuoridorSettings({ shows: each })}>{t(names[each])}</button>)}</div>
      </div>
    </section>
  );
}
