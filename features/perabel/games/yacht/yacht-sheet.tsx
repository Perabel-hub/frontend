"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import { PencilLine, Timer } from "lucide-react";
import { HOVER_MS, type Desk } from "@/features/perabel/games/table/desk";
import { meeting } from "@/features/perabel/games/yacht/effects/core/cue";
import { paletteOf } from "@/features/perabel/games/yacht/effects/presets/colors";
import { FLIGHT } from "@/features/perabel/games/yacht/effects/presets/timings";
import { type SheetRow } from "@/features/perabel/games/yacht/yacht-board";
import { Die, LineHint } from "@/features/perabel/games/yacht/yacht-hint";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import "@/features/perabel/games/yacht/yacht-sheet.css";

/** The cell that is being written while its show goes on, and how many milliseconds after its start the points leave for it. */
export type Writing = { id: string; seat: number; points: number; hit: boolean; leave: number };
/** The points fly as a light from the dice to their cell, over everything else on the page. */
function fly(cell: HTMLElement, color: string, pale: string) {
  const dialog = cell.closest("dialog"), surface = dialog?.firstElementChild?.getBoundingClientRect(), box = cell.getBoundingClientRect();
  if (!dialog || !surface) return;
  // The sheet is still on its way back, so its place at the end is worked out.
  const x = box.left + box.width / 2 - (surface.right - innerWidth), y = box.top + box.height / 2, from = meeting.seen ? { x: meeting.x * innerWidth, y: meeting.y * innerHeight } : { x: innerWidth * 0.4, y: innerHeight * 0.35 };
  for (let i = 0; i < 7; i++) {
    const light = document.createElement("i");
    light.className = "yacht-comet";
    light.style.cssText = `--color:${i % 3 ? color : pale};--size:${20 - i * 2.2}px`;
    dialog.append(light);
    const at = (u: number) => `translate(${from.x + (x - from.x) * u + Math.sin(Math.PI * u) * (i % 2 ? 14 : -10)}px, ${from.y + (y - from.y) * u - Math.sin(Math.PI * u) * 70}px)`;
    light.animate(Array.from({ length: 9 }, (_, n) => ({ transform: at(n / 8), opacity: n === 8 ? 0.9 : 1 - i * 0.1 })), { duration: FLIGHT - 40, delay: i * 14, easing: "cubic-bezier(.5,0,.8,.6)", fill: "backwards" }).finished.finally(() => light.remove());
  }
}

/** A finger that rests this long on a line asks what it is, and does not choose it. */
const REST_MS = 350;

type Props = {
  /** Stands beside the dice where nothing else names the sheet. */
  title?: string;
  rows: SheetRow[];
  seats: number[];
  /** The column of the player whose turn it is. */
  active: number;
  dice: number[];
  chosen?: string;
  cell: Writing | null;
  /** The viewer has written this line. Their sheet makes room for the show and comes back with the points. */
  own: boolean;
  desk: Desk;
  t: (text: string) => string;
  onPick: (pick: string) => void;
  /** The button that writes the chosen line; none for somebody who cannot write now. */
  write?: { label: string; disabled: boolean; onPress: () => void };
};
/** The score sheet as a page, for a phone that has no room for it beside the dice. */
export function YachtSheet({ title, rows, seats, active, dice, chosen, cell, own, desk, t, onPick, write }: Props) {
  // The sheet covers the clock on the table.
  const { time, urgent } = useSyncExternalStore(desk.subscribe, () => desk.get().turn, () => desk.get().turn);
  const page = useRef<HTMLDivElement>(null), key = cell && `${cell.id}/${cell.seat}`, leave = cell?.leave ?? 0, won = !!cell?.points;
  useEffect(() => {
    const root = page.current;
    if (!key || !root || !won || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (own) root.dataset.aside = "true";
    const [id, seat] = key.split("/"), { main, pale } = paletteOf(id);
    const timer = setTimeout(() => {
      delete root.dataset.aside;
      const goal = root.querySelector<HTMLElement>(`tr[data-line="${id}"] td:nth-of-type(${Number(seat) + 1})`);
      if (goal) fly(goal, main, pale);
    }, leave);
    return () => { clearTimeout(timer); delete root.dataset.aside; };
  }, [key, own, leave, won]);
  const [hint, setHint] = useState<{ id: string; up: number } | null>(null), finger = useRef({ timer: 0, x: 0, y: 0, asked: false });
  const explain = (id: string, line: Element) => { const root = page.current?.getBoundingClientRect(); if (root) setHint({ id, up: root.bottom - line.getBoundingClientRect().top + 6 }); };
  const rest = () => { clearTimeout(finger.current.timer); setHint(null); };
  useEffect(() => { const now = finger.current; return () => clearTimeout(now.timer); }, []);
  /** A mouse asks with the name of the line, where it has to stay for a moment, and not with the points. */
  const names = (id: string) => ({
    onPointerEnter(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const line = event.currentTarget;
      clearTimeout(finger.current.timer);
      finger.current.timer = window.setTimeout(() => explain(id, line), HOVER_MS);
    },
    onPointerLeave(event: PointerEvent) { if (event.pointerType === "mouse") rest(); },
  });
  /** A finger asks anywhere on the line, as long as it rests there. */
  const asks = (id: string) => ({
    onPointerDown(event: PointerEvent) {
      if (event.pointerType === "mouse") return;
      const line = event.currentTarget;
      clearTimeout(finger.current.timer);
      finger.current = { x: event.clientX, y: event.clientY, asked: false, timer: window.setTimeout(() => { finger.current.asked = true; explain(id, line); }, REST_MS) };
    },
    onPointerMove(event: PointerEvent) { if (event.pointerType !== "mouse" && Math.hypot(event.clientX - finger.current.x, event.clientY - finger.current.y) > 12) rest(); },
    onPointerUp(event: PointerEvent) { if (event.pointerType !== "mouse") rest(); },
    onPointerCancel: rest, onPointerLeave: rest,
    onContextMenu(event: { preventDefault: () => void }) { event.preventDefault(); },
  });
  const choose = (line: string) => { if (finger.current.asked) finger.current.asked = false; else onPick(line); };
  return <div ref={page} className="yacht-sheet" data-many={seats.length > 4}>
    <div className="yacht-sheet-top">
      {title && <strong aria-hidden="true">{title}</strong>}
      <span role="img" aria-label={`${t("주사위")} ${dice.join(", ") || "–"}`}>{Array.from({ length: 5 }, (_, i) => <Die key={i} n={dice[i] ?? 0} />)}</span>
      {time && <b data-urgent={urgent}><Timer size={16} aria-hidden="true" /><span className="sr-only">{t("남은 시간")}</span> {time}</b>}
    </div>
    <div className="yacht-sheet-lines"><table>
      <tbody>{rows.map(({ id, kind, label, pip, cells, last, pick, say, about }) => (
        <tr key={id} data-line={id} data-kind={kind} data-last={last} data-open={!!pick} data-chosen={chosen === id} data-about={!!about} onClick={pick ? () => choose(pick) : undefined} {...about && asks(about)}>
          <th scope="row" {...about && names(about)}>{pip && <Die n={pip} />}<span>{label}</span></th>
          {cells.map(({ text, look, mark }, i) => {
            const style = { "--seat": seatColor(seats[i]) } as CSSProperties;
            if (kind === "head") return <th key={i} scope="col" data-active={i === active} style={style}><span title={text}>{text}</span></th>;
            // The press is heard by the whole line.
            const hit = cell?.hit && i === cell.seat && (cell.id === id || (id === "total" && won)), glow = { "--glow": paletteOf(won ? cell?.id ?? "" : "zero").main } as CSSProperties;
            return <td key={i} data-active={i === active} data-look={look} data-mark={mark} data-hit={hit || undefined} style={hit ? glow : undefined}>{pick && i === active ? <button type="button" aria-pressed={chosen === id} aria-label={say}>{text}</button> : text}</td>;
          })}
        </tr>
      ))}</tbody>
    </table></div>
    {hint && <div className="yacht-hint" role="tooltip" style={{ position: "absolute", right: 12, bottom: hint.up, left: 12 }}><LineHint id={hint.id} t={t} /></div>}
    {write && <button type="button" className="primary-button yacht-sheet-write" disabled={write.disabled} onClick={write.onPress}><PencilLine size={18} aria-hidden="true" /> {write.label}</button>}
  </div>;
}
