"use client";
import { useEffect, useMemo, useRef, useState, type RefObject, type CSSProperties, type KeyboardEvent } from "react";
import { ChevronsUp, Infinity as Endless, Play, Timer, Trophy, Zap } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Bests } from "@/features/perabel/solo/blocks/block-best";
import { BLOCK_COLORS, modes, type BlockState, type Mode } from "@/features/perabel/solo/blocks/block-engine";

export const modeIcons = { classic: Endless, sprint: Zap, marathon: Timer, rising: ChevronsUp };
const tones: Record<Mode, string> = { classic: BLOCK_COLORS[0], sprint: BLOCK_COLORS[1], marathon: BLOCK_COLORS[2], rising: BLOCK_COLORS[4] };
export const formatTime = (seconds: number) => Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
/** After a game the hands are still on the keys, so nothing is chosen for a moment. */
const GUARD_MS = 700;

function bestOf(id: Mode, bests: Bests) {
  const best = bests[id];
  return best === undefined ? "–" : modes[id].target ? formatTime(best) : best.toLocaleString();
}

/** The choice of modes before a game, after it, and while it rests. */
export function BlockMenu({ kind, state, bests, record, box, onScreen, onShow, onStart, onResume }: {
  kind: "first" | "over" | "paused";
  state: BlockState;
  bests: Bests;
  record: boolean;
  box: RefObject<HTMLDivElement | null>;
  /** The machine shows it on its own screen; here it stays for the keyboard and for screen readers. */
  onScreen: boolean;
  onShow: (menu: Menu | null) => void;
  onStart: (mode: Mode) => void;
  onResume: () => void;
}) {
  const t = useTranslation(), opened = useRef(0);
  const { target } = modes[state.mode], title = kind === "first" ? "모드 선택" : kind === "paused" ? "일시 정지" : target && state.lines >= target ? "목표 달성" : "게임 종료";
  useEffect(() => { opened.current = performance.now(); box.current?.focus({ preventScroll: true }); }, [kind, box]);
  const early = (event: { timeStamp: number }) => kind === "over" && event.timeStamp - opened.current < GUARD_MS;
  function keys(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (early(event) || event.repeat) { if (step || event.key === " " || event.key === "Enter") event.preventDefault(); return; }
    if (!step) return;
    event.preventDefault();
    const all = [...box.current!.querySelectorAll("button")], at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[at < 0 ? step > 0 ? 0 : all.length - 1 : (at + step + all.length) % all.length].focus();
  }
  const { mode, elapsed, lines, score } = state;
  const played = useMemo((): Menu["stats"] => target
    ? [[t("경과 시간"), formatTime(elapsed)], [t("지운 줄"), `${lines}/${target}`]] : [[t("점수"), score.toLocaleString()], [t("지운 줄"), String(lines)]], [t, target, elapsed, lines, score]);
  const [active, setActive] = useState(-1);
  const menu = useMemo((): Menu => ({
    title: t(title), label: kind === "first" ? "" : t(modes[mode].label), praise: record ? t("최고 기록이에요!") : "", active,
    stats: kind === "first" ? [] : played,
    items: [
      ...(kind === "paused" ? [{ sign: "play" as const, name: t("계속하기"), note: "", tone: "#ffc94d" }] : []),
      ...(Object.keys(modes) as Mode[]).map(id => ({ sign: id, name: t(modes[id].label), note: `${t(modes[id].target ? "최고 기록" : "최고 점수")}  ${bestOf(id, bests)}`, tone: tones[id] })),
    ],
  }), [t, title, kind, record, mode, played, bests, active]);
  useEffect(() => { onShow(menu); }, [menu, onShow]);
  useEffect(() => () => onShow(null), [onShow]);
  return (
    <div className="block-menu" data-screen={onScreen || undefined} ref={box} role="dialog" aria-labelledby="block-menu-title" tabIndex={-1} data-kind={kind} onKeyDown={keys}
      onFocus={event => setActive([...event.currentTarget.querySelectorAll("button")].indexOf(event.target as unknown as HTMLButtonElement))}>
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
            const Icon = modeIcons[id];
            return (
              <button key={id} type="button" style={{ "--tone": tones[id] } as CSSProperties} data-last={kind !== "first" && id === state.mode} onClick={event => { if (!early(event)) onStart(id); }}>
                <span><Icon size={30} strokeWidth={2.4} aria-hidden="true" /></span>
                <b>{t(modes[id].label)}</b>
                <small>{t(modes[id].target ? "최고 기록" : "최고 점수")}<em>{bestOf(id, bests)}</em></small>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
