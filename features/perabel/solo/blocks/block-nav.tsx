"use client";
import { Coffee, Fish, Gamepad2, Joystick, Rocket, Settings2, Snowflake, Swords, Waves } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { modeIcons } from "@/features/perabel/solo/blocks/block-menu";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { View3DMenu } from "@/features/perabel/shared/view-3d-menu";
import { themeNames, themes, type Theme } from "@/features/perabel/solo/blocks/block-theme";
import { modes, type Mode } from "@/features/perabel/solo/blocks/block-engine";

const themeIcons = { arcade: Gamepad2, sea: Waves, dojo: Swords, space: Rocket, retro: Joystick, cafe: Coffee, deep: Fish, lodge: Snowflake };

/** The name of the game for screen readers, and in the corner the mode beside the round buttons that every game has. */
export function BlockNav({ mode, onMenu, view3d, theme, onTheme, onReset, onSettings }: {
  /** The mode that is being played, or null while the choice of modes is open. */
  mode: Mode | null;
  onMenu: () => void;
  view3d: View3D;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onReset: () => void;
  onSettings: () => void;
}) {
  const t = useTranslation(), Chosen = mode && modeIcons[mode];
  return (
    <div className="block-top">
      <h1>{t("테트리스")}</h1>
      {/* The round menus are drawn by the styles of the game rooms. */}
      <div className="gm-room-page block-tools">
        {mode && Chosen && <button type="button" className="round-button block-mode" aria-label={t("모드 선택")} title={t("모드 선택")} onClick={event => {
          // The keys of the game must not press this button again.
          event.currentTarget.blur();
          onMenu();
        }}><Chosen size={18} aria-hidden="true" /><small>{t("모드")}</small><b>{t(modes[mode].label)}</b></button>}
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
