"use client";
import { useState } from "react";
import { ClipboardList, Dices, Table2 } from "lucide-react";
import { felt, rounded, type Art } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import type { Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { GameDialog } from "@/features/perabel/shared/game-dialog";

type YachtView = {
  dice: number[]; held: number[]; rolled: number; rollsLeft: number; round: number; rounds: number;
  categories: string[]; cards: Record<string, number>[]; bonus: number[]; preview: Record<string, number>;
};
const LABELS: Record<string, string> = {
  ones: "1", twos: "2", threes: "3", fours: "4", fives: "5", sixes: "6", choice: "초이스", threeKind: "트리플", fourKind: "포커",
  fullHouse: "풀하우스", smallStraight: "스몰 스트레이트", largeStraight: "라지 스트레이트", yacht: "야추",
};
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const RULES = [
  "차례마다 주사위 다섯 개를 굴리고, 남길 주사위를 골라 나머지를 다시 굴려요.",
  "굴리기를 마치면 비어 있는 족보 하나를 골라 점수를 적어요. 조건에 맞지 않으면 0점이에요.",
  "1부터 6까지의 족보는 그 숫자의 합을 받아요. 보너스를 켜면 합이 63점 이상일 때 35점을 더 받아요.",
  "모든 족보를 채운 뒤 총점이 가장 높은 사람이 이겨요.",
];
/** Picks 0-4 are dice to keep, the others are lines of the score card. */
const LINE = 10;

export const yachtArt: Art = {
  ground(c) {
    felt(c, "#2f7358", "#164231");
    rounded(c, 60, 50, 880, 345, 40);
    c.fillStyle = "#0b2a1f66";
    c.fill();
    c.strokeStyle = "#c9a45c";
    c.lineWidth = 6;
    c.stroke();
  },
  face(c, face, height) {
    rounded(c, 1, 1, 98, height - 2, 16);
    c.fillStyle = "#fdf9ee";
    c.fill();
    c.strokeStyle = "#d9cfb6";
    c.lineWidth = 2;
    c.stroke();
    const n = Number(face);
    c.fillStyle = n === 1 ? "#c0392b" : "#24302b";
    for (const at of PIPS[n] ?? []) {
      c.beginPath();
      c.arc(24 + at % 3 * 26, 24 + Math.floor(at / 3) * 26, n === 1 ? 14 : 9.5, 0, 7);
      c.fill();
    }
  },
};

export function YachtGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<YachtView, null>(props as TableGameProps<YachtView, null>);
  const { game: g, view: v, t, active, mine, picks, name, seat, seats } = match;
  const [sheet, setSheet] = useState(false);
  const rolled = v.rolled > 0, held = mine ? picks.filter((pick) => pick < 5) : v.held;
  const line = v.categories[(picks.find((pick) => pick >= LINE) ?? 0) - LINE];
  const acting = Math.max(0, g.players.indexOf(g.turnIds[0])), shown = mine || g.phase === "finished" ? Math.max(0, seat) : acting;
  const card = v.cards[shown], number = (value: number | undefined) => value === undefined ? "" : String(value);
  const said = (category: string) => t(LABELS[category] ?? category);

  const things: Thing[] = Array.from({ length: 5 }, (_, i): Thing => {
    const kept = rolled && held.includes(i);
    return {
      id: `die-${i}`, kind: "die", face: String(v.dice[i] ?? i + 1), w: 1.2, d: 1.2, x: (i - 2) * 1.6, z: kept ? -2.45 : -4.05,
      turn: kept || !rolled ? 0 : (v.rolled * 37 + i * 53) % 40 - 20, roll: held.includes(i) && v.held.includes(i) ? undefined : v.round * 100 + acting * 10 + v.rolled,
      dim: !rolled, glow: kept, pick: rolled && mine && v.rollsLeft ? String(i) : undefined, selected: false,
      label: `${t("주사위")} ${v.dice[i] ?? ""}${kept ? `, ${t("남김")}` : ""}`,
    };
  });
  const upper = v.categories.slice(0, 6), lower = v.categories.slice(6);
  things.push({ id: "owner", kind: "plate", x: 0, z: -1.2, w: 9.4, d: 0.62, text: { title: `${name(shown)} · ${t("점수표")}`, value: String(g.scores[shown]), bare: true } });
  [upper, lower].forEach((list, column) => list.forEach((category, row) => {
    const at = v.categories.indexOf(category), done = card[category] !== undefined, offer = mine && rolled && !done;
    things.push({
      id: `line-${category}`, kind: "plate", x: column ? 2.4 : -2.4, z: -0.48 + row * 0.85, w: 4.6, d: 0.77, selected: line === category,
      pick: offer ? String(LINE + at) : undefined,
      text: { title: said(category), value: done ? number(card[category]) : offer ? `+${v.preview[category]}` : "", faint: !done && !offer, active: offer && v.preview[category] > 0, tone: done ? "#315c49" : "#c9a45c" },
    });
  }));
  if (g.options.bonus) {
    const sum = upper.reduce((all, category) => all + (card[category] ?? 0), 0);
    things.push({ id: "bonus", kind: "plate", x: -2.4, z: -0.48 + 6 * 0.85, w: 4.6, d: 0.77, text: { title: t("보너스"), value: v.bonus[shown] ? `+${v.bonus[shown]}` : `${sum} / 63`, faint: !v.bonus[shown] } });
  }

  async function roll() {
    const hold = rolled ? held : [];
    if (await match.send({ type: "roll", hold })) match.choose(hold);
  }
  const record = () => { if (line) void match.send({ type: "score", category: line }); };
  function pick(value: string) {
    const at = Number(value);
    if (at < 5) match.toggle(at);
    else if (line === v.categories[at - LINE]) record();
    else match.choose([...held, at]);
  }
  const status = !mine ? waiting(match) : !rolled ? t("주사위를 굴려 주세요.")
    : v.rollsLeft ? t("남길 주사위를 고르고 다시 굴리거나 족보를 선택하세요.") : t("점수를 적을 족보를 선택하세요.");
  const table = <div className="tg-sheet"><table>
    <thead><tr><th>{t("족보")}</th>{seats.map((at) => <th key={at}>{name(at)}</th>)}</tr></thead>
    <tbody>
      {v.categories.map((category) => <tr key={category}><th>{said(category)}</th>{seats.map((at) => <td key={at}>{v.cards[at][category] ?? "–"}</td>)}</tr>)}
      <tr><th>{t("보너스")}</th>{seats.map((at) => <td key={at}>{v.bonus[at]}</td>)}</tr>
      <tr data-strong="true"><th>{t("총점")}</th>{seats.map((at) => <td key={at}>{g.scores[at]}</td>)}</tr>
    </tbody>
  </table></div>;
  return <>
    <TableMatch match={match} art={yachtArt} ground="tray" things={things} status={status} onPick={pick} rules={RULES}
      info={[["라운드", `${Math.min(v.round, v.rounds)} / ${v.rounds}`]]}
      note={(at) => `${Object.keys(v.cards[at]).length} / ${v.categories.length}`}
      menu={<button type="button" onClick={() => setSheet(true)}><Table2 size={21} aria-hidden="true" /><span>{t("점수표")}</span></button>}
      actions={mine && <>
        <button type="button" className="secondary-button" disabled={!active || !v.rollsLeft || (rolled && held.length === 5)} onClick={() => void roll()}>
          <Dices size={17} aria-hidden="true" /> {t(rolled ? "다시 굴리기" : "굴리기")} ({v.rollsLeft})
        </button>
        <button type="button" className="primary-button" disabled={!active || !line} onClick={record}>{line ? `${said(line)} +${v.preview[line]}` : t("점수 적기")}</button>
      </>} />
    {sheet && <GameDialog icon={<ClipboardList />} title={t("점수표")} onClose={() => setSheet(false)}>{table}</GameDialog>}
  </>;
}
