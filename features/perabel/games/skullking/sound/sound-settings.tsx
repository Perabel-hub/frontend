"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { tableSound, type Score } from "@/features/perabel/games/skullking/skull-sound";
import { sayAlone } from "@/features/perabel/games/skullking/skull-voice";
import { LINES, setSoundSettings, useSoundSettings } from "@/features/perabel/games/skullking/sound/settings";
import { USUAL_VOLUME, useEffectsVolume } from "@/features/perabel/shared/use-effects-volume";
import { VolumeSetting } from "@/features/perabel/shared/volume-setting";

const LINE_NAMES = { all: "모든 카드", special: "특수 카드만", none: "끄기" } as const, KING = 69;
/** What a player can change about the sound of Skull King alone. Everything is heard at once. */
export function SkullSoundSettings() {
  const t = useTranslation(), id = useId(), { master, voice, alert, lines, calm } = useSoundSettings(), effects = useEffectsVolume();
  const hear = (name: Score) => { const table = tableSound(); table?.mixer.unlock(); table?.play(name); };
  return (
    <section aria-label={t("스컬킹 사운드")}>
      <h3>{t("스컬킹 사운드")}</h3>
      <VolumeSetting label={t("전체 음량")} volume={master} usual={100} onChange={(next) => setSoundSettings({ master: next })} onSettle={() => hear("red")} />
      <VolumeSetting label={t("카드 음성")} volume={voice ?? effects} usual={USUAL_VOLUME} onChange={(next) => setSoundSettings({ voice: next })} onSettle={() => sayAlone({ card: KING })} />
      <div className="game-setting" role="group" aria-labelledby={`${id}-lines`}>
        <span id={`${id}-lines`}>{t("음성으로 읽는 카드")}</span>
        <div className="game-setting-choices">{LINES.map((each) => <button key={each} type="button" aria-pressed={lines === each} onClick={() => setSoundSettings({ lines: each })}>{t(LINE_NAMES[each])}</button>)}</div>
      </div>
      <VolumeSetting label={t("내 차례 알림")} volume={alert ?? effects} usual={USUAL_VOLUME} onChange={(next) => setSoundSettings({ alert: next })} onSettle={() => hear("turn")} />
      <div className="game-setting">
        <span id={`${id}-calm`}>{t("편안한 사운드")}<small>{t("강한 충격음과 높은 소리를 줄여요.")}</small></span>
        <button type="button" aria-pressed={calm} aria-labelledby={`${id}-calm`} onClick={() => setSoundSettings({ calm: !calm })}>{t(calm ? "켜짐" : "꺼짐")}</button>
      </div>
    </section>
  );
}
