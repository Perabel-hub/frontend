"use client";
import dynamic from "next/dynamic";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, Repeat2, RotateCcw, RotateCw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PerabelHeader } from "@/features/perabel/shared/perabel-header";
import type { Quality } from "@/features/perabel/games/table/graphics";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import { flatSize, tall, waitingAt, wide, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import type { Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import { saveBlockBest, useBlockBests } from "@/features/perabel/solo/blocks/block-best";
import { callOf, type Call } from "@/features/perabel/solo/blocks/block-calls";
import { saveBlockTheme, useBlockTheme, type Theme } from "@/features/perabel/solo/blocks/block-theme";
import { labels } from "@/features/perabel/solo/blocks/block-controls";
import { BlockMenu, formatTime } from "@/features/perabel/solo/blocks/block-menu";
import { BlockNav } from "@/features/perabel/solo/blocks/block-nav";
import { BlockSettings } from "@/features/perabel/solo/blocks/block-settings";
import {
  modes, BLOCK_COLORS, COLUMNS, GATE, PREVIEWS, ROWS, SAMPLE, isBlocked, landing, levelOf, pieceCells, shapeCells, type BlockAction,
} from "@/features/perabel/solo/blocks/block-engine";
import { useBlockGame, type Impact } from "@/features/perabel/solo/blocks/use-block-game";
import "@/features/perabel/lobby/lobby.css";
import "@/features/perabel/solo/blocks/block-game.css";
import "@/features/perabel/solo/blocks/block-themes.css";
import "@/features/perabel/solo/blocks/block-places.css";

/** The 3D engine is downloaded only by players who turn it on. */
const Arcade3D = dynamic(() => import("@/features/perabel/solo/blocks/arcade/arcade-3d").then(module => module.Arcade3D), { ssr: false });

const icons = { left: ArrowLeft, right: ArrowRight, down: ArrowDown, drop: ArrowDownToLine,
  counter: RotateCcw, turn: RotateCw, hold: Repeat2 };
const padOrder: Exclude<BlockAction, "flip">[] = ["counter", "hold", "turn", "left", "down", "right", "drop"];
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

const Cells = memo(function Cells({ board, above, piece }: Pick<Blocks, "board" | "above" | "piece">) {
  const at = (cells: ReturnType<typeof pieceCells>) => new Set(cells.map(([x, y]) => y * COLUMNS + x));
  const falling = at(piece ? pieceCells(piece) : []), ghost = at(piece ? pieceCells(landing({ board, above, piece })) : []);
  return board.map((cell, index) => {
    const active = falling.has(index), kind = active ? piece!.kind : cell, shadow = !kind && ghost.has(index);
    return <i key={index} data-block={kind || undefined} data-active={active || undefined} data-ghost={shadow || undefined}
      style={kind || shadow ? tint(kind || piece!.kind) : undefined} />;
  });
});

/** The line that must stay free: under it blocks may lie, inside it the game ends. */
const LIMIT: CSSProperties = { left: `${GATE.from / COLUMNS * 100}%`, width: `${(GATE.to - GATE.from) / COLUMNS * 100}%`, height: `${GATE.rows / ROWS * 100}%` };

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

/** Places where every block of a full row goes its own way: as water, as cream or as smoke. */
const MELTING = new Set<Theme>(["sea", "cafe", "lodge"]);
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
        {MELTING.has(theme) && Array.from({ length: COLUMNS }, (_, x) => <i key={x} style={{ left: x * 10 + "%", animationDelay: Math.abs(x - 4.5) * 6 + x * 37 % 24 + "ms", "--side": (x - 4.5) / 4.5, "--grow": 1 + x * 7 % 5 / 9 } as CSSProperties} />)}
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
      {theme === "sea" && cleared.length > 3 && <div className="block-tide"><i /><i /></div>}
      {theme === "space" && cleared.length > 0 && <>
        <div className="block-meteors">{Array.from({ length: 3 + cleared.length * 3 }, (_, i) => <i key={i} style={{ left: 12 + i * 37 % 110 + "%", top: i * 23 % 40 - 12 + "%", animationDelay: i * 70 + "ms", "--grow": .6 + i * 7 % 5 / 5 } as CSSProperties} />)}</div>
        <div className="block-planet" style={{ top: row((cleared[0] + cleared[cleared.length - 1] + 1) / 2) }}>{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ "--turn": i * 45 + "deg", "--spin": i % 2 ? "210deg" : "-170deg", "--far": 1.1 + i * 3 % 4 * .3 } as CSSProperties} />)}</div>
      </>}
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

/** `id` names a scene once: a second try after a failure is another one. */
type Scene = { id: string; theme: Theme; quality: Quality };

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
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const chosen = useBlockTheme(), { quality } = view3d, [attempt, setAttempt] = useState(0), id = `${chosen} ${quality} ${attempt}`;
  /** The scene that stands in 3D, and the one before it, which stays under it while it fades in. Another place is prepared out of sight and takes over when its first picture is complete. */
  const [front, setFront] = useState<Scene | null>(null), [old, setOld] = useState<Scene | null>(null);
  const scenes: Scene[] = [];
  for (const each of [old, front, view3d.enabled ? { id, theme: chosen, quality } : null]) if (each && !scenes.some(scene => scene.id === each.id)) scenes.push(each);
  // The page takes the colours of a new place together with the picture.
  const theme = view3d.enabled && front ? front.theme : chosen;
  // Back to the place that is just leaving: its picture is still there.
  if (view3d.enabled && old && old.id === id) { setFront(old); setOld(null); }
  useEffect(() => {
    if (!old) return;
    // Usually the end of the fade takes it away; a slow device may begin the fade late.
    const timer = setTimeout(() => setOld(null), 4000);
    return () => clearTimeout(timer);
  }, [old]);
  /** Whether the camera lies over the flat page so that this one shows. */
  const [flat, setFlat] = useState(true), turned = useRef({ azimuth: 0, polar: 0, zoom: 1 });
  /** The flat page is out of sight, so its blocks need not follow the game. */
  const [covered, setCovered] = useState(false);
  const home = useRef<(() => void) | null>(null);
  const onCabinet = useCallback((cabinet: Parameters<ComponentProps<typeof Arcade3D>["onCabinet"]>[0]) => {
    home.current = cabinet?.resetView ?? null;
    watch(cabinet?.press ?? null);
  }, [watch]);
  // Turned off, the camera first goes back over the flat page, which lies in the same place; then the two pictures fade into each other.
  const drawn = !!front, standing = drawn && !flat;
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
    const timer = setTimeout(() => { setFront(null); setOld(null); }, 450);
    return () => clearTimeout(timer);
  }, [leaving]);
  useEffect(() => { setPlace(theme); }, [setPlace, theme]);
  /** Flat, one picture of the page fades into the other as soon as the new backdrop is there. */
  const wanted = useRef<Theme | null>(null);
  function changeTheme(next: Theme) {
    wanted.current = next;
    if (view3d.enabled || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return saveBlockTheme(next);
    const backdrop = new Image();
    backdrop.src = `/tetris/${next}.webp`;
    // Another place may have been chosen while this backdrop was on its way.
    const change = () => { if (wanted.current === next) document.startViewTransition(() => flushSync(() => saveBlockTheme(next))); };
    backdrop.decode().then(change, change);
  }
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
  const blocks = useMemo((): Blocks => ({ board: ready ? SAMPLE : board, above, piece: ready || over ? null : piece, held, canHold, queue, landed, risen, combo }),
    [ready, board, above, piece, held, canHold, queue, landed, risen, combo, over]);
  const words = useMemo(() => ({ hold: t("홀드"), next: t("다음") }), [t]);
  const high = !ready && !state.over && isBlocked(state.board, GATE.rows + 4);

  return (
    <div className="pb-lobby-shell">
      <PerabelHeader />
      <main className="pb-page pb-lobby block-page" data-theme={theme} data-view={standing ? "3d" : "flat"}
        style={{ "--shade": Math.max(0, 1 - bright / 100), "--shine": Math.max(1, bright / 100) } as CSSProperties}>
        {stage && scenes.map(scene => {
          const shows = scene.id === front?.id, leaves = !shows && scene.id === old?.id;
          return (
            <div key={scene.id} className="block-arcade" data-shown={shows ? standing : leaves} data-over={(shows && !!old) || undefined}
              onTransitionEnd={event => { if (shows && event.target === event.currentTarget) setOld(null); }}>
              <Arcade3D slot={stage} quality={scene.quality} theme={scene.theme} words={words} label={`${t("아케이드 게임기")}: ${t("테트리스 게임판")}`} front={shows} still={leaves} turned={turned}
                blocks={blocks} readings={readings} count={countdown} impact={impact} call={call} menu={choice} onPoint={at => buttons()?.[at]?.focus({ preventScroll: true })} onPick={at => buttons()?.[at]?.click()} onCabinet={onCabinet}
                flat={front ? flat || !view3d.enabled : true} onFlat={() => { if (!view3d.enabled) setFlat(true); }}
                onReady={() => { if (scene.id !== id) return; setOld(front); setFront(scene); }}
                onUnavailable={() => {
                  // Two scenes at once may be too much for a device; then the old one goes first.
                  if (!front || shows) return view3d.markUnavailable();
                  setOld(null); setFront(null); setAttempt(attempt + 1);
                }} />
            </div>
          );
        })}
        <BlockNav mode={menu ? null : mode} onMenu={pause} view3d={view3d} theme={chosen} onTheme={changeTheme} onReset={() => home.current?.()} onSettings={() => setSettings(true)} />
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
                <span className="block-limit" style={LIMIT} aria-hidden="true" />
                {!covered && <Cells board={blocks.board} above={blocks.above} piece={blocks.piece} />}
                {!covered && impact && <ImpactFX key={landed} impact={impact} call={call} theme={theme} />}
              </div>
              {countdown > 0 && <div className="block-cover" role="status"><b key={countdown}>{countdown}</b></div>}
              {menu && <BlockMenu key={menu} kind={menu} state={state} bests={bests} record={result > 0 && result === bests[mode]} box={box} onShow={setChoice} onStart={start} onResume={resume} />}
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
        {settings && <BlockSettings settings={preferences} close={() => setSettings(false)} preview={volume => { sound.unlock(volume); sound.play("drop", volume); }} />}
      </main>
    </div>
  );
}
