"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Crosshair, Crown, FastForward, Footprints, ShieldOff } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useBoardSound, type BoardSound } from "@/features/perabel/games/board/board-sound";
import { countStep, countTiming, threatTiming } from "@/features/perabel/games/board/show-timing";
import type { BoardCallState } from "@/features/perabel/games/board/use-board-call";
import type { GoCount } from "@/features/perabel/games/go/use-go-count";
import { memberName, type BoardView, type GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/games/board/board-show.css";

/** Lies over the table without catching the pointer, between the header and what the player presses. */
function Layer({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLSpanElement | null>(null), page = slot?.closest("main");
  return <span ref={setSlot} hidden>{page && createPortal(<div className="board-show">{children}</div>, page)}</span>;
}

/** A large sign that is slammed onto the middle of the table: a Janggi piece, or a plate for the other games. */
function Stamp({ game, kind, children, note }: { game: string; kind: string; children: ReactNode; note?: ReactNode }) {
  return <div className="board-stamp" data-game={game} data-kind={kind} role="status">
    <i aria-hidden="true" /><i aria-hidden="true" />
    <strong>{game === "chess" && <Crown aria-hidden="true" />}<span>{children}</span></strong>
    {note && <small>{note}</small>}
  </div>;
}

type CallProps = { game: BoardView; state: BoardCallState; names: Record<string, string> };
/** Calls out an attacked king, and explains a mate step by step while the arrows on the board show it. */
export function BoardCallShow({ game: g, state: { call, step, skip }, names }: CallProps) {
  const t = useTranslation(), play = useBoardSound(), janggi = g.type === "janggi", kind = call?.kind;
  const escapes = call?.threat?.escapes.length ?? 0;
  useEffect(() => {
    if (!kind) return;
    const land = threatTiming.land - 60;
    if (!step) return play([[`${janggi ? "janggi" : "chess"}-${kind}` as BoardSound, kind === "answer" ? 260 : land]]);
    if (step === 2 && escapes) return play(Array.from({ length: escapes }, (_, k) => ["cross", k * threatTiming.escape + 40]));
    return play([["reason", 0]]);
    // `call` is a new one with every move, so a check that answers a check is heard as well.
  }, [call, kind, step, escapes, janggi, play]);
  if (!call) return null;
  const { threat, answered } = call;
  const words = {
    check: janggi ? answered ? "멍군 장군!" : "장군!" : "체크!",
    answer: "멍군!", mate: janggi ? "외통수!" : "체크메이트!", capture: "킹을 잡았습니다!",
  }[call.kind];
  if (call.kind !== "mate" || !step || !threat) return <Layer><Stamp key={`${g.moves.length}/${words}`} game={g.type} kind={call.kind}>{t(words)}</Stamp></Layer>;
  const attackers = [...new Set(threat.attackers.map(i => t(names[g.board[i].toLowerCase()])))].join(", ");
  const reasons = [
    { icon: Crosshair, title: `${t(janggi ? "왕을 공격하는 기물" : "킹을 공격하는 기물")}: ${attackers}`, text: t("화살표가 공격하는 길이에요.") },
    { icon: Footprints, title: t(threat.escapes.length ? "피할 곳이 없어요" : "움직일 빈칸이 없어요"), text: t(threat.escapes.length ? "갈 수 있는 칸마다 상대 기물이 지키고 있어요." : "주변이 자기 기물이나 판 끝으로 막혀 있어요.") },
    { icon: ShieldOff, title: t("막을 수도 없어요"), text: t("공격하는 기물을 잡거나 길을 막을 수가 없어요.") },
  ];
  return <Layer>
    <section className="board-reasons" data-game={g.type} aria-label={t(words)}>
      <header><strong>{t(words)}</strong><span>{t("왜 피할 수 없을까요?")}</span>
        <button type="button" onClick={skip}><FastForward size={15} aria-hidden="true" />{t(g.phase === "finished" ? "결과 보기" : "닫기")}</button></header>
      <ol role="status">{reasons.slice(0, step).map(({ icon: Icon, title, text }, i) => (
        <li key={i} data-now={i === step - 1}><Icon size={20} aria-hidden="true" /><p><b>{title}</b><small>{text}</small></p></li>
      ))}</ol>
    </section>
  </Layer>;
}

/** A number that runs up to its value. */
function Rolling({ to, ms }: { to: number; ms: number }) {
  const out = useRef<HTMLSpanElement>(null), from = useRef(0);
  useEffect(() => {
    const begin = performance.now(), first = from.current;
    let frame = 0;
    const run = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begin) / ms)), value = t === 1 ? to : Math.round(first + (to - first) * t);
      from.current = value;
      if (out.current) out.current.textContent = String(value);
      if (t < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [to, ms]);
  return <span ref={out}>0</span>;
}

/** Counts a finished match of Go: land, stones and komi run up beside each other until the lead and the winner are shown. */
export function GoCountShow({ game: g, room, count: { tally, step, showing, skip } }: { game: BoardView; room: GameRoom; count: GoCount }) {
  const t = useTranslation(), play = useBoardSound();
  const tiles = tally ? Math.max(tally.land[0].length, tally.land[1].length) : 0;
  useEffect(() => {
    if (!showing) return;
    if (step === countStep.clear) return play([["sweep", 60]]);
    if (step === countStep.land) {
      const clicks = Math.min(tiles, 26);
      return play(Array.from({ length: clicks }, (_, k) => ["stone", (k + 1) / clicks * countTiming.land * 0.94]));
    }
    return play([[step === countStep.lead ? "lead" : step === countStep.winner ? "winner" : "add", 0]]);
  }, [showing, step, tiles, play]);
  if (!tally || !showing) return null;
  const { land, stones, komi, total } = tally, lead = Math.abs(total[0] - total[1]), ahead = total[0] === total[1] ? -1 : total[0] > total[1] ? 0 : 1;
  const sides = ["흑", "백"], sum = (side: number) => (step >= countStep.land ? land[side].length : 0) + (step >= countStep.stones ? stones[side] : 0) + (step >= countStep.komi && side ? komi : 0);
  const time = step === countStep.land ? countTiming.land : 700, told = step >= countStep.lead;
  return <Layer>
    {step === countStep.winner && <Stamp game="go" kind={ahead < 0 ? "draw" : sides[ahead]} note={ahead < 0 ? undefined : memberName(room, g.players[ahead])}>{t(ahead < 0 ? "무승부" : ["흑 승리!", "백 승리!"][ahead])}</Stamp>}
    <section className="go-count" aria-label={t("계가")} data-told={told}>
      {[0, 1].map(side => <div key={side} className="go-count-side" data-side={side} data-ahead={told && ahead === side}>
        <header><i aria-hidden="true" /><b>{t(sides[side])}</b><span>{memberName(room, g.players[side])}</span></header>
        <strong><Rolling to={sum(side)} ms={time} /></strong>
        <dl>
          <div data-on={step >= countStep.land}><dt>{t("집")}</dt><dd>{land[side].length}</dd></div>
          <div data-on={step >= countStep.stones}><dt>{t("놓인 돌")}</dt><dd>{stones[side]}</dd></div>
          <div data-on={step >= countStep.komi}><dt>{t("덤")}</dt><dd>{side ? komi : 0}</dd></div>
        </dl>
      </div>)}
      <div className="go-count-bar" aria-hidden="true"><i style={{ width: `${step >= countStep.land && sum(0) + sum(1) ? sum(0) / (sum(0) + sum(1)) * 100 : 50}%`, transitionDuration: `${time}ms` }} /></div>
      <p role="status">{told ? ahead < 0 ? t("두 사람의 집이 같아요") : <><b>{t(sides[ahead])}</b> {t("쪽이")} <em>{lead}{t("집 (바둑)")}</em> {t("더 많아요")}</>
        : t(["죽은 돌을 들어내요", "집을 세고 있어요", "판에 놓인 돌을 더해요", "백에게 덤을 더해요"][step])}</p>
      <button type="button" onClick={skip}><FastForward size={15} aria-hidden="true" />{t("결과 보기")}</button>
    </section>
  </Layer>;
}

/** A short remark that goes away by itself. */
export function BoardNotice({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  return <Layer><p className="board-notice" role="status" onAnimationEnd={onDone}>{children}</p></Layer>;
}
