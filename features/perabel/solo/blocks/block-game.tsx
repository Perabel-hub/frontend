"use client";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { useRouter } from "next/navigation";
import { memo, useEffect, useState, type CSSProperties } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowDownToLine, Infinity as Endless, Timer, ChevronsUp,
  DoorOpen, Play, Repeat2, RotateCcw, RotateCw, Settings2,
} from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { PlayPage } from "@/features/perabel/shared/play-page";
import { saveBlockBest, useBlockBest } from "@/features/perabel/solo/blocks/block-best";
import { labels } from "@/features/perabel/solo/blocks/block-controls";
import { BlockSettings } from "@/features/perabel/solo/blocks/block-settings";
import {
  modes, type Mode, BLOCK_COLORS, COLUMNS, PREVIEWS, ROWS, landing, pieceCells, shapeCells, type BlockAction, type BlockState,
} from "@/features/perabel/solo/blocks/block-engine";
import { useBlockGame, type Impact } from "@/features/perabel/solo/blocks/use-block-game";
import "@/features/perabel/solo/blocks/block-game.css";

const icons = { left: ArrowLeft, right: ArrowRight, down: ArrowDown, drop: ArrowDownToLine,
  counter: RotateCcw, turn: RotateCw, hold: Repeat2 };
const padOrder: Exclude<BlockAction, "flip">[] = ["counter", "hold", "turn", "left", "down", "right", "drop"];
const sample = ["4000000000", "4440000005", "0220000055", "6220300775", "6613334770", "0611144440"].join("");
const formatTime = (seconds: number) => Math.floor(seconds / 60) + ":" + (seconds % 60).toFixed(2).padStart(5, "0");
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
      {(cleared.length ? cleared : [bottom]).map(y => {
        const burst = cleared.length > 0;
        const count = burst ? 18 : hard ? 14 : 6;
        return <div key={"sparks-" + y} className="block-sparks" style={{ top: row(y + .7) }}>
          {Array.from({ length: count }, (_, i) => {
            const angle = (i + .5) * Math.PI / count;
            const reach = (hard || burst ? 12 : 5) + (i * 7 % 9);
            return <i key={i} style={{
              left: (burst ? (i + .5) / count : center / COLUMNS) * 100 + "%",
              "--dx": Math.cos(angle) * reach + "cqw",
              "--dy": -Math.sin(angle) * reach + "cqw",
              animationDelay: (i * 19 % 65) + "ms",
            } as CSSProperties} />;
          })}
        </div>;
      })}
      {cleared.length > 0 && <b style={{ top: row(Math.max(3, cleared[0] - 1)) }}>+{points.toLocaleString()}</b>}
    </div>
  );
});

export function BlockGame() {
  const { userId } = useAuthSession();
  return <BlockSession key={userId} userId={userId} />;
}

function BlockSession({ userId }: { userId: string | null }) {
  const t = useTranslation();
  const { state, ready, countdown, running, impact, start, press, release, sound, settings: preferences } = useBlockGame(userId);
  const [settings, setSettings] = useState(false);
  const best = useBlockBest();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("classic");
  const { target } = modes[mode];
  const seconds = state.elapsed;
  const title = target && state.lines >= target ? "목표 달성" : "게임 종료";
  useEffect(() => {
    if (state.over && state.mode === "classic") saveBlockBest(state.score);
  }, [state.over, state.mode, state.score]);

  return (
    <PlayPage title="블록 쌓기" back="/solo" className="block-page">
      <div className="block-game">
        <div className="block-switch" role="group" aria-label={t("게임 모드")}>
          {(Object.keys(modes) as Mode[]).map(id => {
            const Icon = id === "classic" ? Endless : id === "rising" ? ChevronsUp : Timer;
            return <button type="button" key={id} aria-pressed={mode === id}
              title={running && mode !== id ? t("모드를 변경하면 새 게임이 시작됩니다.") : undefined}
              onClick={() => {
                if (id === mode) return;
                setMode(id);
                if (!ready) start(id);
              }}>
              <Icon size={17} />{t(modes[id].label)}
            </button>;
          })}
        </div>
        <div className="block-card block-hold" aria-label={t("홀드")} role="group" data-locked={!state.canHold}>
          <Preview kind={state.held} />
        </div>
        <div className="block-frame">
          <div className="block-board" role="img" aria-label={t("블록 게임판")} data-ready={ready}
            data-hit={impact && (impact.hard || impact.cleared.length) ? state.landed % 2 : undefined}>
            <Cells state={state} ready={ready} />
            {impact && <ImpactFX key={state.landed} impact={impact} />}
          </div>
          {countdown > 0 && <div className="block-cover block-count" role="status"><b key={countdown}>{countdown}</b></div>}
          {(ready || state.over) && (
            <div className="block-cover" role="status" data-ready={ready}>
              {ready && <div className="block-emblem" aria-hidden="true"><Preview kind={3} gold /></div>}
              {state.over && <strong>{t(title)}</strong>}
              <b>{t(modes[mode].label)}</b>
              {ready && target > 0 && <p>{t(mode === "rising"
                ? "7줄로 시작해 지운 만큼 다시 올라옵니다. 100줄을 지운 시간을 측정합니다."
                : "목표 줄 수까지 걸린 시간을 측정합니다.")}</p>}
              {state.over && target > 0 && <p>{t("경과 시간")} <b>{formatTime(seconds)}</b></p>}
              {state.over && <p>{t("점수")} <b>{state.score.toLocaleString()}</b></p>}
              {state.over && state.mode === "classic" && state.score > 0 && state.score >= best && <p>{t("최고 기록이에요!")}</p>}
              <button type="button" onClick={() => start(mode)}>
                <Play size={17} fill="currentColor" />{t("시작하기")}
              </button>
            </div>
          )}
        </div>
        <div className="block-card block-next" role="group" aria-label={t("다음")}>
          {state.queue.slice(0, PREVIEWS).map((kind, index) => <div className="block-slot" key={index}>
            <Preview kind={kind} />
          </div>)}
        </div>
        <dl className="block-card block-score">
          <div><dt>{t("점수")}</dt><dd>{state.score.toLocaleString()}</dd></div>
          <div><dt>{t("지운 줄")}</dt><dd>{state.lines}{target ? "/" + target : ""}</dd></div>
          {target > 0 && <div><dt>{t("경과 시간")}</dt>
            <dd>{formatTime(seconds)}</dd></div>}
        </dl>
        <div className="block-tools">
          <button type="button" aria-label={t("게임 설정")} onClick={() => setSettings(true)}>
            <Settings2 size={18} /><span>{t("게임 설정")}</span>
          </button>
          <button type="button" aria-label={t("방로비로")} onClick={() => router.push("/")}>
            <DoorOpen size={18} /><span>{t("방로비로")}</span>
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
              <Icon size={21} />
            </button>;
          })}
        </div>
      </div>
      {settings && <BlockSettings settings={preferences} key={preferences.status} close={() => setSettings(false)} preview={volume => { sound.unlock(volume); sound.play("drop", volume); }} />}
    </PlayPage>
  );
}
