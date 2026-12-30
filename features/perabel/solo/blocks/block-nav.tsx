"use client";
import Link from "next/link";
import { ChevronDown, ChevronsUp, Infinity as Endless, LogOut, Settings2, Timer, Zap } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { RoundMenu } from "@/features/perabel/shared/round-menu";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { View3DMenu } from "@/features/perabel/shared/view-3d-menu";
import { modes, type Mode } from "@/features/perabel/solo/blocks/block-engine";

const icons = { classic: Endless, sprint: Zap, marathon: Timer, rising: ChevronsUp };

/** The bar over the game: the way out, the mode, the 3D view and the settings. */
export function BlockNav({ mode, onMode, playing, view3d, onReset, onSettings }: {
  mode: Mode;
  onMode: (mode: Mode) => void;
  /** Another mode would end the game that is being played. */
  playing: boolean;
  view3d: View3D;
  onReset: () => void;
  onSettings: () => void;
}) {
  const t = useTranslation(), Chosen = icons[mode];
  return (
    <nav className="block-nav" aria-label={t("블록 쌓기")}>
      <Link className="block-key" href="/solo"><LogOut size={18} aria-hidden="true" /><span>{t("나가기")}</span></Link>
      <h1><i aria-hidden="true" />{t("블록 쌓기")}<i aria-hidden="true" /></h1>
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
        <View3DMenu view3d={view3d} onReset={onReset} table={false} />
        <button type="button" className="round-button" aria-label={t("게임 설정")} title={t("게임 설정")} onClick={onSettings}><Settings2 size={20} aria-hidden="true" /></button>
      </div>
    </nav>
  );
}
