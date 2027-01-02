"use client";
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Clapperboard, Play, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useNarrowScreen } from "@/features/perabel/shared/use-narrow-screen";
import "@/features/perabel/effects/effects-panel.css";

type Props<Show> = {
  effects: readonly Show[];
  /** The one that was chosen last. */
  current: Show | null;
  disabled?: boolean;
  onPlay: (effect: Show) => void;
  closeLabel: string;
  onClose: () => void;
  /** What the administrator should know meanwhile. */
  notice?: ReactNode;
  /** How the shows are played. */
  tools?: ReactNode;
};

/** The list of shows beside the game. A phone folds it away while one is played. */
export function EffectsPanel<Show extends { group: string; name: string }>({ effects, current, disabled, onPlay, closeLabel, onClose, notice, tools }: Props<Show>) {
  const t = useTranslation(), narrow = useNarrowScreen(), [open, setOpen] = useState(true), [tuning, setTuning] = useState(false);
  const groups = [...new Set(effects.map(({ group }) => group))];
  function play(effect: Show) {
    if (narrow) setOpen(false);
    onPlay(effect);
  }
  return <section className="effects-panel" aria-label={t("연출 보기")}>
    <header>
      <Clapperboard size={18} aria-hidden="true" />
      <strong>{current && !open ? current.name : t("연출 보기")}</strong>
      <button type="button" disabled={disabled || !current} aria-label={t("다시 보기")} title={t("다시 보기")} onClick={() => current && play(current)}><RotateCcw size={18} aria-hidden="true" /></button>
      {tools && <button type="button" aria-expanded={tuning} aria-label={t("재생 도구")} title={t("재생 도구")} onClick={() => setTuning(!tuning)}><SlidersHorizontal size={18} aria-hidden="true" /></button>}
      <button type="button" aria-expanded={open} aria-label={t("연출 목록")} title={t("연출 목록")} onClick={() => setOpen(!open)}>{open ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}</button>
      <button type="button" aria-label={closeLabel} title={closeLabel} onClick={onClose}><X size={18} aria-hidden="true" /></button>
    </header>
    {notice && <p role="status">{notice}</p>}
    {tools && <div hidden={!tuning}>{tools}</div>}
    {open && <div className="effects-list">
      {groups.map((group) => <section key={group}>
        <h3>{group}</h3>
        <ul>{effects.filter((effect) => effect.group === group).map((effect) => <li key={effect.name}>
          <button type="button" disabled={disabled} aria-pressed={effect === current} onClick={() => play(effect)}><Play size={13} aria-hidden="true" /><span>{effect.name}</span></button>
        </li>)}</ul>
      </section>)}
    </div>}
    {open && <footer><small>{t("내 화면에서만 보여요.")}</small><button type="button" onClick={onClose}>{closeLabel}</button></footer>}
  </section>;
}
