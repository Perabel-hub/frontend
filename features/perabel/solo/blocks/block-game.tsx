"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, Repeat2, RotateCcw, RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { useTranslation } from "@/features/i18n/language-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { GuideWindow } from "@/features/perabel/guide/guide-window";
import { guideOf } from "@/features/perabel/room/warm-game";
import { useWarm } from "@/features/perabel/shared/warm";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import { KEY, valueAt } from "@/features/perabel/solo/blocks/arcade/menu-page";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import { saveBlockBest, useBlockBests } from "@/features/perabel/solo/blocks/block-best";
import { callOf } from "@/features/perabel/solo/blocks/block-calls";
import { saveBlockTheme, themes, useBlockTheme } from "@/features/perabel/solo/blocks/block-theme";
import { INSTANT, labels } from "@/features/perabel/solo/blocks/block-controls";
import { BlockLoading, BlockMissing } from "@/features/perabel/solo/blocks/block-loading";
import { BlockMenu, formatTime, useBlockMenu } from "@/features/perabel/solo/blocks/block-menu";
import { isWon, modes, SAMPLE, levelOf, type BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { blockEffects, type BlockEffect } from "@/features/perabel/solo/blocks/block-effects";
import { useBlockEffects } from "@/features/perabel/solo/blocks/use-block-effects";
import { useBlockGame } from "@/features/perabel/solo/blocks/use-block-game";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/solo/blocks/block-game.css";
import "@/features/perabel/solo/blocks/block-themes.css";
import "@/features/perabel/solo/blocks/block-pads.css";

/** The 3D engine is only needed in the browser. */
const Arcade3D = dynamic(() => import("@/features/perabel/solo/blocks/arcade/arcade-3d").then(module => module.Arcade3D), { ssr: false, loading: () => null });
/** Only an administrator ever loads the list of shows. */
const EffectsPanel = dynamic(() => import("@/features/perabel/effects/effects-panel").then(module => module.EffectsPanel<BlockEffect>), { ssr: false });
/** What the menu of the machine opens. */
const ahead = [guideOf("petris"), ...themes.map(each => `/petris/themes/${each}.webp`)];
const icons = { left: ArrowLeft, right: ArrowRight, down: ArrowDown, drop: ArrowDownToLine,
  counter: RotateCcw, turn: RotateCw, hold: Repeat2 };
const padOrder: Exclude<BlockAction, "flip">[] = ["counter", "hold", "turn", "left", "down", "right", "drop"];
/** Browsers that tell how much memory there is do so in whole GB. */
/** Nothing lies on the board until it is known which game the server deals: rows from below would change before the eyes of the player. */
const EMPTY: readonly number[] = SAMPLE.map(() => 0);
const scarce = () => typeof navigator !== "undefined" && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2;

export function BlockGame() {
  const t = useTranslation(), router = useRouter(), { authenticated, isAdmin } = useAuthSession(), [reading, setReading] = useState(false);
  useWarm(ahead);
  const { state: played, round, ready: resting, dealing, placed, countdown, running, paused, impact: hit, start, pause, resume, leave, press, release, sound, watch, setPlace, settings: preferences } = useBlockGame(authenticated);
  const theme = useBlockTheme(), { run: staged, open: openEffects, close: closeEffects, show } = useBlockEffects(sound, preferences.controls.volume, theme);
  /** A show takes the place of the board, but never counts as a game. */
  const { state, impact } = staged ?? { state: played, impact: hit }, ready = resting && !staged;
  const bests = useBlockBests(), { mode } = state, best = bests[mode] ?? 0;
  const { target, limit } = modes[mode], won = state.over && isWon(state);
  /** What this game is worth: points, or seconds once the goal of a race is reached. */
  const result = staged || !state.over ? 0 : !target ? state.score : won ? state.elapsed : 0;
  useEffect(() => { saveBlockBest(mode, result); }, [mode, result]);
  /** In a game for points the best result falls while it is played, in a race at its end. */
  const record = !staged && best > 0 && (target ? won && state.elapsed < best : state.score > best);
  const kind = staged ? null : ready ? "first" : state.over ? "over" : paused ? "paused" : null;

  const view3d = useView3D(), { bright } = view3d;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const { quality, unavailable } = view3d;
  const [spared, setSpared] = useState(scarce), [hydrated, setHydrated] = useState(false);
  // The level of the graphics is only known in the browser.
  useEffect(() => { const frame = requestAnimationFrame(() => setHydrated(true)); return () => cancelAnimationFrame(frame); }, []);
  const id = `${quality} ${spared}`, [made, setMade] = useState({ id: "", share: 0 });
  /** How much of the chosen place is there, and whether the loading screen still fades away. */
  const share = made.id === id ? made.share : 0, loading = share < 1 && !unavailable, [shut, setShut] = useState(true);
  if (loading && !shut) setShut(true);
  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => setShut(false), 600);
    return () => clearTimeout(timer);
  }, [loading]);
  const away = !round || !!kind || !!staged || loading || unavailable;
  // Nobody can play what is not seen.
  useEffect(() => { if (loading || unavailable) pause(); }, [loading, unavailable, pause]);
  const turned = useRef({ azimuth: 0, polar: 0, zoom: 1 });
  const onCabinet = useCallback((cabinet: Parameters<ComponentProps<typeof Arcade3D>["onCabinet"]>[0]) => {
    watch(cabinet?.press ?? null);
  }, [watch]);
  useEffect(() => { setPlace(theme); }, [setPlace, theme]);
  const call = useMemo(() => impact && callOf(impact, t), [impact, t]);

  const volume = preferences.controls.volume;
  const menu = useBlockMenu({ kind, round, state, bests, settings: preferences, view3d, theme, onResume: resume, onLeave: leave, onStart: start, placed, member: authenticated,
    onGuide: () => setReading(true), onExit: () => router.push("/"), onLogin: () => router.push("/login?next=%2Fsolo%2Fpetris"),
    onEffects: isAdmin ? openEffects : undefined,
    onTheme: next => { saveBlockTheme(next); sound.play("select", volume, { theme: next }); },
    onSelect: useCallback(() => { sound.unlock(volume); sound.play("select", volume, { theme }); }, [sound, volume, theme]),
    onTry: value => { sound.unlock(value); sound.play("drop", value, { theme }); } });
  /** What happens in the place by itself is as loud as the place; the whale that a great clear calls is an effect of the game. */
  const onHeard: Tell = (what, side) => { const called = what === "breach" || what === "crash" || what === "bell"; if (called || running) sound.happen(what, side, called ? volume : preferences.controls.ambience, theme); };
  const box = useRef<HTMLDivElement>(null), [active, setActive] = useState(-1);
  function openMenu() {
    if (!round || loading) return;
    pause();
    sound.unlock(volume);
    sound.play("open", volume, { theme });
  }

  const level = levelOf(state), { lines, score } = state, time = target || limit ? state.elapsed : 0;
  const readings = useMemo((): Reading[] => {
    const rows = { label: t("지운 줄"), value: target ? `${lines}/${target}` : String(lines), color: "#70f4ff", share: target ? lines / target : lines % 10 / 10 };
    const points = { label: t("점수"), value: score.toLocaleString(), color: "#ffd666" }, most = { label: t("최고 점수"), value: Math.max(best, score).toLocaleString(), color: "#ff91cb" };
    if (target) return [{ label: t("경과 시간"), value: formatTime(time), color: "#ff91cb" }, rows];
    if (limit) return [{ label: t("남은 시간"), value: formatTime(Math.max(0, limit - time)), color: limit - time <= 10 ? "#ff6a7d" : "#a6ffca", share: 1 - time / limit }, points, rows, most];
    return [points, rows, { label: t("단계"), value: String(level), color: "#a6ffca" }, most];
  }, [t, target, limit, lines, score, level, time, best]);
  const { board, above, piece, held, canHold, queue, landed, risen, combo, over } = state, instant = preferences.controls.speed >= INSTANT;
  const blocks = useMemo((): Blocks => ({ board: ready ? SAMPLE : dealing ? EMPTY : board, above, piece: ready || over || dealing ? null : piece, held, canHold, queue: dealing ? [] : queue, landed, risen, combo, over, won, instant, record }),
    [record, won, instant, ready, dealing, board, above, piece, held, canHold, queue, landed, risen, combo, over]);
  const { reaction, particles, shake, still } = preferences.controls;
  const lively = useMemo(() => ({ reaction: reaction / 100, particles: [.35, .7, 1][particles], shake, still }), [reaction, particles, shake, still]);
  const words = useMemo(() => ({ hold: t("홀드"), next: t("다음"), menu: t("메뉴") }), [t]);

  return (
    <div className="pb-lobby-shell">
      <PerabelHeader tucked />
      <main className="pb-page pb-lobby block-page" data-theme={theme}
        style={{ "--shade": Math.max(0, 1 - bright / 100), "--shine": Math.max(1, bright / 100) } as CSSProperties}>
        {slot && hydrated && !unavailable && (
          <div className="block-arcade">
            <Arcade3D key={id} slot={slot} quality={quality} theme={theme} all={!spared} words={words} label={`${t("아케이드 게임기")}: ${t("페트리스 게임판")}`} turned={turned}
              blocks={blocks} readings={readings} count={countdown} impact={impact} call={call} lively={lively} menu={menu && { ...menu, active }} onCabinet={onCabinet}
              onPoint={at => box.current?.querySelectorAll<HTMLElement>("button, input")[at]?.focus({ preventScroll: true })}
              onPick={at => { if (at === KEY) openMenu(); else menu?.items[at]?.press?.(); }}
              onSlide={(at, share, done) => { const slide = menu?.items[at]?.slide; slide?.to(valueAt(slide, share), done); }}
              onHeard={onHeard}
              onProgress={share => setMade({ id, share })}
              onLost={() => { if (spared) view3d.markUnavailable(); else setSpared(true); }} />
          </div>
        )}
        {/* The machine fills this part of the page. What it shows is said here once more for the keyboard and for screen readers. */}
        <div className="block-stage" ref={setSlot} inert={loading}>
          <h1 className="sr-only">{t("페트리스")}</h1>
          <div className="block-words">
            {countdown > 0 && <p role="status">{countdown}</p>}
            <dl>{readings.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            {menu ? <BlockMenu menu={menu} ready={!loading} box={box} onActive={setActive} /> : <button type="button" tabIndex={-1} onClick={openMenu}>{t("메뉴")}</button>}
          </div>
        </div>
        {/* The buttons are only there while there is a block to move. Their place stays free, so that the board does not jump. */}
        <div className="block-pads" data-away={away ? "" : undefined}>
          {padOrder.map(action => {
            const Icon = icons[action];
            return <button type="button" key={action} aria-label={t(labels[action])} disabled={!running || loading} data-action={action}
              onPointerDown={event => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                event.currentTarget.dataset.down = "";
                press(String(event.pointerId), action);
              }}
              onLostPointerCapture={event => { delete event.currentTarget.dataset.down; release(String(event.pointerId)); }}
              onContextMenu={event => event.preventDefault()}
              onClick={event => {
                if (event.detail === 0) { press("pad", action); release("pad"); }
              }}>
              <Icon />
            </button>;
          })}
        </div>
        {staged && <EffectsPanel effects={blockEffects} current={staged.effect} disabled={loading} closeLabel={t("메뉴로 돌아가기")} onPlay={show} onClose={closeEffects} />}
        {unavailable ? <BlockMissing /> : (loading || shut) && <BlockLoading share={loading ? Math.min(.99, share) : 1} theme={theme} />}
      </main>
      {/* The page lets every press through to the machine, and a popup in it would do the same. */}
      {reading && <GuideWindow type="petris" onClose={() => setReading(false)} />}
    </div>
  );
}
