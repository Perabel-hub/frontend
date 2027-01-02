"use client";
import { createPortal } from "react-dom";
import type { About } from "@/features/perabel/games/table/stage/input";
import { LABELS, PIPS } from "@/features/perabel/games/yacht/yacht-board";
import "@/features/perabel/games/yacht/yacht-hint.css";

type Say = { t: (text: string) => string };
export function Die({ n, faint }: { n: number; faint?: boolean }) {
  return <svg className="yacht-die" data-empty={!n} data-faint={faint} viewBox="0 0 30 30" aria-hidden="true">
    <rect x="1" y="1" width="28" height="28" rx="6" />
    {PIPS[n]?.map((at) => <circle key={at} cx={7.2 + at % 3 * 7.8} cy={7.2 + Math.floor(at / 3) * 7.8} r={n === 1 ? 4.6 : 3} data-one={n === 1} />)}
  </svg>;
}

/** What each line needs and gives, with dice as an example. The ones from `plain` on do not belong to it. */
const HINTS: Record<string, { text: string; dice: number[]; plain?: number; points: number }> = {
  choice: { text: "어떤 눈이든 다섯 개를 모두 더해요.", dice: [6, 5, 4, 3, 1], points: 19 },
  fourKind: { text: "같은 눈이 네 개 이상이면 다섯 개를 모두 더해요.", dice: [4, 4, 4, 4, 2], plain: 4, points: 18 },
  fullHouse: { text: "같은 눈 세 개와 두 개면 다섯 개를 모두 더해요.", dice: [3, 3, 3, 5, 5], points: 19 },
  smallStraight: { text: "숫자 네 개가 이어지면 15점이에요.", dice: [1, 2, 3, 4, 6], plain: 4, points: 15 },
  largeStraight: { text: "숫자 다섯 개가 이어지면 30점이에요.", dice: [2, 3, 4, 5, 6], points: 30 },
  yacht: { text: "같은 눈 다섯 개면 50점이에요.", dice: [6, 6, 6, 6, 6], points: 50 },
};
/** Explains one line of the score sheet. */
export function LineHint({ id, t }: Say & { id: string }) {
  const hint = HINTS[id];
  return hint && <>
    <strong>{t(LABELS[id])}</strong>
    <p>{t(hint.text)}</p>
    <span>{hint.dice.map((n, i) => <Die key={i} n={n} faint={i >= (hint.plain ?? 5)} />)}<b>{hint.points}</b></span>
  </>;
}
const WIDE = 306, HIGH = 150, GAP = 22;
/** Beside the mouse or the finger, over the table. */
export function FloatingHint({ about: { name, x, y }, t }: Say & { about: About }) {
  const left = x > WIDE + GAP * 2 ? x - WIDE - GAP : x + GAP, top = Math.max(12, Math.min(innerHeight - HIGH - 12, y - HIGH / 2));
  return createPortal(<div className="yacht-hint" role="tooltip" style={{ position: "fixed", left, top, width: WIDE }}><LineHint id={name} t={t} /></div>, document.body);
}
