"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  ArrowLeft, Circle, Crosshair, Maximize, Minimize, MoveUpRight, Pause, Play, RectangleHorizontal, RefreshCw, RotateCcw, SlidersHorizontal, Users, Wind, X, Zap,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { KIND_COLORS, kindPortrait } from "@/features/perabel/simulation/rps/rps-art";
import {
  circleOf, createField, KINDS, resizeField, step, STEPS_PER_SECOND, survivor, tally,
  type Field, type Kind, type Movement, type Rule, type Settings, type Shape,
} from "@/features/perabel/simulation/rps/rps-engine";
import { createScene } from "@/features/perabel/simulation/rps/rps-scene";
import "@/features/perabel/simulation/rps/rps-simulation.css";

const NAMES = ["바위", "보", "가위"];
const SPEEDS = [1, 2, 4];
type Option<T> = { id: T; label: string; hint: string; icon: LucideIcon };
const MOVEMENTS: Option<Movement>[] = [
  { id: "chase", label: "쫓아가기", hint: "먹이를 쫓고 천적을 피해요", icon: Crosshair },
  { id: "bounce", label: "랜덤 튕기기", hint: "곧게 날아가 부딪히면 튕겨요", icon: MoveUpRight },
  { id: "wander", label: "떠돌기", hint: "바람 부는 대로 흘러가요", icon: Wind },
  { id: "flock", label: "떼 지어 다니기", hint: "같은 편끼리 뭉쳐 움직여요", icon: Users },
];
const SHAPES: Option<Shape>[] = [
  { id: "full", label: "화면 전체", hint: "화면 끝까지 넓게 써요", icon: RectangleHorizontal },
  { id: "circle", label: "원", hint: "둥근 경기장에서 만나요", icon: Circle },
];
const RULES: Option<Rule>[] = [
  { id: "convert", label: "이긴 쪽으로 변하기", hint: "진 쪽이 같은 편이 돼요", icon: RefreshCw },
  { id: "remove", label: "사라지기", hint: "지면 바로 탈락해요", icon: Zap },
];
const START: Settings = { each: 40, rule: "convert", movement: "chase", shape: "full" };
const clock = (steps: number) => {
  const seconds = Math.floor(steps / STEPS_PER_SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
const Portrait = ({ kind, size }: { kind: Kind; size: number }) => <Image src={kindPortrait(kind)} alt="" width={size} height={size} unoptimized draggable={false} />;

const calmQuery = "(prefers-reduced-motion: reduce)";
function useMedia(query: string) {
  return useSyncExternalStore(
    listener => { const media = matchMedia(query); media.addEventListener("change", listener); return () => media.removeEventListener("change", listener); },
    () => matchMedia(query).matches, () => false);
}
function watchFullscreen(listener: () => void) {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
}
/** iPhones have no full screen for pages, so the button is left out there. */
const useFullscreen = () => useSyncExternalStore(watchFullscreen, () => !document.fullscreenEnabled ? "none" : document.fullscreenElement ? "on" : "off", () => "none");

function Choice<T extends string>({ title, options, value, onChange }: { title: string; options: Option<T>[]; value: T; onChange: (value: T) => void }) {
  const t = useTranslation();
  return (
    <fieldset className="rps-choice">
      <legend>{t(title)}</legend>
      {options.map(({ id, label, hint, icon: Icon }) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          <Icon size={18} aria-hidden="true" /><span><strong>{t(label)}</strong><small>{t(hint)}</small></span>
        </button>
      ))}
    </fieldset>
  );
}

/** How the three groups grew and shrank, as stacked bands. */
function History({ samples }: { samples: number[][] }) {
  const t = useTranslation();
  const last = Math.max(1, samples.length - 1);
  const edge = (sample: number[], upTo: number) => {
    const total = sample[0] + sample[1] + sample[2];
    return sample.slice(0, upTo).reduce((sum, count) => sum + count, 0) / total * 40;
  };
  return (
    <svg className="rps-history" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={t("시간에 따른 수의 변화")}>
      {KINDS.map(kind => {
        const top = samples.map((sample, i) => `${i / last * 100},${edge(sample, kind)}`);
        const bottom = samples.map((sample, i) => `${i / last * 100},${edge(sample, kind + 1)}`).reverse();
        return <polygon key={kind} points={[...top, ...bottom].join(" ")} fill={KIND_COLORS[kind]} />;
      })}
    </svg>
  );
}

export function RpsSimulation() {
  const t = useTranslation();
  const [phase, setPhase] = useState<"ready" | "running" | "paused" | "done">("ready");
  const [settings, setSettings] = useState(START);
  const [open, setOpen] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [guess, setGuess] = useState<Kind | null>(null);
  const [view, setView] = useState({ counts: [START.each, START.each, START.each], steps: 0 });
  const [result, setResult] = useState<{ winner: Kind; samples: number[][] } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const calm = useMedia(calmQuery), fullscreen = useFullscreen();
  const page = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<Field | null>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const samples = useRef<number[][]>([]);

  const scatter = useCallback((next: Settings) => {
    const element = canvas.current;
    if (!element) return;
    field.current = createField(element.clientWidth, element.clientHeight, next);
    samples.current = [tally(field.current)];
    scene.current?.clear();
  }, []);

  // The field is always as large as the window; everyone keeps their place in it.
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    scene.current = createScene(element);
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth, height = element.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      if (field.current) resizeField(field.current, width, height);
      else scatter(START);
      setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [scatter]);

  // One loop moves and draws. Waiting units still look alive, a pause freezes them.
  useEffect(() => {
    let frame = 0, last = performance.now(), owed = 0, shown = 0, sampled = -1;
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const current = field.current;
      if (!current) return;
      // After a hidden tab or a slow frame the contest continues without a jump.
      const passed = Math.min(100, now - last);
      last = now;
      let won: Kind | null = null;
      if (phase === "running") {
        won = survivor(current);
        for (owed += passed * speed * STEPS_PER_SECOND / 1000; owed >= 1 && won === null; owed--) {
          step(current);
          won = survivor(current);
        }
        const half = Math.floor(current.steps / (STEPS_PER_SECOND / 2));
        if (half !== sampled || won !== null) { sampled = half; samples.current.push(tally(current)); }
        if (won !== null || now - shown > 120) {
          shown = now;
          setView({ counts: tally(current), steps: current.steps });
        }
      }
      scene.current?.draw(current, now / 1000, passed / 1000, { calm, cheer: phase === "done" });
      if (won !== null) { setResult({ winner: won, samples: samples.current }); setPhase("done"); }
    }
    if (phase === "paused") {
      // Still redrawn after a resize, but nothing moves.
      const current = field.current;
      const draw = () => { if (current) scene.current?.draw(current, last / 1000, 0, { calm, cheer: false }); };
      frame = requestAnimationFrame(draw);
    } else frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, speed, calm, size]);

  function reset(next = settings) {
    setSettings(next);
    setPhase("ready");
    setResult(null);
    setView({ counts: [next.each, next.each, next.each], steps: 0 });
    scatter(next);
  }
  /** Movement and rule can change in the middle of a contest. Another map or amount scatters everyone again. */
  function change(part: Partial<Settings>) {
    const next = { ...settings, ...part };
    if (phase === "ready" || phase === "done" || part.each || part.shape) return reset(next);
    setSettings(next);
    if (field.current) Object.assign(field.current, { rule: next.rule, movement: next.movement });
  }
  function toggle() {
    if (phase !== "running") setOpen(false);
    setPhase(phase === "running" ? "paused" : "running");
  }
  function toggleFullscreen() {
    // The browser may refuse; the page already fills the window then.
    void (document.fullscreenElement ? document.exitFullscreen() : page.current?.requestFullscreen())?.catch(() => {});
  }

  const ready = phase === "ready", total = view.counts.reduce((sum, count) => sum + count, 0);
  const circle = circleOf(size.width, size.height);
  const arena: CSSProperties = { left: circle.x - circle.r, top: circle.y - circle.r, width: circle.r * 2, height: circle.r * 2 };

  return (
    <main className="rps-page" ref={page} data-map={settings.shape}>
      <h1 className="sr-only">{t("가위바위보 생존")}</h1>
      {settings.shape === "circle" && size.width > 0 && <div className="rps-arena" style={arena} aria-hidden="true" />}
      <canvas ref={canvas} role="img" aria-label={t("가위바위보가 움직이는 화면")} />

      <header className="rps-top">
        <Link className="rps-round" href="/simulation" aria-label={t("시뮬레이션")}><ArrowLeft size={20} aria-hidden="true" /></Link>
        <div className="rps-score">
          <div className="rps-counts" role="group" aria-label={t("누가 살아남을까요?")}>
            {KINDS.map(kind => (
              <button key={kind} type="button" disabled={!ready} aria-pressed={guess === kind} aria-label={`${t(NAMES[kind])} ${view.counts[kind]}`} data-out={view.counts[kind] === 0 || undefined}
                onClick={() => setGuess(guess === kind ? null : kind)}>
                <Portrait kind={kind} size={34} /><span>{t(NAMES[kind])}</span><b>{view.counts[kind]}</b>
                {guess === kind && <small>{t("내 예상")}</small>}
              </button>
            ))}
          </div>
          <div className="rps-share" aria-hidden="true">
            {KINDS.map(kind => <i key={kind} style={{ width: `${view.counts[kind] / total * 100}%`, background: KIND_COLORS[kind] }} />)}
          </div>
          {ready && guess === null && <p className="rps-ask">{t("누가 살아남을까요? 위에서 골라 보세요.")}</p>}
        </div>
        {fullscreen === "none" ? <span className="rps-round-space" /> : (
          <button type="button" className="rps-round" aria-label={t(fullscreen === "on" ? "전체 화면 끝내기" : "전체 화면으로 보기")} onClick={toggleFullscreen}>
            {fullscreen === "on" ? <Minimize size={19} aria-hidden="true" /> : <Maximize size={19} aria-hidden="true" />}
          </button>
        )}
      </header>

      {result && (
        <section className="rps-result" role="status">
          <Portrait kind={result.winner} size={92} />
          <h2>{t(NAMES[result.winner])} · {t("끝까지 살아남았어요!")}</h2>
          {guess !== null && <p>{t(guess === result.winner ? "예상이 맞았어요!" : "예상이 빗나갔어요.")}</p>}
          <p className="rps-took">{clock(view.steps)}</p>
          <History samples={result.samples} />
          <button type="button" className="rps-main" onClick={() => { reset(); setOpen(true); }}><RotateCcw size={17} aria-hidden="true" />{t("다시 하기")}</button>
        </section>
      )}

      {!result && <div className="rps-bottom">
        {open && (
          <section className="rps-settings" aria-label={t("시뮬레이션 설정")}>
            <button type="button" className="rps-close" aria-label={t("닫기")} onClick={() => setOpen(false)}><X size={18} aria-hidden="true" /></button>
            <Choice title="움직임" options={MOVEMENTS} value={settings.movement} onChange={movement => change({ movement })} />
            <Choice title="맵" options={SHAPES} value={settings.shape} onChange={shape => change({ shape })} />
            <Choice title="지면" options={RULES} value={settings.rule} onChange={rule => change({ rule })} />
            <label className="rps-amount"><span>{t("종류마다")}</span>
              <input type="range" min={5} max={150} step={5} value={settings.each} onChange={event => change({ each: Number(event.target.value) })} /><b>{settings.each}</b>
            </label>
          </section>
        )}
        <div className="rps-dock">
          <button type="button" className="rps-main" onClick={toggle}>
            {phase === "running" ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            {t(phase === "running" ? "일시 정지" : phase === "paused" ? "계속하기" : "시작하기")}
          </button>
          <button type="button" className="rps-tool" aria-label={t("다시 뿌리기")} title={t("다시 뿌리기")} onClick={() => reset()}><RefreshCw size={18} aria-hidden="true" /></button>
          <time>{clock(view.steps)}</time>
          <div className="rps-speed" role="group" aria-label={t("속도")}>
            {SPEEDS.map(value => <button key={value} type="button" aria-pressed={speed === value} onClick={() => setSpeed(value)}>{value}×</button>)}
          </div>
          <button type="button" className="rps-tool" aria-label={t("시뮬레이션 설정")} title={t("시뮬레이션 설정")} aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={18} aria-hidden="true" /></button>
        </div>
      </div>}
    </main>
  );
}
