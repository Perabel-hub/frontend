"use client";
import { useSyncExternalStore, type CSSProperties } from "react";
import { PencilLine, Timer } from "lucide-react";
import type { Desk } from "@/features/perabel/games/table/desk";
import { PIPS, type SheetRow } from "@/features/perabel/games/yacht/yacht-board";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import "@/features/perabel/games/yacht/yacht-sheet.css";

function Die({ n }: { n: number }) {
  return <svg className="yacht-die" data-empty={!n} viewBox="0 0 30 30" aria-hidden="true">
    <rect x="1" y="1" width="28" height="28" rx="6" />
    {PIPS[n]?.map((at) => <circle key={at} cx={7.2 + at % 3 * 7.8} cy={7.2 + Math.floor(at / 3) * 7.8} r={n === 1 ? 4.6 : 3} data-one={n === 1} />)}
  </svg>;
}

type Props = {
  /** Stands beside the dice where nothing else names the sheet. */
  title?: string;
  rows: SheetRow[];
  seats: number[];
  /** The column of the player whose turn it is. */
  active: number;
  dice: number[];
  chosen?: string;
  desk: Desk;
  t: (text: string) => string;
  onPick: (pick: string) => void;
  /** The button that writes the chosen line; none for somebody who cannot write now. */
  write?: { label: string; disabled: boolean; onPress: () => void };
};
/** The score sheet as a page, for a phone that has no room for it beside the dice. */
export function YachtSheet({ title, rows, seats, active, dice, chosen, desk, t, onPick, write }: Props) {
  // The sheet covers the clock on the table.
  const { time, urgent } = useSyncExternalStore(desk.subscribe, () => desk.get().turn, () => desk.get().turn);
  return <div className="yacht-sheet" data-many={seats.length > 4}>
    <div className="yacht-sheet-top">
      {title && <strong aria-hidden="true">{title}</strong>}
      <span role="img" aria-label={`${t("주사위")} ${dice.join(", ") || "–"}`}>{Array.from({ length: 5 }, (_, i) => <Die key={i} n={dice[i] ?? 0} />)}</span>
      {time && <b data-urgent={urgent}><Timer size={16} aria-hidden="true" /><span className="sr-only">{t("남은 시간")}</span> {time}</b>}
    </div>
    <div className="yacht-sheet-lines"><table>
      <tbody>{rows.map(({ id, kind, label, pip, cells, last, pick, say }) => (
        <tr key={id} data-kind={kind} data-last={last} data-open={!!pick} data-chosen={chosen === id} onClick={pick ? () => onPick(pick) : undefined}>
          <th scope="row">{pip && <Die n={pip} />}<span>{label}</span></th>
          {cells.map(({ text, look }, i) => {
            const style = { "--seat": seatColor(seats[i]) } as CSSProperties;
            if (kind === "head") return <th key={i} scope="col" data-active={i === active} style={style}><span title={text}>{text}</span></th>;
            // The press is heard by the whole line.
            return <td key={i} data-active={i === active} data-look={look}>{pick && i === active ? <button type="button" aria-pressed={chosen === id} aria-label={say}>{text}</button> : text}</td>;
          })}
        </tr>
      ))}</tbody>
    </table></div>
    {write && <button type="button" className="primary-button yacht-sheet-write" disabled={write.disabled} onClick={write.onPress}><PencilLine size={18} aria-hidden="true" /> {write.label}</button>}
  </div>;
}
