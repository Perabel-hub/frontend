"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { shows, type Shows } from "@/features/perabel/games/yutnori/yut-config";
import { DEFAULTS, setYutSettings, useYutSettings, type YutSettings } from "@/features/perabel/games/yutnori/yut-settings";
import { VolumeSetting } from "@/features/perabel/shared/volume-setting";

const names: Record<Shows, string> = { basic: "간소화", simple: "기본", fancy: "화려함" };
const switches: [key: "shake" | "fast" | "buzz" | "calm", name: string, about: string][] = [
  ["fast", "빠른 연출", "던지기와 이동 연출을 짧게 보여 줘요."],
  ["shake", "화면 흔들림", "말을 잡거나 모가 나오면 판이 살짝 흔들려요."],
  ["buzz", "진동", "윷이 떨어지거나 말을 잡을 때 휴대폰이 짧게 울려요."],
  ["calm", "모션 줄이기", "윷과 말이 날지 않고 바로 자리에 놓여요."],
];
/** What a player can change about Yutnori alone. Everything is seen and heard at once. */
export function YutSettingsPanel() {
  const t = useTranslation(), id = useId(), settings = useYutSettings(), change = (next: Partial<YutSettings>) => setYutSettings(next);
  return (
    <section aria-label={t("윷놀이 연출과 음악")}>
      <h3>{t("윷놀이 연출과 음악")}</h3>
      <VolumeSetting label={t("배경음악")} volume={settings.music} usual={DEFAULTS.music} onChange={(music) => change({ music })} />
      <VolumeSetting label={t("환경음")} volume={settings.air} usual={DEFAULTS.air} onChange={(air) => change({ air })} />
      <div className="game-setting" role="group" aria-labelledby={`${id}-shows`}>
        <span id={`${id}-shows`}>{t("연출 강도")}</span>
        <div className="game-setting-choices">{shows.map((each) => <button key={each} type="button" aria-pressed={settings.shows === each} onClick={() => change({ shows: each })}>{t(names[each])}</button>)}</div>
      </div>
      {switches.map(([key, name, about]) => <div key={key} className="game-setting">
        <span id={`${id}-${key}`}>{t(name)}<small>{t(about)}</small></span>
        <button type="button" aria-pressed={settings[key]} aria-labelledby={`${id}-${key}`} onClick={() => change({ [key]: !settings[key] })}>{t(settings[key] ? "켜짐" : "꺼짐")}</button>
      </div>)}
    </section>
  );
}
