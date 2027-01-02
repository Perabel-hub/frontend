import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Burst } from "@/features/perabel/games/table-game/things";
import { useTableSound } from "@/features/perabel/games/table-game/table-sound";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";
import { LABELS } from "@/features/perabel/games/yacht/yacht-board";
import "@/features/perabel/games/yacht/yacht-show.css";

/** The finest combination that lies on the table. */
export function finest(dice: number[]): string | null {
  const many = [1, 2, 3, 4, 5, 6].map((face) => dice.filter((n) => n === face).length), most = Math.max(...many);
  const run = (length: number) => [0, 1, 2].some((first) => first + length <= 6 && many.slice(first, first + length).every(Boolean));
  return most === 5 ? "yacht" : run(5) ? "largeStraight" : most === 4 ? "fourKind" : most === 3 && many.includes(2) ? "fullHouse" : run(4) ? "smallStraight" : null;
}

/** When the fireworks of five alike go off, and for how long the sign of any other combination is seen. */
const GRAND = [350, 380, 420, 2100], SMALL = [1700];
/** In the middle of the tray, and around it. */
const MIDDLE = { x: 0, z: -2.4, y: 0.7 };
const AROUND = [[-3.2, -3.6], [3.2, -3.6], [-3.4, -1], [3.4, -1], [0, -4.2], [0, -0.6]];
const TONES = ["#ffd45e", "#ff6b4a", "#63d8ff", "#9be36b", "#ff9de0", "#ffe9a8"];

type Props = {
  /** The same during one turn: a combination that still lies there after another throw is not celebrated again. */
  id: string;
  /** Empty while they roll. */
  dice: number[];
  /** What can still be written. */
  open: Record<string, number>;
  /** The score sheet lies beside the dice, which are then in the left part of the picture. */
  wide: boolean;
  t: (text: string) => string;
};
/** Celebrates a combination as soon as the dice lie still: five alike with fireworks over the table, the others with a few sparks. */
export function useYachtShow({ id, dice, open, wide, t }: Props) {
  const sound = useTableSound(), found = dice.length ? finest(dice) : null, grand = found === "yacht";
  const key = found && (grand || open[found] !== undefined) ? `${id}/${found}` : null;
  // The show goes on when the points are written meanwhile.
  const [hit, setHit] = useState({ key, category: found ?? "", points: 0 });
  if (found && key && key !== hit.key) setHit({ key, category: found, points: open[found] ?? 0 });
  const big = hit.category === "yacht", waits = big ? GRAND : SMALL, step = useSteps(hit.key, waits), on = step >= 0 && step < waits.length;
  useEffect(() => {
    if (!on) return;
    if (!big) sound.play("bonus", hit.category === "largeStraight" ? 4 : 1);
    else if (!step) { sound.play("total", 1); sound.play("success"); } else if (step === 2) sound.play("coins");
  }, [hit.key, step, on]); // eslint-disable-line react-hooks/exhaustive-deps

  const bursts: Burst[] = [];
  if (on) {
    bursts.push({ id: `${hit.key}/0`, ...MIDDLE, look: big ? "coins" : "sparks", much: big ? 2.4 : hit.category === "largeStraight" ? 1.5 : 0.9 });
    if (big) AROUND.slice(0, step * 2).forEach(([x, z], i) => bursts.push({ id: `${hit.key}/${i + 1}`, x, z, y: 0.5, look: i % 2 ? "coins" : "sparks", tone: TONES[i], much: 1.5 }));
  }
  const text = t(LABELS[hit.category] ?? "");
  return {
    bursts,
    // Over the whole window, also where the table ends.
    sign: on && createPortal(<div key={hit.key} className="yacht-show" data-grand={big} data-wide={wide} role="status">
      {big && <i aria-hidden="true" />}
      <p><strong aria-label={text}>{[...text].map((letter, i) => <span key={i} aria-hidden="true" style={{ "--at": i } as CSSProperties}>{letter === " " ? "\u00a0" : letter}</span>)}</strong>{!!hit.points && <b>+{hit.points}</b>}</p>
    </div>, document.body),
  };
}
