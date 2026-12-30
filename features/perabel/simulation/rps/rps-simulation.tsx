"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PlayPage } from "@/features/perabel/shared/play-page";
import { KIND_COLORS, KindIcon, kindSprite } from "@/features/perabel/simulation/rps/rps-art";
import {
  createField, KINDS, resizeField, step, STEPS_PER_SECOND, survivor, tally, type Field, type Kind, type Rule,
} from "@/features/perabel/simulation/rps/rps-engine";
import "@/features/perabel/simulation/rps/rps-simulation.css";

const NAMES = ["바위", "보", "가위"];
const SPEEDS = [1, 2, 4];
const RULES: { id: Rule; label: string }[] = [{ id: "convert", label: "이긴 쪽으로 변하기" }, { id: "remove", label: "사라지기" }];
const clock = (steps: number) => {
  const seconds = Math.floor(steps / STEPS_PER_SECOND);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export function RpsSimulation() {
  const t = useTranslation();
  const [phase, setPhase] = useState<"ready" | "running" | "paused" | "done">("ready");
  const [each, setEach] = useState(40);
  const [rule, setRule] = useState<Rule>("convert");
  const [speed, setSpeed] = useState(1);
  const [guess, setGuess] = useState<Kind | null>(null);
  const [view, setView] = useState({ counts: [40, 40, 40], steps: 0 });
  const [winner, setWinner] = useState<Kind | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<Field | null>(null);
  const sprites = useRef<{ size: number; images: HTMLCanvasElement[] }>({ size: 0, images: [] });

  const draw = useCallback(() => {
    const element = canvas.current, current = field.current, context = element?.getContext("2d");
    if (!element || !current || !context) return;
    const scale = element.width / current.width, size = Math.ceil(current.radius * 2 * scale);
    if (sprites.current.size !== size) sprites.current = { size, images: KINDS.map(kind => kindSprite(kind, size)) };
    context.clearRect(0, 0, element.width, element.height);
    for (const unit of current.units) context.drawImage(sprites.current.images[unit.kind], Math.round(unit.x * scale - size / 2), Math.round(unit.y * scale - size / 2));
  }, []);

  const scatter = useCallback((count: number, nextRule: Rule) => {
    const element = canvas.current;
    if (!element) return;
    field.current = createField(element.clientWidth, element.clientHeight, count, nextRule);
    draw();
  }, [draw]);

  // The canvas follows its frame; everyone keeps their place in it.
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth, height = element.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      if (field.current) { resizeField(field.current, width, height); draw(); }
      else scatter(40, "convert");
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [draw, scatter]);

  useEffect(() => {
    if (phase !== "running") return;
    let frame = 0, last = performance.now(), owed = 0, shown = 0;
    function tick(now: number) {
      const current = field.current;
      if (!current) return;
      // After a hidden tab or a slow frame the contest continues without a jump.
      owed += Math.min(100, now - last) * speed * STEPS_PER_SECOND / 1000;
      last = now;
      let won = survivor(current);
      for (; owed >= 1 && won === null; owed--) {
        step(current);
        won = survivor(current);
      }
      draw();
      if (won !== null || now - shown > 120) {
        shown = now;
        setView({ counts: tally(current), steps: current.steps });
      }
      if (won !== null) { setWinner(won); setPhase("done"); return; }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, speed, draw]);

  function reset(count = each, nextRule = rule) {
    setEach(count);
    setRule(nextRule);
    setPhase("ready");
    setWinner(null);
    setView({ counts: [count, count, count], steps: 0 });
    scatter(count, nextRule);
  }
  function toggle() {
    if (phase === "done") reset();
    else setPhase(phase === "running" ? "paused" : "running");
  }
  const ready = phase === "ready", total = view.counts.reduce((sum, count) => sum + count, 0);

  return (
    <PlayPage title="가위바위보 생존" back="/simulation" className="rps-page">
      <div className="play-panel rps-panel">
        <div className="rps-counts" role="group" aria-label={t("누가 살아남을까요? 시작 전에 골라 보세요.")}>
          {KINDS.map(kind => (
            <button key={kind} type="button" disabled={!ready} aria-pressed={guess === kind} data-out={view.counts[kind] === 0 || undefined}
              onClick={() => setGuess(guess === kind ? null : kind)}>
              <KindIcon kind={kind} />
              <span>{t(NAMES[kind])}{guess === kind && <small>{t("내 예상")}</small>}</span>
              <b>{view.counts[kind]}</b>
            </button>
          ))}
        </div>
        <div className="rps-share" aria-hidden="true">
          {KINDS.map(kind => <i key={kind} style={{ width: `${view.counts[kind] / total * 100}%`, background: KIND_COLORS[kind] }} />)}
        </div>
        <div className="rps-field">
          <canvas ref={canvas} role="img" aria-label={t("가위바위보가 움직이는 화면")} />
          {winner !== null && (
            <div className="rps-result" role="status">
              <KindIcon kind={winner} size={64} />
              <strong>{t(NAMES[winner])} · {t("끝까지 살아남았어요!")}</strong>
              <p>{clock(view.steps)}{guess !== null && ` · ${t(guess === winner ? "예상이 맞았어요!" : "예상이 빗나갔어요.")}`}</p>
              <button type="button" className="primary-button" onClick={() => reset()}><RotateCcw size={16} aria-hidden="true" />{t("다시 하기")}</button>
            </div>
          )}
        </div>
        <div className="rps-controls">
          <button type="button" className="primary-button" onClick={toggle}>
            {phase === "running" ? <Pause size={16} aria-hidden="true" /> : phase === "done" ? <RotateCcw size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {t(phase === "running" ? "일시 정지" : phase === "paused" ? "계속하기" : phase === "done" ? "다시 하기" : "시작하기")}
          </button>
          <button type="button" className="secondary-button" onClick={() => reset()}><RotateCcw size={16} aria-hidden="true" />{t("다시 뿌리기")}</button>
          <time>{clock(view.steps)}</time>
          <div className="rps-choice" role="group" aria-label={t("속도")}>
            <span>{t("속도")}</span>
            {SPEEDS.map(value => <button key={value} type="button" aria-pressed={speed === value} onClick={() => setSpeed(value)}>{value}×</button>)}
          </div>
          <div className="rps-choice" role="group" aria-label={t("지면")}>
            <span>{t("지면")}</span>
            {RULES.map(({ id, label }) => <button key={id} type="button" disabled={!ready} aria-pressed={rule === id} onClick={() => reset(each, id)}>{t(label)}</button>)}
          </div>
          <label className="rps-amount"><span>{t("종류마다")} <b>{each}</b></span>
            <input type="range" min={5} max={100} step={5} value={each} disabled={!ready} onChange={event => reset(Number(event.target.value))} />
          </label>
        </div>
      </div>
    </PlayPage>
  );
}
