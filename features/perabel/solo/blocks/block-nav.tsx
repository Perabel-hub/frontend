"use client";
import { Coffee, Fish, Gamepad2, Joystick, Rocket, Settings2, Snowflake, Swords, Waves } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { View3DMenu } from "@/features/perabel/shared/view-3d-menu";
import { themeNames, themes, type Theme } from "@/features/perabel/solo/blocks/block-theme";

const themeIcons = { arcade: Gamepad2, sea: Waves, dojo: Swords, space: Rocket, retro: Joystick, cafe: Coffee, deep: Fish, lodge: Snowflake };

/** The name of the game for screen readers, and in the corner the round buttons that every game has. The settings let the game rest, and the choice of modes waits behind them. */
export function BlockNav({ view3d, theme, onTheme, onReset, onSettings }: {
  view3d: View3D;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onReset: () => void;
  onSettings: () => void;
}) {
  const t = useTranslation();
  return (
    <div className="block-top">
      <h1>{t("페트리스")}</h1>
      {/* The round menus are drawn by the styles of the game rooms. */}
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
