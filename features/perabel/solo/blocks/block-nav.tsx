"use client";
import Link from "next/link";
import { ChevronDown, ChevronsUp, Gamepad2, Infinity as Endless, LogOut, Settings2, Timer, Waves, Zap } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { RoundMenu } from "@/features/perabel/shared/round-menu";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { View3DMenu } from "@/features/perabel/shared/view-3d-menu";
import { themeNames, themes, type Theme } from "@/features/perabel/solo/blocks/block-theme";
import { modes, type Mode } from "@/features/perabel/solo/blocks/block-engine";

const icons = { classic: Endless, sprint: Zap, marathon: Timer, rising: ChevronsUp };
const themeIcons = { arcade: Gamepad2, sea: Waves };

/** The bar over the game with the way out and the mode, and the round buttons in the corner that every game has. */
export function BlockNav({ mode, onMode, playing, view3d, theme, onTheme, onReset, onSettings }: {
  mode: Mode;
  onMode: (mode: Mode) => void;
  /** Another mode would end the game that is being played. */
  playing: boolean;
  view3d: View3D;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onReset: () => void;
  onSettings: () => void;
}) {
  const t = useTranslation(), Chosen = icons[mode];
  return (
    <div className="block-top">
      <nav className="block-nav" aria-label={t("테트리스")}>
        <Link className="block-key" href="/solo"><LogOut size={18} aria-hidden="true" /><span>{t("나가기")}</span></Link>
        <h1><i aria-hidden="true" />{t("테트리스")}<i aria-hidden="true" /></h1>
        {/* The round menus are drawn by the styles of the game rooms. */}
        <div className="gm-room-page block-nav-tools">
          <RoundMenu className="block-mode" label={t("게임 모드")} face={<>
            <Chosen size={18} aria-hidden="true" />
            <small>{t("모드")}</small><b>{t(modes[mode].label)}</b>
            <ChevronDown size={15} aria-hidden="true" />
          </>}>
            <div className="block-modes" data-closes>
              {(Object.keys(modes) as Mode[]).map(id => {
                const Icon = icons[id];
                return (
                  <button key={id} type="button" aria-pressed={mode === id} onClick={event => {
                    // The keys of the game must not press this button again.
                    event.currentTarget.blur();
                    onMode(id);
                  }}>
                    <Icon size={20} aria-hidden="true" />
                    <span><b>{t(modes[id].label)}</b><small>{t(modes[id].text)}</small></span>
                  </button>
                );
              })}
              {playing && <p>{t("모드를 변경하면 새 게임이 시작됩니다.")}</p>}
            </div>
          </RoundMenu>
        </div>
      </nav>
      <div className="gm-room-page block-tools">
        <View3DMenu view3d={view3d} onReset={onReset}>
          <span className="view-3d-heading">{t("테마")}</span>
          <div className="gm-places block-themes" role="group" aria-label={t("테마")}>
            {themes.map(id => {
              const Icon = themeIcons[id];
              return <button key={id} type="button" aria-pressed={theme === id} onClick={() => onTheme(id)}><Icon size={18} aria-hidden="true" /><span>{t(themeNames[id])}</span></button>;
            })}
          </div>
        </View3DMenu>
        <button type="button" className="round-button" aria-label={t("게임 설정")} title={t("게임 설정")} onClick={onSettings}><Settings2 size={20} aria-hidden="true" /></button>
      </div>
    </div>
  );
}
