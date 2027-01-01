"use client";
import { Coffee, Fish, Gamepad2, Joystick, Rocket, Keyboard, Box, Palette, Volume2, Snowflake, Swords, Waves } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { BrightnessSetting, GraphicsSetting } from "@/features/perabel/shared/graphics-setting";
import { themeNames, themes, type Theme } from "@/features/perabel/solo/blocks/block-theme";

const themeIcons = { arcade: Gamepad2, sea: Waves, dojo: Swords, space: Rocket, retro: Joystick, cafe: Coffee, deep: Fish, lodge: Snowflake };


const panels = {
  view: [Box, "3D 설정"], theme: [Palette, "테마"], keys: [Keyboard, "키 설정"], sound: [Volume2, "소리"],
} as const;
export type Panel = keyof typeof panels;

export function BlockNav({ open, active }: { open: (panel: Panel) => void; active?: Panel }) {
  const t = useTranslation();
  return <nav className="block-tools" aria-label={t("게임 설정")}>
    {(Object.keys(panels) as Panel[]).map(id => {
      const [Icon, name] = panels[id];
      return <button type="button" key={id} title={t(name)} aria-label={t(name)} aria-pressed={active === id} onClick={() => open(id)}>
        <Icon size={18} /><span>{t(name)}</span>
      </button>;
    })}
  </nav>;
}

export type Display = {
  view3d: View3D;
  theme: Theme;
  onTheme: (theme: Theme) => void;
  onReset: () => void;
};

export function DisplayPanel({ panel, view3d, theme, onTheme, onReset }: Display & { panel: Panel }) {
  const t = useTranslation();
  if (panel === "theme") return <div className="block-themes" role="group" aria-label={t("테마")}>
    {themes.map(id => {
      const Icon = themeIcons[id];
      return <button key={id} type="button" aria-pressed={theme === id} onClick={() => onTheme(id)}><Icon size={21} />{t(themeNames[id])}</button>;
    })}
  </div>;
  return <>
    <BrightnessSetting view3d={view3d} />
    <GraphicsSetting view3d={view3d} />
    <button type="button" className="block-reset" disabled={view3d.unavailable} onClick={onReset}>{t("화면 원위치")}</button>
  </>;
}
