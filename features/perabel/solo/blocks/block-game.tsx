"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, Pause, Play, Repeat2, RotateCw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PlayPage } from "@/features/perabel/shared/play-page";
import { saveBlockBest, useBlockBest } from "@/features/perabel/solo/blocks/block-best";
import {
  BLOCK_COLORS, COLUMNS, fall, fallDelay, isGrounded, landing, levelOf, newGame, pieceCells, play, shapeCells,
  type BlockAction, type BlockState,
} from "@/features/perabel/solo/blocks/block-engine";
import "@/features/perabel/solo/blocks/block-game.css";

const KEYS: Record<string, BlockAction> = {
  ArrowLeft: "left", ArrowRight: "right", ArrowDown: "down", ArrowUp: "turn", Space: "drop", KeyC: "hold",
};
/** Typing and dialogs, such as the profile editor in the header, keep their own keys. */
const busyElsewhere = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("dialog, input, textarea, select, [contenteditable]");
/** Time to slide a block after it touches down. */
const GROUND_DELAY = 450;

function Cells({ state }: { state: BlockState }) {
  const piece = new Map(pieceCells(state.piece).map(([x, y]) => [y * COLUMNS + x, state.piece.kind]));
  const ghost = new Set(pieceCells(landing(state)).map(([x, y]) => y * COLUMNS + x));
  return state.board.map((cell, index) => {
    const kind = piece.get(index) ?? cell;
    return <i key={index} data-block={kind || undefined} data-ghost={(!kind && ghost.has(index)) || undefined}
      style={kind ? { backgroundColor: BLOCK_COLORS[kind - 1] } : undefined} />;
  });
}
function Preview({ kind }: { kind: number | null | undefined }) {
  if (!kind) return <svg viewBox="0 0 4 2" aria-hidden="true" />;
  const cells = shapeCells(kind);
  const top = Math.min(...cells.map(([, y]) => y)), width = Math.max(...cells.map(([x]) => x)) + 1;
  const height = Math.max(...cells.map(([, y]) => y)) - top + 1;
  return (
    <svg viewBox="0 0 4 2" aria-hidden="true">
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x + (4 - width) / 2 + .05} y={y - top + (2 - height) / 2 + .05} width=".9" height=".9" rx=".16" fill={BLOCK_COLORS[kind - 1]} />)}
    </svg>
  );
}

/** A touch button. Moving buttons repeat for as long as they are pressed. */
function Pad({ label, repeat = false, disabled, onPress, children }: { label: string; repeat?: boolean; disabled: boolean; onPress: () => void; children: ReactNode }) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stop = () => clearTimeout(timer.current);
  // Pausing disables the button under the finger, which then never reports its release.
  useEffect(() => () => clearTimeout(timer.current), [disabled]);
  return (
    <button type="button" aria-label={label} disabled={disabled}
      onPointerDown={event => {
        if (event.button !== 0) return;
        onPress();
        if (!repeat) return;
        const again = () => { onPress(); timer.current = setTimeout(again, 55); };
        stop();
        timer.current = setTimeout(again, 220);
      }}
      onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}
      onContextMenu={event => event.preventDefault()}
      // Keyboards and screen readers click without a pointer.
      onClick={event => { if (event.detail === 0) onPress(); }}>
      {children}
    </button>
  );
}

export function BlockGame() {
  const t = useTranslation();
  const [state, setState] = useState(() => newGame(1));
  const [phase, setPhase] = useState<"ready" | "playing" | "paused">("ready");
  const best = useBlockBest();
  const running = phase === "playing" && !state.over;
  const level = levelOf(state), grounded = isGrounded(state);

  const act = useCallback((action: BlockAction) => setState(current => play(current, action)), []);
  function start() {
    setState(newGame(crypto.getRandomValues(new Uint32Array(1))[0]));
    setPhase("playing");
  }

  // Sliding along the ground does not restart the wait, so a block always lands in the end.
  useEffect(() => {
    if (!running) return;
    const delay = fallDelay(level);
    const timer = setTimeout(() => setState(fall), grounded ? Math.max(GROUND_DELAY, delay) : delay);
    return () => clearTimeout(timer);
  }, [running, level, grounded, state.piece.y, state.landed, state.held]);

  useEffect(() => {
    if (phase === "ready" || state.over) return;
    function press(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || busyElsewhere(event.target)) return;
      if (event.code === "KeyP" || event.code === "Escape") {
        if (!event.repeat) setPhase(running ? "paused" : "playing");
        return;
      }
      const action = KEYS[event.code];
      if (!running || !action) return;
      event.preventDefault();
      if (event.repeat && !["left", "right", "down"].includes(action)) return;
      act(action);
    }
    const pause = () => { if (running) setPhase("paused"); };
    const hidden = () => { if (document.hidden) pause(); };
    const focus = (event: FocusEvent) => { if (busyElsewhere(event.target)) pause(); };
    window.addEventListener("keydown", press);
    document.addEventListener("focusin", focus);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", press);
      document.removeEventListener("focusin", focus);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [phase, running, state.over, act]);

  useEffect(() => { if (state.over) saveBlockBest(state.score); }, [state.over, state.score]);

  const cover = phase === "ready"
    ? { title: "블록 쌓기", text: "가로줄을 빈칸 없이 채우면 사라져요.", button: "시작하기", action: start }
    : state.over
      ? { title: "게임 종료", text: "", button: "다시 하기", action: start }
      : phase === "paused"
        ? { title: "일시 정지", text: "", button: "계속하기", action: () => setPhase("playing") }
        : null;

  return (
    <PlayPage title="블록 쌓기" back="/solo" className="block-page">
      <div className="block-game">
        <div className="play-panel block-side block-hold"><h2>{t("보관")}</h2><Preview kind={state.held} /></div>
        <div className="block-frame">
          <div className="block-board" role="img" aria-label={t("블록 게임판")}>{phase !== "ready" && <Cells state={state} />}</div>
          {cover && (
            <div className="block-cover" role="status">
              <strong>{t(cover.title)}</strong>
              {cover.text && <p>{t(cover.text)}</p>}
              {state.over && <p>{t("점수")} <b>{state.score.toLocaleString()}</b></p>}
              {state.over && state.score > 0 && state.score >= best && <p>{t("최고 기록이에요!")}</p>}
              <button type="button" className="primary-button" onClick={cover.action}>{t(cover.button)}</button>
            </div>
          )}
        </div>
        <div className="play-panel block-side block-next">
          <h2>{t("다음")}</h2>
          {[0, 1, 2].map(index => <Preview key={index} kind={phase === "ready" ? null : state.queue[index]} />)}
        </div>
        <dl className="play-panel block-score">
          <div><dt>{t("점수")}</dt><dd>{state.score.toLocaleString()}</dd></div>
          <div><dt>{t("최고 점수")}</dt><dd>{Math.max(best, state.score).toLocaleString()}</dd></div>
          <div><dt>{t("단계")}</dt><dd>{level}</dd></div>
          <div><dt>{t("지운 줄")}</dt><dd>{state.lines}</dd></div>
        </dl>
        <div className="block-pause">
          <button type="button" className="secondary-button" disabled={phase === "ready" || state.over} onClick={() => setPhase(running ? "paused" : "playing")}>
            {phase === "paused" ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            <span>{t(phase === "paused" ? "계속하기" : "일시 정지")}</span>
          </button>
        </div>
        <div className="block-pads">
          <Pad label={t("보관")} disabled={!running} onPress={() => act("hold")}><Repeat2 aria-hidden="true" /></Pad>
          <Pad label={t("왼쪽")} repeat disabled={!running} onPress={() => act("left")}><ArrowLeft aria-hidden="true" /></Pad>
          <Pad label={t("아래")} repeat disabled={!running} onPress={() => act("down")}><ArrowDown aria-hidden="true" /></Pad>
          <Pad label={t("오른쪽")} repeat disabled={!running} onPress={() => act("right")}><ArrowRight aria-hidden="true" /></Pad>
          <Pad label={t("돌리기")} disabled={!running} onPress={() => act("turn")}><RotateCw aria-hidden="true" /></Pad>
          <Pad label={t("한 번에 내리기")} disabled={!running} onPress={() => act("drop")}><ArrowDownToLine aria-hidden="true" /></Pad>
        </div>
        <ul className="block-keys">
          <li><kbd>←</kbd><kbd>→</kbd> {t("이동")}</li><li><kbd>↑</kbd> {t("돌리기")}</li><li><kbd>↓</kbd> {t("아래")}</li>
          <li><kbd>Space</kbd> {t("한 번에 내리기")}</li><li><kbd>C</kbd> {t("보관")}</li><li><kbd>P</kbd> {t("일시 정지")}</li>
        </ul>
      </div>
    </PlayPage>
  );
}
