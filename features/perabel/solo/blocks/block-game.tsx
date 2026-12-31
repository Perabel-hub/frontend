"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, Repeat2, RotateCcw, RotateCw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import type { Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import { saveBlockBest, useBlockBests } from "@/features/perabel/solo/blocks/block-best";
import { callOf } from "@/features/perabel/solo/blocks/block-calls";
import { saveBlockTheme, useBlockTheme } from "@/features/perabel/solo/blocks/block-theme";
import { labels } from "@/features/perabel/solo/blocks/block-controls";
import { BlockLoading, BlockMissing } from "@/features/perabel/solo/blocks/block-loading";
import { BlockMenu, formatTime } from "@/features/perabel/solo/blocks/block-menu";
import { BlockNav } from "@/features/perabel/solo/blocks/block-nav";
import { BlockSettings } from "@/features/perabel/solo/blocks/block-settings";
import { modes, SAMPLE, levelOf, type BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import { useBlockGame } from "@/features/perabel/solo/blocks/use-block-game";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/solo/blocks/block-game.css";
import "@/features/perabel/solo/blocks/block-themes.css";

/** The 3D engine is only needed in the browser. */
const Arcade3D = dynamic(() => import("@/features/perabel/solo/blocks/arcade/arcade-3d").then(module => module.Arcade3D), { ssr: false });

const icons = { left: ArrowLeft, right: ArrowRight, down: ArrowDown, drop: ArrowDownToLine,
  counter: RotateCcw, turn: RotateCw, hold: Repeat2 };
const padOrder: Exclude<BlockAction, "flip">[] = ["counter", "hold", "turn", "left", "down", "right", "drop"];
/** Browsers that tell how much memory there is do so in whole GB. */
const scarce = () => typeof navigator !== "undefined" && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2;

export function BlockGame() {
  const t = useTranslation();
  const { state, ready, countdown, running, paused, impact, start, pause, resume, press, release, sound, watch, setPlace, settings: preferences } = useBlockGame();
  const [settings, setSettings] = useState(false);
  const bests = useBlockBests(), { mode } = state, best = bests.classic ?? 0;
  const { target } = modes[mode];
  const seconds = state.elapsed;
  /** What this game is worth: points, or seconds once the goal of a race is reached. */
  const result = !state.over ? 0 : !target ? state.score : state.lines >= target ? state.elapsed : 0;
  useEffect(() => { saveBlockBest(mode, result); }, [mode, result]);
  const menu = ready ? "first" : state.over ? "over" : paused ? "paused" : null;

  const box = useRef<HTMLDivElement>(null), [choice, setChoice] = useState<Menu | null>(null);
  const buttons = () => box.current?.querySelectorAll("button");

  const view3d = useView3D(), { bright } = view3d;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const theme = useBlockTheme(), { quality, unavailable } = view3d;
  /** All places are made at the start. A device that cannot hold them gets one at a time. */
  const [spared, setSpared] = useState(scarce), [hydrated, setHydrated] = useState(false);
  // The level of the graphics is only known in the browser.
  useEffect(() => { const frame = requestAnimationFrame(() => setHydrated(true)); return () => cancelAnimationFrame(frame); }, []);
  const id = `${quality} ${spared}`, [progress, setProgress] = useState({ id: "", share: 0 }), share = progress.id === id ? progress.share : 0;
  const turned = useRef({ azimuth: 0, polar: 0, zoom: 1 }), home = useRef<(() => void) | null>(null);
  const onCabinet = useCallback((cabinet: Parameters<ComponentProps<typeof Arcade3D>["onCabinet"]>[0]) => {
    home.current = cabinet?.resetView ?? null;
    watch(cabinet?.press ?? null);
  }, [watch]);
  /** The loading screen stays a moment longer to fade away. */
  const loading = share < 1, [shut, setShut] = useState(true);
  if (loading && !shut) setShut(true);
  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => setShut(false), 520);
    return () => clearTimeout(timer);
  }, [loading]);
  useEffect(() => { setPlace(theme); }, [setPlace, theme]);
  const call = useMemo(() => impact && callOf(impact, t), [impact, t]);

  const level = levelOf(state);
  const readings = useMemo((): Reading[] => {
    const lines = { label: t("지운 줄"), value: target ? `${state.lines}/${target}` : String(state.lines), color: "#70f4ff", share: target ? state.lines / target : state.lines % 10 / 10 };
    const score = { label: t("점수"), value: state.score.toLocaleString(), color: "#ffd666" };
    return target
      ? [{ label: t("경과 시간"), value: formatTime(seconds), color: "#ff91cb" }, lines]
      : [score, lines, { label: t("단계"), value: String(level), color: "#a6ffca" }, { label: t("최고 점수"), value: Math.max(best, state.score).toLocaleString(), color: "#ff91cb" }];
  }, [t, target, state.lines, state.score, level, seconds, best]);
  const { board, above, piece, held, canHold, queue, landed, risen, combo, over } = state;
  const blocks = useMemo((): Blocks => ({ board: ready ? SAMPLE : board, above, piece: ready || over ? null : piece, held, canHold, queue, landed, risen, combo, won: over && !!target && state.lines >= target }),
    [target, state.lines, ready, board, above, piece, held, canHold, queue, landed, risen, combo, over]);
  const words = useMemo(() => ({ hold: t("홀드"), next: t("다음") }), [t]);

  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className="pb-page pb-lobby block-page" data-theme={theme}
        style={{ "--shade": Math.max(0, 1 - bright / 100), "--shine": Math.max(1, bright / 100) } as CSSProperties}>
        {slot && hydrated && !unavailable && (
          <div className="block-arcade">
            <Arcade3D key={id} slot={slot} quality={quality} theme={theme} all={!spared} words={words} label={`${t("아케이드 게임기")}: ${t("페트리스 게임판")}`} turned={turned}
              blocks={blocks} readings={readings} count={countdown} impact={impact} call={call} menu={choice} onPoint={at => buttons()?.[at]?.focus({ preventScroll: true })} onPick={at => buttons()?.[at]?.click()} onCabinet={onCabinet}
              onProgress={(made, of) => { setProgress({ id, share: of ? made / of : 1 }); if (made < of) pause(); }}
              onLost={() => { if (spared) view3d.markUnavailable(); else setSpared(true); }} />
          </div>
        )}
        <BlockNav view3d={view3d} theme={theme} onTheme={saveBlockTheme} onReset={() => home.current?.()} onSettings={() => { pause(); setSettings(true); }} />
        {/* The machine fills this part of the page. What it shows is said here once more for the keyboard and for screen readers. */}
        <div className="block-stage" ref={setSlot} inert={loading}>
          <div className="block-words">
            {countdown > 0 && <p role="status">{countdown}</p>}
            <dl>{readings.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            {menu && <BlockMenu key={menu} kind={menu} ready={!loading} state={state} bests={bests} record={result > 0 && result === bests[mode]} box={box} onShow={setChoice} onStart={start} onResume={resume} />}
          </div>
        </div>
        <div className="block-pads">
          {padOrder.map(action => {
            const Icon = icons[action];
            return <button type="button" key={action} aria-label={t(labels[action])} disabled={!running || loading} data-action={action}
              onPointerDown={event => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                press(String(event.pointerId), action);
              }}
              onLostPointerCapture={event => release(String(event.pointerId))}
              onContextMenu={event => event.preventDefault()}
              onClick={event => {
                if (event.detail === 0) { press("pad", action); release("pad"); }
              }}>
              <Icon size={21} />
            </button>;
          })}
        </div>
        {unavailable ? <BlockMissing /> : (loading || shut) && <BlockLoading share={loading ? Math.min(.99, share) : 1} leaving={!loading} />}
        {settings && <BlockSettings settings={preferences} close={() => setSettings(false)} preview={volume => { sound.unlock(volume); sound.play("drop", volume, { theme }); }} />}
      </main>
    </div>
  );
}
