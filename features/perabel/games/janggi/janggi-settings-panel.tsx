"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { shows, type Shows } from "@/features/perabel/games/janggi/janggi-config";
import { DEFAULTS, setJanggiSettings, useJanggiSettings, type JanggiSettings } from "@/features/perabel/games/janggi/janggi-settings";
import { VolumeSetting } from "@/features/perabel/shared/volume-setting";

const names: Record<Shows, string> = { basic: "간소화", simple: "기본", fancy: "화려함" };
const switches: [key: "check" | "shake" | "fast", name: string, about: string][] = [
  ["check", "장군 연출", "꺼도 왕 둘레의 경고 테두리는 남아요."],
  ["shake", "화면 흔들림", "큰 포획과 승리에서 판이 살짝 흔들려요."],
  ["fast", "빠른 대국", "이동과 포획 연출을 짧게 보여 줘요."],
];
/** What a player can change about Janggi alone. Everything is seen and heard at once. */
export function JanggiSettingsPanel() {
  const t = useTranslation(), id = useId(), settings = useJanggiSettings();
  const change = (next: Partial<JanggiSettings>) => setJanggiSettings(next);
  return (
    <section aria-label={t("장기 연출과 음악")}>
      <h3>{t("장기 연출과 음악")}</h3>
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
