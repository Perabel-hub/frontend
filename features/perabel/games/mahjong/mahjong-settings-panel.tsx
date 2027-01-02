"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { setPace, usePace } from "@/features/perabel/games/mahjong/pace";
import { openMahjongSound } from "@/features/perabel/games/mahjong/mahjong-sound";
import { setMahjongVolumes, USUAL, useMahjongVolumes, type MahjongVolumes } from "@/features/perabel/games/mahjong/sound/sound-settings";
import { setUltra, useUltra } from "@/features/perabel/games/mahjong/ultra";
import { PACES } from "@/features/perabel/games/mahjong/timeline";
import { VolumeSetting } from "@/features/perabel/shared/volume-setting";

const paceNames = { normal: "기본 속도", fast: "빠르게", brief: "간소화" } as const;

/** What a player can change about mahjong alone. Nobody else in the room sees less because of it. */
export function MahjongSettingsPanel() {
  const t = useTranslation(), id = useId(), pace = usePace(), ultra = useUltra(), volumes = useMahjongVolumes();
  const volume = (name: keyof MahjongVolumes, label: string, example?: "discard" | "ready") => <VolumeSetting label={t(label)} volume={volumes[name]} usual={USUAL[name]} onChange={(next) => setMahjongVolumes({ [name]: next })} onSettle={example && (() => { const sound = openMahjongSound(); sound?.mixer.unlock(); sound?.play(example); })} />;
  return <><section aria-label={t("마작 연출")}>
    <h3>{t("마작 연출")}</h3>
    <div className="game-setting" role="group" aria-labelledby={`${id}-pace`}>
      <span id={`${id}-pace`}>{t("승리 연출 속도")}<small>{t("간소화하면 역만 장면의 절정만 짧게 보여요.")}</small></span>
      <div className="game-setting-choices">{PACES.map((each) => <button key={each} type="button" aria-pressed={pace === each} onClick={() => setPace(each)}>{t(paceNames[each])}</button>)}</div>
    </div>
    <div className="game-setting" role="group" aria-labelledby={`${id}-ultra`}>
      <span id={`${id}-ultra`}>{t("역만 장면 화질")}<small>{t("최고 화질은 그래픽 품질이 높음일 때만 쓰이고, 성능이 좋은 그래픽 카드가 필요해요.")}</small></span>
      <div className="game-setting-choices">{[false, true].map((each) => <button key={String(each)} type="button" aria-pressed={ultra === each} onClick={() => setUltra(each)}>{t(each ? "최고" : "기본")}</button>)}</div>
    </div>
  </section>
  <section aria-label={t("마작 소리")}>
    <h3>{t("마작 소리")}</h3>
    {volume("tiles", "패 소리", "discard")}
    {volume("shows", "연출 효과음", "ready")}
    {volume("music", "배경음악")}
    {volume("room", "환경음")}
  </section></>;
}
