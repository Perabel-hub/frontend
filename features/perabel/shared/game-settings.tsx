"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Settings } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { tap } from "@/features/perabel/games/table/tap";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { BrightnessSetting, GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import { setEffectsVolume, USUAL_VOLUME, useEffectsVolume } from "@/features/perabel/shared/use-effects-volume";
import { VolumeSetting } from "@/features/perabel/shared/volume-setting";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/shared/game-settings.css";

/** How loud the effects are. Letting the knob go plays one, so that the player hears the choice. */
function SoundSetting() {
  const t = useTranslation(), volume = useEffectsVolume(), audio = useRef<AudioContext | null>(null);
  useEffect(() => () => { void audio.current?.close(); audio.current = null; }, []);
  async function listen() {
    try {
      const own = audio.current ??= new AudioContext();
      if (own.state === "suspended") await own.resume();
      tap(own, true);
    } catch { /* Sound is optional on restricted devices. */ }
  }
  return <VolumeSetting label={t("효과음")} volume={volume} usual={USUAL_VOLUME} onChange={setEffectsVolume} onSettle={() => void listen()} />;
}

/** What a player can change about the picture and the sound of every game. It stays on this device. */
export function GameSettings({ view3d, own, onClose }: { view3d: View3D; /** What only this game lets a player change. */ own?: ReactNode; onClose: () => void }) {
  const t = useTranslation();
  return (
    <GameDialog title={t("설정")} className="game-settings" icon={<Settings />} onClose={onClose}>
      <section aria-label={t("그래픽")}><h3>{t("그래픽")}</h3><GraphicsSetting view3d={view3d} /><BrightnessSetting view3d={view3d} /></section>
      <section aria-label={t("사운드")}><h3>{t("사운드")}</h3><SoundSetting /></section>
      {own}
      <p>{t(own ? "이 기기에 저장돼요. 그래픽과 효과음은 모든 게임에 똑같이 적용돼요." : "이 기기에 저장되고 모든 게임에 똑같이 적용돼요.")}</p>
    </GameDialog>
  );
}
