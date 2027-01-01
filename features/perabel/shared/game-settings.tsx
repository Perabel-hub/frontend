"use client";
import { useEffect, useId, useRef, type CSSProperties } from "react";
import { Settings, Volume2, VolumeX } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { tap } from "@/features/perabel/games/table/tap";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { BrightnessSetting, GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import { setEffectsVolume, USUAL_VOLUME, useEffectsVolume } from "@/features/perabel/shared/use-effects-volume";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/shared/game-settings.css";

/** How loud the effects are. Letting the knob go plays one, so that the player hears the choice. */
function SoundSetting() {
  const t = useTranslation(), id = useId(), volume = useEffectsVolume();
  const before = useRef(volume || USUAL_VOLUME), audio = useRef<AudioContext | null>(null);
  useEffect(() => () => { void audio.current?.close(); audio.current = null; }, []);
  async function listen() {
    try {
      const own = audio.current ??= new AudioContext();
      if (own.state === "suspended") await own.resume();
      tap(own, true);
    } catch { /* Sound is optional on restricted devices. */ }
  }
  function mute() {
    if (volume) { before.current = volume; setEffectsVolume(0); } else { setEffectsVolume(before.current); void listen(); }
  }
  return (
    <div className="game-setting">
      <label htmlFor={id}>{t("효과음")}</label>
      <output htmlFor={id}>{volume}%</output>
      <div className="game-setting-sound">
        <button type="button" aria-pressed={!volume} aria-label={t("음소거")} title={t("음소거")} onClick={mute}>{volume ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}</button>
        <input id={id} type="range" min={0} max={100} step={5} value={volume} aria-valuetext={`${volume}%`} style={{ "--filled": `${volume}%` } as CSSProperties}
          onChange={(event) => setEffectsVolume(Number(event.target.value))} onPointerUp={() => void listen()} onKeyUp={(event) => { if (event.key !== "Tab") void listen(); }} />
      </div>
    </div>
  );
}

/** What a player can change about the picture and the sound of every game. It stays on this device. */
export function GameSettings({ view3d, onClose }: { view3d: View3D; onClose: () => void }) {
  const t = useTranslation();
  return (
    <GameDialog title={t("설정")} className="game-settings" icon={<Settings />} onClose={onClose}>
      <section aria-label={t("그래픽")}><h3>{t("그래픽")}</h3><GraphicsSetting view3d={view3d} /><BrightnessSetting view3d={view3d} /></section>
      <section aria-label={t("사운드")}><h3>{t("사운드")}</h3><SoundSetting /></section>
      <p>{t("이 기기에 저장되고 모든 게임에 똑같이 적용돼요.")}</p>
    </GameDialog>
  );
}
