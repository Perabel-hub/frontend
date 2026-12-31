"use client";
import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronsUp, Infinity as Endless, Play, Timer, Trophy, Zap } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Bests } from "@/features/perabel/solo/blocks/block-best";
import { BLOCK_COLORS, modes, type BlockState, type Mode } from "@/features/perabel/solo/blocks/block-engine";

export const modeIcons = { classic: Endless, sprint: Zap, marathon: Timer, rising: ChevronsUp };
const tones: Record<Mode, string> = { classic: BLOCK_COLORS[0], sprint: BLOCK_COLORS[1], marathon: BLOCK_COLORS[2], rising: BLOCK_COLORS[4] };
export const formatTime = (seconds: number) => Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
/** After a game the hands are still on the keys, so nothing is chosen for a moment. */
const GUARD_MS = 700;

/** The choice of modes before a game, after it, and while it rests. */
export function BlockMenu({ kind, state, bests, record, onStart, onResume }: {
  kind: "first" | "over" | "paused";
  state: BlockState;
  bests: Bests;
  record: boolean;
  onStart: (mode: Mode) => void;
  onResume: () => void;
}) {
  const t = useTranslation(), box = useRef<HTMLDivElement>(null), opened = useRef(0);
  const { target } = modes[state.mode], title = kind === "first" ? "모드 선택" : kind === "paused" ? "일시 정지" : target && state.lines >= target ? "목표 달성" : "게임 종료";
  useEffect(() => { opened.current = performance.now(); box.current?.focus({ preventScroll: true }); }, [kind]);
  const early = (event: { timeStamp: number }) => kind === "over" && event.timeStamp - opened.current < GUARD_MS;
  function keys(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (early(event) || event.repeat) { if (step || event.key === " " || event.key === "Enter") event.preventDefault(); return; }
    if (!step) return;
    event.preventDefault();
    const all = [...box.current!.querySelectorAll("button")], at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[at < 0 ? step > 0 ? 0 : all.length - 1 : (at + step + all.length) % all.length].focus();
  }
  const played = target ? [[t("경과 시간"), formatTime(state.elapsed)], [t("지운 줄"), `${state.lines}/${target}`]] : [[t("점수"), state.score.toLocaleString()], [t("지운 줄"), String(state.lines)]];
  return (
    <div className="block-menu" ref={box} role="dialog" aria-labelledby="block-menu-title" tabIndex={-1} data-kind={kind} onKeyDown={keys}>
      <div className="block-menu-panel">
        <header>
          {kind !== "first" && <small>{t(modes[state.mode].label)}</small>}
          <h2 id="block-menu-title">{t(title)}</h2>
          {record && <p><Trophy size={16} aria-hidden="true" />{t("최고 기록이에요!")}</p>}
        </header>
        {kind !== "first" && <dl>{played.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
        {kind === "paused" && <button type="button" className="block-resume" onClick={onResume}><Play size={20} fill="currentColor" aria-hidden="true" />{t("계속하기")}<kbd>Esc</kbd></button>}
        {kind !== "first" && <h3>{t(kind === "paused" ? "새 게임" : "모드 선택")}</h3>}
        <div className="block-choices">
          {(Object.keys(modes) as Mode[]).map(id => {
            const Icon = modeIcons[id], best = bests[id];
            return (
              <button key={id} type="button" style={{ "--tone": tones[id] } as CSSProperties} data-last={kind !== "first" && id === state.mode} onClick={event => { if (!early(event)) onStart(id); }}>
                <span><Icon size={30} strokeWidth={2.4} aria-hidden="true" /></span>
                <b>{t(modes[id].label)}</b>
                <small>{t(modes[id].target ? "최고 기록" : "최고 점수")}<em>{best === undefined ? "–" : modes[id].target ? formatTime(best) : best.toLocaleString()}</em></small>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
