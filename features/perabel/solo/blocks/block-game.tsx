"use client";
import { useAuthSession } from "@/features/auth/use-auth-session";
import dynamic from "next/dynamic";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, Play, Repeat2, RotateCcw, RotateCw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import type { Cover } from "@/features/perabel/solo/blocks/arcade/cover";
import { flatSize, tall, waitingAt, wide, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import { saveBlockBest, useBlockBest } from "@/features/perabel/solo/blocks/block-best";
import { callOf, type Call } from "@/features/perabel/solo/blocks/block-calls";
import { saveBlockTheme, useBlockTheme, type Theme } from "@/features/perabel/solo/blocks/block-theme";
import { labels } from "@/features/perabel/solo/blocks/block-controls";
import { BlockNav } from "@/features/perabel/solo/blocks/block-nav";
import { BlockSettings } from "@/features/perabel/solo/blocks/block-settings";
import {
  modes, type Mode, BLOCK_COLORS, COLUMNS, PREVIEWS, ROWS, SAMPLE, landing, levelOf, pieceCells, shapeCells, type BlockAction,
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
const GOLD = { "--tile": BLOCK_COLORS[1] } as CSSProperties;
const tint = (kind: number) => ({ "--tile": BLOCK_COLORS[kind - 1] } as CSSProperties);

/** Where things lie on the front, on a wide screen and on an upright one. One em is one cell of the board, as one unit is on the machine. */
type Box = { left: number; top: number; width: number; height: number };
const boxOf = ({ w, h }: Layout, pane: Pane): Box => ({ left: w / 2 + pane.x - pane.w / 2, top: h / 2 - pane.y - pane.h / 2, width: pane.w, height: pane.h });
const sized = (of: (layout: Layout) => Record<string, number | string>) => Object.fromEntries(
  ([["wide", wide], ["tall", tall]] as const).flatMap(([name, layout]) => Object.entries(of(layout)).map(([key, value]) => [`--${name}-${key}`, value]))) as CSSProperties;
const paned = (pick: (layout: Layout) => Pane) => sized(layout => boxOf(layout, pick(layout)));
const spots = {
  game: sized(layout => ({ cell: flatSize(layout), width: layout.w, height: layout.h, small: layout.small })),
  board: paned(layout => layout.board), hold: paned(layout => layout.hold), next: paned(layout => layout.next), score: paned(layout => layout.score),
  spare: [0, 1].map(at => paned(layout => layout.spare[at] ?? { x: 0, y: 0, w: 0, h: 0 })),
  waiting: Array.from({ length: PREVIEWS }, (_, at) => sized(layout => waitingAt(layout, at))),
};

const Cells = memo(function Cells({ board, piece }: Pick<Blocks, "board" | "piece">) {
  const at = (cells: ReturnType<typeof pieceCells>) => new Set(cells.map(([x, y]) => y * COLUMNS + x));
  const falling = at(piece ? pieceCells(piece) : []), ghost = at(piece ? pieceCells(landing({ board, piece })) : []);
  return board.map((cell, index) => {
    const active = falling.has(index), kind = active ? piece!.kind : cell, shadow = !kind && ghost.has(index);
    return <i key={index} data-block={kind || undefined} data-active={active || undefined} data-ghost={shadow || undefined}
      style={kind || shadow ? tint(kind || piece!.kind) : undefined} />;
  });
});

/** A waiting block around a point. */
const Waiting = memo(function Waiting({ kind, spot }: { kind: number; spot?: CSSProperties }) {
  const cells = shapeCells(kind), xs = cells.map(([x]) => x), ys = cells.map(([, y]) => y);
  const middle = [(Math.min(...xs) + Math.max(...xs) + 1) / 2, (Math.min(...ys) + Math.max(...ys) + 1) / 2];
  return (
    <div className="block-waiting" aria-hidden="true" style={{ ...tint(kind), ...spot }}>
      {cells.map(([x, y]) => <i key={x + "-" + y} data-block={kind} style={{ left: x - middle[0] + "em", top: y - middle[1] + "em" }} />)}
    </div>
  );
});

const ImpactFX = memo(function ImpactFX({ impact, call, theme }: { impact: Impact; call: Call | null; theme: Theme }) {
  const { end, cleared, distance, points, hard, combo, perfect } = impact;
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
        {theme === "sea" && Array.from({ length: COLUMNS }, (_, x) => <i key={x} style={{ left: x * 10 + "%", animationDelay: Math.abs(x - 4.5) * 6 + x * 37 % 24 + "ms" }} />)}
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
      {combo > 1 && <div className="block-streak">{Array.from({ length: Math.min(26, 6 + combo * 3) }, (_, i) => <i key={i} style={{
        [i % 2 ? "right" : "left"]: "0", top: 30 + i * 37 % 70 + "%", animationDelay: i * 23 % 140 + "ms", "--dx": (i % 2 ? -1 : 1) * (2 + i * 5 % 7) + "cqw",
      } as CSSProperties} />)}</div>}
      {perfect && <div className="block-perfect"><i />{Array.from({ length: 64 }, (_, i) => {
        const angle = i * 2.4, reach = 18 + i * 7 % 40;
        return <span key={i} style={{ ...tint(i % 7 + 1), "--dx": Math.cos(angle) * reach + "cqw", "--dy": -30 - i * 11 % 70 + "cqw", "--spin": i % 2 ? "560deg" : "-480deg", animationDelay: i * 13 % 160 + "ms" } as CSSProperties} />;
      })}</div>}
      {cleared.length > 0 && (points > 0 || call) && <b data-call={call ? call.grand ? "grand" : "" : undefined} style={{ top: row(perfect ? ROWS / 2 - 2 : Math.min(ROWS - 4, Math.max(3, cleared[0] - 2))) }}>
        {call && <strong>{call.name}</strong>}{points > 0 && <span>+{points.toLocaleString()}</span>}{call?.extra && <small>{call.extra}</small>}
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
  /** The place in 3D whose first picture is complete, and whether the camera lies over the flat page so that this one shows. */
  const [made, setMade] = useState(""), [flat, setFlat] = useState(true);
  /** The flat page is out of sight, so its blocks need not follow the game. */
  const [covered, setCovered] = useState(false);
  const home = useRef<(() => void) | null>(null);
  const onCabinet = useCallback((cabinet: Parameters<ComponentProps<typeof Arcade3D>["onCabinet"]>[0]) => {
    home.current = cabinet?.resetView ?? null;
    watch(cabinet?.press ?? null);
  }, [watch]);
  // Turned off, the camera first goes back over the flat page, which lies in the same place; then the two pictures fade into each other.
  const drawn = made === scene, standing = drawn && !flat;
  if (view3d.enabled && drawn && flat) setFlat(false);
  if (!drawn && !flat) setFlat(true);
  if (covered && !standing) setCovered(false);
  useEffect(() => {
    if (!standing) return;
    const timer = setTimeout(() => setCovered(true), 500);
    return () => clearTimeout(timer);
  }, [standing]);
  const leaving = !view3d.enabled && drawn && flat;
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setMade(""), 450);
    return () => clearTimeout(timer);
  }, [leaving]);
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
  const { board, piece, held, canHold, queue, landed, risen, combo, over } = state;
  const blocks = useMemo((): Blocks => ({ board: ready ? SAMPLE : board, piece: ready || over ? null : piece, held, canHold, queue, landed, risen, combo }),
    [ready, board, piece, held, canHold, queue, landed, risen, combo, over]);
  const ended = state.over, record = ended && state.mode === "classic" && state.score > 0 && state.score >= best;
  const cover = useMemo((): Cover | null => {
    if (countdown) return { count: countdown };
    if (!ready && !ended) return null;
    return {
      title: ended ? t(title) : "", name: t(modes[mode].label), emblem: ready, button: t(ready ? "시작하기" : "다시 하기"),
      lines: ready ? [] : [target ? `${t("경과 시간")} ${formatTime(seconds)}` : `${t("점수")} ${state.score.toLocaleString()}`, ...(record ? [t("최고 기록이에요!")] : [])],
    };
  }, [countdown, ready, ended, title, mode, target, seconds, state.score, record, t]);
  const words = useMemo(() => ({ hold: t("홀드"), next: t("다음") }), [t]);
  const high = !ready && !state.over && state.board.slice(0, COLUMNS * 5).some(Boolean);

  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className="pb-page pb-lobby block-page" data-theme={theme} data-view={standing ? "3d" : "flat"}
        style={{ "--shade": Math.max(0, 1 - bright / 100), "--shine": Math.max(1, bright / 100) } as CSSProperties}>
        {(view3d.enabled || drawn) && stage && (
          <div className="block-arcade" data-shown={standing}>
            <Arcade3D key={scene} slot={stage} quality={view3d.quality} theme={theme} words={words} label={`${t("아케이드 게임기")}: ${t("테트리스 게임판")}`}
              blocks={blocks} readings={readings} cover={cover} impact={impact} call={call} onCabinet={onCabinet} onStart={() => start(mode)}
              flat={flat || !view3d.enabled} onFlat={() => { if (!view3d.enabled) setFlat(true); }} onReady={() => setMade(scene)} onUnavailable={view3d.markUnavailable} />
          </div>
        )}
        <BlockNav mode={mode} playing={running} view3d={view3d} theme={theme} onTheme={saveBlockTheme} onReset={() => home.current?.()} onSettings={() => setSettings(true)}
          onMode={id => {
            if (id === mode) return;
            setMode(id);
            if (!ready) start(id);
          }} />
        <div className="block-stage" ref={setStage}>
          <div className="block-game" style={spots.game}>
            <div className="block-plate" aria-hidden="true" />
            {spots.spare.map((spot, at) => <div className="block-pane block-spare" key={at} style={spot} aria-hidden="true" />)}
            <div className="block-pane block-card block-hold" style={spots.hold} aria-label={t("홀드")} role="group" data-locked={!state.canHold}>
              <h2>{t("홀드")}</h2>
              {held && <Waiting kind={held} />}
            </div>
            <div className="block-pane block-frame" style={{ ...spots.board, "--heat": combo > 1 ? Math.min(1, .45 + combo * .1) : 0 } as CSSProperties} data-high={high || undefined} data-combo={combo > 1 ? Math.min(7, combo) : undefined}>
              <div className="block-board" role="img" aria-label={t("테트리스 게임판")} data-hit={impact && (impact.hard || impact.cleared.length) ? landed % 2 : undefined}>
                {!covered && <Cells board={blocks.board} piece={blocks.piece} />}
                {!covered && impact && <ImpactFX key={landed} impact={impact} call={call} theme={theme} />}
              </div>
              {cover && <div className={`block-cover${"count" in cover ? " block-count" : ""}`} role="status" data-ready={ready}>
                {"count" in cover ? <b key={cover.count}>{cover.count}</b> : <>
                  {cover.emblem && <Waiting kind={3} spot={GOLD} />}
                  {cover.title && <strong>{cover.title}</strong>}
                  <b>{cover.name}</b>
                  {cover.lines.map(line => <p key={line}>{line}</p>)}
                  <button type="button" onClick={() => start(mode)}><Play fill="currentColor" />{cover.button}</button>
                </>}
              </div>}
            </div>
            <div className="block-pane block-card block-next" style={spots.next} role="group" aria-label={t("다음")}>
              <h2>{t("다음")}</h2>
              {queue.slice(0, PREVIEWS).map((kind, at) => <Waiting key={at} kind={kind} spot={spots.waiting[at]} />)}
            </div>
            <dl className="block-pane block-card block-score" style={spots.score}>
              {readings.map(({ label, value, color, share }) => (
                <div key={label} style={{ "--lit": color, "--long": value.length } as CSSProperties}>
                  <dt>{label}</dt><dd>{value}</dd>
                  {share !== undefined && <i aria-hidden="true" style={{ "--share": Math.min(1, share) } as CSSProperties} />}
                </div>
              ))}
            </dl>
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
