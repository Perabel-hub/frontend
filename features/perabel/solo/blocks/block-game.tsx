"use client";
import { memo, useEffect, useState, type CSSProperties } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, ArrowDownUp, ChevronDown, Layers3,
  Pause, Play, Repeat2, RotateCcw, RotateCw, Settings2, Trophy,
} from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PlayPage } from "@/features/perabel/shared/play-page";
import { saveBlockBest, useBlockBest } from "@/features/perabel/solo/blocks/block-best";
import { actions, keyName, labels } from "@/features/perabel/solo/blocks/block-controls";
import { BlockSettings } from "@/features/perabel/solo/blocks/block-settings";
import {
  BLOCK_COLORS, COLUMNS, PREVIEWS, ROWS, landing, pieceCells, shapeCells, type BlockAction, type BlockState,
} from "@/features/perabel/solo/blocks/block-engine";
import { useBlockGame, type Impact } from "@/features/perabel/solo/blocks/use-block-game";
import "@/features/perabel/solo/blocks/block-game.css";

const icons = { left: ArrowLeft, right: ArrowRight, down: ArrowDown, drop: ArrowDownToLine,
  counter: RotateCcw, turn: RotateCw, flip: ArrowDownUp, hold: Repeat2 };
const padOrder: BlockAction[] = ["hold", "counter", "turn", "flip", "left", "down", "right", "drop"];
const sample = ["4000000000", "4440000005", "0220000055", "6220300775", "6613334770", "0611144440"].join("");
const tint = (kind: number) => ({ "--tile": BLOCK_COLORS[kind - 1] } as CSSProperties);

function Cells({ state, ready }: { state: BlockState; ready: boolean }) {
  const piece = new Set(pieceCells(state.piece).map(([x, y]) => y * COLUMNS + x));
  const ghost = new Set(pieceCells(landing(state)).map(([x, y]) => y * COLUMNS + x));
  return state.board.map((cell, index) => {
    const active = !ready && !state.over && piece.has(index);
    const kind = ready ? Number(sample[index - state.board.length + sample.length] ?? 0) : active ? state.piece.kind : cell;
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

const ImpactFX = memo(function ImpactFX({ impact }: { impact: Impact }) {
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
      {cleared.map(y => <span key={y} className="block-clear" style={{ top: row(y) }} />)}
      {(hard || cleared.length > 0) && <div className="block-sparks" style={{ top: row(bottom + .6), left: center * 10 + "%" }}>
        {Array.from({ length: cleared.length ? 22 : 10 }, (_, i) =>
          <i key={i} style={{ "--dx": ((i % 2 ? 1 : -1) * (14 + i * 17 % 78)) + "px", "--dy": -(16 + i * 29 % 75) + "px" } as CSSProperties} />)}
      </div>}
      {cleared.length > 0 && <b style={{ top: row(Math.max(3, cleared[0] - 1)) }}>+{points.toLocaleString()}</b>}
    </div>
  );
});

export function BlockGame() {
  const t = useTranslation();
  const { state, phase, setPhase, running, level, impact, controls, start, press, release, sound } = useBlockGame();
  const [settings, setSettings] = useState(false);
  const best = useBlockBest();
  const ready = phase === "ready";
  useEffect(() => { if (state.over) saveBlockBest(state.score); }, [state.over, state.score]);

  const cover = ready
    ? { title: "블록 쌓기", button: "시작하기", action: start }
    : state.over
      ? { title: "게임 종료", button: "다시 하기", action: start }
      : { title: "일시 정지", button: "계속하기", action: () => setPhase("playing") };

  return (
    <PlayPage title="블록 쌓기" back="/solo" className="block-page">
      <div className="block-game">
        <div className="block-card block-hold" data-locked={!state.canHold}>
          <h2><Repeat2 size={15} />{t("홀드")}<kbd>{keyName(controls.keys.hold)}</kbd></h2>
          <Preview kind={state.held} />
        </div>
        <div className="block-frame">
          <div className="block-board" role="img" aria-label={t("블록 게임판")} data-ready={ready}
            data-hit={impact && (impact.hard || impact.cleared.length) ? state.landed % 2 : undefined}>
            <Cells state={state} ready={ready} />
            {impact && <ImpactFX key={state.landed} impact={impact} />}
          </div>
          {!running && (
            <div className="block-cover" role="status" data-ready={ready}>
              {ready && <div className="block-emblem" aria-hidden="true"><Preview kind={3} gold /></div>}
              <strong>{t(cover.title)}</strong>
              {ready && <p>{t("가로줄을 빈칸 없이 채우면 사라져요.")}</p>}
              {state.over && <p>{t("점수")} <b>{state.score.toLocaleString()}</b></p>}
              {state.over && state.score > 0 && state.score >= best && <p>{t("최고 기록이에요!")}</p>}
              <button type="button" onClick={cover.action}><Play size={17} fill="currentColor" />{t(cover.button)}</button>
            </div>
          )}
        </div>
        <div className="block-card block-next">
          <h2><Layers3 size={16} />{t("다음")}<small>{PREVIEWS}</small></h2>
          {state.queue.slice(0, PREVIEWS).map((kind, index) => <div className="block-slot" key={index}>
            {index === 1 && <ChevronDown aria-hidden="true" size={14} />}
            <Preview kind={kind} />
          </div>)}
        </div>
        <dl className="block-card block-score">
          <div><dt>{t("점수")}</dt><dd>{state.score.toLocaleString()}</dd></div>
          <div><dt><Trophy size={14} />{t("최고 점수")}</dt><dd>{Math.max(best, state.score).toLocaleString()}</dd></div>
          <div><dt>{t("단계")}</dt><dd>{level}</dd></div>
          <div><dt>{t("지운 줄")}</dt><dd>{state.lines}</dd></div>
          <div className="block-meter" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < state.lines % 10} />)}</div>
        </dl>
        <div className="block-tools">
          <button type="button" aria-label={t("게임 설정")} onClick={() => { if (running) setPhase("paused"); setSettings(true); }}>
            <Settings2 size={18} /><span>{t("게임 설정")}</span>
          </button>
          <button type="button" aria-label={t(phase === "paused" ? "계속하기" : "일시 정지")} disabled={ready || state.over} onClick={() => setPhase(running ? "paused" : "playing")}>
            {phase === "paused" ? <Play size={16} /> : <Pause size={16} />}
            <span>{t(phase === "paused" ? "계속하기" : "일시 정지")}</span><kbd>P</kbd>
          </button>
        </div>
        <div className="block-pads">
          {padOrder.map(action => {
            const Icon = icons[action];
            return <button type="button" key={action} aria-label={t(labels[action])} disabled={!running}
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
              {action === "flip" ? "180°" : <Icon size={21} />}
            </button>;
          })}
        </div>
        <ul className="block-keys">
          {actions.map(action => <li key={action}><kbd>{keyName(controls.keys[action])}</kbd>{t(labels[action])}</li>)}
        </ul>
      </div>
      {settings && <BlockSettings close={() => setSettings(false)} preview={volume => { sound.unlock(volume); sound.play("drop", volume); }} />}
    </PlayPage>
  );
}
