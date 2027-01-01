"use client";
import { useEffect, useMemo, useRef, useState, type RefObject, type KeyboardEvent } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import type { Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Bests } from "@/features/perabel/solo/blocks/block-best";
import { BLOCK_COLORS, modes, type BlockState, type Mode } from "@/features/perabel/solo/blocks/block-engine";

const tones: Record<Mode, string> = { classic: BLOCK_COLORS[0], sprint: BLOCK_COLORS[1], marathon: BLOCK_COLORS[2], rising: BLOCK_COLORS[4] };
export const formatTime = (seconds: number) => Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
/** After a game the hands are still on the keys, so nothing is chosen for a moment. */
const GUARD_MS = 700;

function bestOf(id: Mode, bests: Bests) {
  const best = bests[id];
  return best === undefined ? "–" : modes[id].target ? formatTime(best) : best.toLocaleString();
}

/** The choice of modes before a game, after it, and while it rests. It is drawn on the screen of the machine; this one is unseen, for the keyboard and for screen readers. */
export function BlockMenu({ kind, ready, state, bests, record, box, onShow, onStart, onResume }: {
  kind: "first" | "over" | "paused";
  /** The loading screen is gone. */
  ready: boolean;
  state: BlockState;
  bests: Bests;
  record: boolean;
  box: RefObject<HTMLDivElement | null>;
  /** Hears what the machine shows on its screen. */
  onShow: (menu: Menu | null) => void;
  onStart: (mode: Mode) => void;
  onResume: () => void;
}) {
  const t = useTranslation(), opened = useRef(0);
  const { target } = modes[state.mode], title = kind === "first" ? "모드 선택" : kind === "paused" ? "일시 정지" : target && state.lines >= target ? "목표 달성" : "게임 종료";
  useEffect(() => { opened.current = performance.now(); box.current?.focus({ preventScroll: true }); }, [kind, box]);
  // Nothing takes the focus behind the loading screen, so it comes here afterwards, unless the player is busy elsewhere.
  useEffect(() => { if (ready && document.activeElement === document.body) box.current?.focus({ preventScroll: true }); }, [ready, box]);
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
    <div ref={box} role="dialog" aria-labelledby="block-menu-title" tabIndex={-1} onKeyDown={keys}
      onFocus={event => setActive([...event.currentTarget.querySelectorAll("button")].indexOf(event.target as unknown as HTMLButtonElement))}>
      <h2 id="block-menu-title">{t(title)}</h2>
      {record && <p>{t("최고 기록이에요!")}</p>}
      {kind !== "first" && <dl>{played.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
      {kind === "paused" && <button type="button" onClick={onResume}>{t("계속하기")}</button>}
      {(Object.keys(modes) as Mode[]).map(id => (
        <button key={id} type="button" onClick={event => { if (!early(event)) onStart(id); }}>{t(modes[id].label)} {t(modes[id].target ? "최고 기록" : "최고 점수")} {bestOf(id, bests)}</button>
      ))}
    </div>
  );
}
