"use client";
import { useId } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { AMBIENCES, setChessSettings, SPEEDS, TRACKS, useChessSettings, type ChessSettings } from "@/features/perabel/games/chess/chess-settings";
import { openChessSound, type ChessSound } from "@/features/perabel/games/chess/sound/chess-sound";
import { VolumeSetting } from "@/features/perabel/shared/volume-setting";
import "@/features/perabel/games/chess/chess.css";

const trackNames = { none: "끄기", club: "클래식 체스 클럽", library: "왕실 서재", midnight: "한밤의 체스", silent: "고요한 대회장" } as const;
const ambienceNames = { none: "끄기", fire: "벽난로", rain: "빗소리" } as const, speedNames = { calm: "느긋하게", usual: "기본 속도", quick: "빠르게" } as const;
type Switch = { [Name in keyof ChessSettings]: ChessSettings[Name] extends boolean ? Name : never }[keyof ChessSettings];

/** What a player can change about chess alone. Everything is heard and seen at once. */
export function ChessSettingsPanel() {
  const t = useTranslation(), id = useId(), settings = useChessSettings();
  const hear = (play: (sound: ChessSound) => void) => () => { const sound = openChessSound(); if (sound) { sound.unlock(); play(sound); } };
  const flip = (name: Switch, label: string, note?: string, on = settings[name]) => (
    <div className="game-setting">
      <span id={`${id}-${name}`}>{t(label)}{note && <small>{t(note)}</small>}</span>
      <button type="button" aria-pressed={on} aria-labelledby={`${id}-${name}`} onClick={() => setChessSettings({ [name]: !settings[name] })}>{t(on ? "켜짐" : "꺼짐")}</button>
    </div>
  );
  function choose<Name extends "track" | "ambience" | "speed">(name: Name, label: string, all: readonly ChessSettings[Name][], names: Record<string, string>, look = "") {
    return <div className="game-setting" role="group" aria-labelledby={`${id}-${name}`}>
      <span id={`${id}-${name}`}>{t(label)}</span>
      <div className={`game-setting-choices ${look}`}>{all.map((each) => <button key={each} type="button" aria-pressed={settings[name] === each} onClick={() => { setChessSettings({ [name]: each }); openChessSound()?.unlock(); }}>{t(names[each])}</button>)}</div>
    </div>;
  }
  return <>
    <section aria-label={t("체스 사운드")}>
      <h3>{t("체스 사운드")}</h3>
      {flip("mute", "전체 음소거")}
      <VolumeSetting label={t("전체 음량")} volume={settings.master} usual={100} onChange={(master) => setChessSettings({ master })} onSettle={hear((sound) => sound.land("r", { side: 0, white: true }))} />
      <VolumeSetting label={t("기물 소리")} volume={settings.pieces} usual={100} onChange={(pieces) => setChessSettings({ pieces })} onSettle={hear((sound) => sound.land("n", { side: 0, white: true }))} />
      <VolumeSetting label={t("특수 효과음")} volume={settings.special} usual={100} onChange={(special) => setChessSettings({ special })} onSettle={hear((sound) => sound.check(false, 0))} />
      {flip("turn", "내 차례 알림")}
      {flip("clock", "제한시간 시계 소리", "마지막 10초에 작은 나무 시계 소리가 나요.")}
      <div className="chess-settings-group">
        {choose("track", "배경음악", TRACKS, trackNames, "chess-settings-tracks")}
        {settings.track !== "none" && <VolumeSetting label={t("음악 음량")} volume={settings.music} usual={50} onChange={(music) => setChessSettings({ music })} />}
        {choose("ambience", "주변 소리", AMBIENCES, ambienceNames)}
        {settings.ambience !== "none" && <VolumeSetting label={t("주변 소리 음량")} volume={settings.surroundings} usual={50} onChange={(surroundings) => setChessSettings({ surroundings })} />}
      </div>
    </section>
    <section aria-label={t("체스 화면과 움직임")}>
      <h3>{t("체스 화면과 움직임")}</h3>
      {flip("motion", "기물 애니메이션", "끄면 기물이 바로 옮겨져요.")}
      {settings.motion && choose("speed", "움직이는 속도", SPEEDS, speedNames)}
      {flip("particles", "입자 효과")}
      {flip("finale", "승리 연출")}
      {flip("plain", "화면 효과 줄이기", "퍼지는 빛과 어두워지는 화면을 줄여요.")}
      {flip("strong", "고대비 표시", "이동할 곳과 체크를 색과 모양으로 더 또렷하게 보여요.")}
    </section>
  </>;
}
