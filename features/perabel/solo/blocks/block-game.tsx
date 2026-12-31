"use client";
import { useAuthSession } from "@/features/auth/use-auth-session";
import dynamic from "next/dynamic";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, Play, Repeat2, RotateCcw, RotateCw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import type { Cover } from "@/features/perabel/solo/blocks/arcade/cover";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import { saveBlockBest, useBlockBest } from "@/features/perabel/solo/blocks/block-best";
import { callOf } from "@/features/perabel/solo/blocks/block-calls";
import { saveBlockTheme, useBlockTheme, type Theme } from "@/features/perabel/solo/blocks/block-theme";
import { actions, keyName, labels } from "@/features/perabel/solo/blocks/block-controls";
import { BlockNav } from "@/features/perabel/solo/blocks/block-nav";
import { BlockSettings } from "@/features/perabel/solo/blocks/block-settings";
import {
  modes, type Mode, BLOCK_COLORS, COLUMNS, PREVIEWS, ROWS, SAMPLE, landing, levelOf, pieceCells, shapeCells, type BlockAction, type BlockState,
} from "@/features/perabel/solo/blocks/block-engine";
import { useBlockGame, type Impact } from "@/features/perabel/solo/blocks/use-block-game";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/solo/blocks/block-game.css";
import "@/features/perabel/solo/blocks/block-themes.css";

/** The 3D engine is downloaded only by players who turn it on. */
const Arcade3D = dynamic(() => import("@/features/perabel/solo/blocks/arcade/arcade-3d").then(module => module.Arcade3D), { ssr: false });

const icons = { left: ArrowLeft, right: ArrowRight, down: ArrowDown, drop: ArrowDownToLine,
  counter: RotateCcw, turn: RotateCw, hold: Repeat2 };
const padOrder: Exclude<BlockAction, "flip">[] = ["counter", "hold", "turn", "left", "down", "right", "drop"];
const formatTime = (seconds: number) => Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
const tint = (kind: number) => ({ "--tile": BLOCK_COLORS[kind - 1] } as CSSProperties);

function Cells({ state, ready }: { state: BlockState; ready: boolean }) {
  const piece = new Set(pieceCells(state.piece).map(([x, y]) => y * COLUMNS + x));
  const ghost = new Set(pieceCells(landing(state)).map(([x, y]) => y * COLUMNS + x));
  return state.board.map((cell, index) => {
    const active = !ready && !state.over && piece.has(index);
    const kind = ready ? SAMPLE[index] : active ? state.piece.kind : cell;
    const shadow = !ready && !state.over && !kind && ghost.has(index);
    return <i key={index} data-block={kind || undefined} data-active={active || undefined} data-ghost={shadow || undefined}
      style={kind || shadow ? tint(kind || state.piece.kind) : undefined} />;
  });
}

function Preview({ kind, gold = false }: { kind: number | null; gold?: boolean }) {
  const cells = kind ? shapeCells(kind) : [];
  const width = Math.max(...cells.map(([x]) => x)) + 1;
  return (
    <div className="block-preview" aria-hidden="true" style={kind ? tint(gold ? 2 : kind) : undefined}>
      {!kind && <Repeat2 size={23} />}
      {cells.map(([x, y]) => <i key={x + "-" + y} data-block={kind}
        style={{ left: (x + (4 - width) / 2) * 25 + "%", top: (kind === 1 ? 25 : y * 50) + "%" }} />)}
    </div>
  );
}

const ImpactFX = memo(function ImpactFX({ impact, call, theme }: { impact: Impact; call: ReturnType<typeof callOf>; theme: Theme }) {
  const { end, cleared, distance, points, hard } = impact;
  const cells = pieceCells(end);
  const bottom = Math.max(...cells.map(([, y]) => y));
  const center = (Math.min(...cells.map(([x]) => x)) + Math.max(...cells.map(([x]) => x)) + 1) / 2;
  const row = (y: number) => 100 * y / ROWS + "%";
  return (
    <div className="block-impact" aria-hidden="true" style={tint(end.kind)}>
      {cells.map(([x, y]) => (
        <span key={x + "-" + y} className="block-flash" style={{ left: x * 10 + "%", top: row(y) }}>
          {distance > 0 && <i style={{ height: distance * 100 + "%" }} />}
        </span>
      ))}
      {cleared.map((y, cut) => <span key={y} className="block-clear" style={{ top: row(y), "--cut": cut, "--fall": ROWS - y } as CSSProperties}>
        {theme === "sea" && Array.from({ length: COLUMNS }, (_, x) => <i key={x} style={{ left: x * 10 + "%", animationDelay: Math.abs(x - 4.5) * 18 + x * 37 % 50 + "ms" }} />)}
        {theme === "dojo" && <><i /><i /></>}
      </span>)}
      {(cleared.length ? cleared : [bottom]).map(y => {
        const burst = cleared.length > 0, falls = burst && theme === "sea";
        const count = burst ? 18 : hard ? 14 : 6;
        return <div key={"sparks-" + y} className="block-sparks" style={{ top: row(y + .7) }}>
          {Array.from({ length: count }, (_, i) => {
            const angle = (i + .5) * Math.PI / count;
            const reach = (hard || burst ? 12 : 5) + (i * 7 % 9);
            return <i key={i} style={{
              left: (burst ? (i + .5) / count : center / COLUMNS) * 100 + "%",
              "--dx": Math.cos(angle) * reach + "cqw",
              "--dy": Math.sin(angle) * reach * (falls ? 2.4 : -1) + "cqw",
              animationDelay: (i * 19 % 65) + "ms",
            } as CSSProperties} />;
          })}
        </div>;
      })}
      {impact.spin && <span className="block-whirl" style={{ left: center * 10 + "%", top: row(bottom) }}><i /><i /></span>}
      {(cleared.length > 0 || impact.spin) && <b data-call={call ? "" : undefined} style={{ top: row(Math.min(ROWS - 4, Math.max(3, (cleared[0] ?? bottom) - 2))) }}>
        {call && <strong>{call.name}</strong>}+{points.toLocaleString()}{call?.extra && <small>{call.extra}</small>}
      </b>}
    </div>
  );
});

export function BlockGame() {
  const { userId } = useAuthSession();
  return <BlockSession key={userId} userId={userId} />;
}

function BlockSession({ userId }: { userId: string | null }) {
  const t = useTranslation();
  const { state, ready, countdown, running, impact, start, press, release, sound, watch, setPlace, settings: preferences } = useBlockGame(userId);
  const [settings, setSettings] = useState(false);
  const best = useBlockBest();
  const [mode, setMode] = useState<Mode>("classic");
  const { target } = modes[mode];
  const seconds = state.elapsed;
  const title = target && state.lines >= target ? "목표 달성" : "게임 종료";
  useEffect(() => {
    if (state.over && state.mode === "classic") saveBlockBest(state.score);
  }, [state.over, state.mode, state.score]);

  const view3d = useView3D(), { bright } = view3d;
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const theme = useBlockTheme(), scene = `${theme} ${view3d.quality}`;
  const [shown, setShown] = useState("");
  const home = useRef<(() => void) | null>(null);
  const onCabinet = useCallback((cabinet: Parameters<ComponentProps<typeof Arcade3D>["onCabinet"]>[0]) => {
    home.current = cabinet?.resetView ?? null;
    watch(cabinet?.press ?? null);
  }, [watch]);
  // The flat game stays until the first picture of the cabinet is complete.
  const standing = view3d.enabled && shown === scene;
  if (shown && !view3d.enabled) setShown("");
  useEffect(() => { setPlace(theme); }, [setPlace, theme]);
  const call = useMemo(() => impact && callOf(impact, t), [impact, t]);

  const readings = useMemo((): Reading[] => {
    const lines = { label: t("지운 줄"), value: target ? `${state.lines}/${target}` : String(state.lines), color: "#70f4ff", share: target ? state.lines / target : state.lines % 10 / 10 };
    const score = { label: t("점수"), value: state.score.toLocaleString(), color: "#ffd666" };
    return target
      ? [{ label: t("경과 시간"), value: formatTime(seconds), color: "#ff91cb" }, lines, score]
      : [score, lines, { label: t("단계"), value: String(levelOf(state)), color: "#a6ffca" }, { label: t("최고 점수"), value: Math.max(best, state.score).toLocaleString(), color: "#ff91cb" }];
  }, [t, target, state, seconds, best]);
  const blocks = useMemo((): Blocks => ({
    board: ready ? SAMPLE : state.board, piece: ready || state.over ? null : state.piece,
    held: state.held, canHold: state.canHold, queue: state.queue, landed: state.landed, risen: state.risen,
  }), [ready, state]);
  const ended = state.over, record = ended && state.mode === "classic" && state.score > 0 && state.score >= best;
  const cover = useMemo((): Cover | null => {
    if (countdown) return { count: countdown };
    if (!ready && !ended) return null;
    return {
      title: ended ? t(title) : "", name: t(modes[mode].label), emblem: ready, button: t(ready ? "시작하기" : "다시 하기"),
      lines: ready ? [t(modes[mode].text)] : [
        ...(target ? [`${t("경과 시간")} ${formatTime(seconds)}`] : []), `${t("점수")} ${state.score.toLocaleString()}`, ...(record ? [t("최고 기록이에요!")] : []),
      ],
    };
  }, [countdown, ready, ended, title, mode, target, seconds, state.score, record, t]);
  const words = useMemo(() => ({ hold: t("홀드"), next: t("다음") }), [t]);
  const high = !ready && !state.over && state.board.slice(0, COLUMNS * 5).some(Boolean);

  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className="pb-page pb-lobby block-page" data-theme={theme} data-view={standing ? "3d" : "flat"}
        style={{ "--shade": Math.max(0, 1 - bright / 100), "--shine": Math.max(1, bright / 100) } as CSSProperties}>
        {view3d.enabled && stage && (
          <div className="block-arcade" data-shown={standing}>
            <Arcade3D key={scene} slot={stage} quality={view3d.quality} theme={theme} words={words} label={`${t("아케이드 게임기")}: ${t("테트리스 게임판")}`}
              blocks={blocks} readings={readings} cover={cover} impact={impact} call={call} onCabinet={onCabinet} onStart={() => start(mode)}
              onReady={() => setShown(scene)} onUnavailable={view3d.markUnavailable} />
          </div>
        )}
        <BlockNav mode={mode} playing={running} view3d={view3d} theme={theme} onTheme={saveBlockTheme} onReset={() => home.current?.()} onSettings={() => setSettings(true)}
          onMode={id => {
            if (id === mode) return;
            setMode(id);
            if (!ready) start(id);
          }} />
        <div className="block-stage" ref={setStage}>
          <div className="block-game">
            <div className="block-card block-hold" aria-label={t("홀드")} role="group" data-locked={!state.canHold}>
              <h2>{t("홀드")}</h2>
              <Preview kind={state.held} />
            </div>
            <div className="block-frame" data-high={high || undefined}>
              <div className="block-board" role="img" aria-label={t("테트리스 게임판")} data-ready={ready}
                data-hit={impact && (impact.hard || impact.cleared.length) ? state.landed % 2 : undefined}>
                {!standing && <Cells state={state} ready={ready} />}
                {!standing && impact && <ImpactFX key={state.landed} impact={impact} call={call} theme={theme} />}
              </div>
              {countdown > 0 && <div className="block-cover block-count" role="status"><b key={countdown}>{countdown}</b></div>}
              {(ready || state.over) && (
                <div className="block-cover" role="status" data-ready={ready}>
                  {ready && <div className="block-emblem" aria-hidden="true"><Preview kind={3} gold /></div>}
                  {state.over && <strong>{t(title)}</strong>}
                  <b>{t(modes[mode].label)}</b>
                  {ready && <p>{t(modes[mode].text)}</p>}
                  {state.over && target > 0 && <p>{t("경과 시간")} <b>{formatTime(seconds)}</b></p>}
                  {state.over && <p>{t("점수")} <b>{state.score.toLocaleString()}</b></p>}
                  {record && <p>{t("최고 기록이에요!")}</p>}
                  <button type="button" onClick={() => start(mode)}>
                    <Play size={17} fill="currentColor" />{t(ready ? "시작하기" : "다시 하기")}
                  </button>
                </div>
              )}
            </div>
            <div className="block-card block-next" role="group" aria-label={t("다음")}>
              <h2>{t("다음")}</h2>
              {state.queue.slice(0, PREVIEWS).map((kind, index) => <div className="block-slot" key={index}>
                <Preview kind={kind} />
              </div>)}
            </div>
            <dl className="block-card block-score">
              {readings.map(({ label, value, color, share }) => (
                <div key={label} style={{ "--lit": color } as CSSProperties}>
                  <dt>{label}</dt><dd>{value}</dd>
                  {share !== undefined && <i aria-hidden="true" style={{ "--share": share } as CSSProperties} />}
                </div>
              ))}
            </dl>
            <section className="block-card block-guide" aria-label={t("조작 키")}>
              <h2>{t("조작 키")}</h2>
              <ul>{actions.map(action => <li key={action}><span>{t(labels[action])}</span><kbd>{keyName(preferences.controls.keys[action])}</kbd></li>)}</ul>
            </section>
          </div>
        </div>
        <div className="block-pads">
          {padOrder.map(action => {
            const Icon = icons[action];
            return <button type="button" key={action} aria-label={t(labels[action])} disabled={!running} data-action={action}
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
        {settings && <BlockSettings settings={preferences} key={preferences.status} close={() => setSettings(false)} preview={volume => { sound.unlock(volume); sound.play("drop", volume); }} />}
      </main>
    </div>
  );
}
