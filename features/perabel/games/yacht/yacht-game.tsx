"use client";
import { useState } from "react";
import { ClipboardList, Dices, Table2 } from "lucide-react";
import { felt, rounded, type Art } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import type { TableShape, Thing } from "@/features/perabel/games/table-game/things";
import { useLanded } from "@/features/perabel/games/table-game/use-landed";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { LABELS, paintRow, pips, scoreBoard, type YachtView } from "@/features/perabel/games/yacht/yacht-board";
import { GameDialog } from "@/features/perabel/shared/game-dialog";

const RULES = [
  "차례마다 주사위 다섯 개를 굴리고, 남길 주사위를 골라 나머지를 다시 굴려요.",
  "굴리기를 마치면 비어 있는 족보 하나를 골라 점수를 적어요. 조건에 맞지 않으면 0점이에요.",
  "1부터 6까지의 족보는 그 숫자의 합을 받아요. 보너스를 켜면 합이 63점 이상일 때 35점을 더 받아요.",
  "모든 족보를 채운 뒤 총점이 가장 높은 사람이 이겨요.",
];
/** Picks 0-4 are dice to keep, the others are lines of the score board. */
const LINE = 10;
const DEEP = 10.6, DIE = 0.84;
const TRAY = { x: 2.62, z: -1.72, w: 4, d: 6.5, rim: true }, KEPT = 3.02;
const SHAPE = { deep: DEEP, tilt: 0.3, tray: TRAY } satisfies TableShape;
const BOARD = { x: -2.34, z: 0, w: 5.1, d: DEEP - 0.4 };
/** Where the dice lie before anybody has thrown them, and in the flat picture. */
const LYING: [number, number, number][] = [[-1.05, -1.7, -14], [0.95, -1.95, 11], [0, -0.1, 24], [-1.1, 1.65, 8], [1.1, 1.45, -19]];

const trayFelt = (c: Parameters<Art["face"]>[0], w: number, h: number) => {
  const light = c.createRadialGradient(w / 2, h * 0.42, w * 0.1, w / 2, h / 2, h * 0.75);
  light.addColorStop(0, "#a5402f");
  light.addColorStop(1, "#5f1c17");
  c.fillStyle = light;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#e9c27a55";
  c.lineWidth = w * 0.008;
  rounded(c, w * 0.05, w * 0.05, w * 0.9, h - w * 0.1, w * 0.05);
  c.stroke();
};
export const yachtArt: Art = {
  ground(c, _, height) {
    felt(c, "#2f7358", "#164231", undefined, height);
    // The tray as it looks from straight above
    const x = 500 + (TRAY.x - TRAY.w / 2) * 100, y = height / 2 + (TRAY.z - TRAY.d / 2) * 100;
    rounded(c, x - 20, y - 20, TRAY.w * 100 + 40, TRAY.d * 100 + 40, 16);
    c.fillStyle = "#6b3a1d";
    c.fill();
    c.save();
    c.translate(x, y);
    rounded(c, 0, 0, TRAY.w * 100, TRAY.d * 100, 10);
    c.clip();
    trayFelt(c, TRAY.w * 100, TRAY.d * 100);
    c.restore();
    // Five places for the dice that are kept
    for (let i = 0; i < 5; i++) {
      const w = DIE * 100 + 4;
      rounded(c, 500 + keptPlace(i) * 100 - w / 2, height / 2 + KEPT * 100 - w / 2, w, w, 12);
      c.fillStyle = "#0b2a1f77";
      c.fill();
      c.strokeStyle = "#d8b56a99";
      c.lineWidth = 3;
      c.stroke();
    }
  },
  face(c, face, height) {
    if (face[0] === "{") return paintRow(c, face, height);
    if (face === "tray") return trayFelt(c, 100, height);
    if (face === "slab") {
      c.fillStyle = "#5b3018";
      rounded(c, 0, 0, 100, height, 2);
      return c.fill();
    }
    rounded(c, 1, 1, 98, height - 2, 16);
    c.fillStyle = "#fdf9ee";
    c.fill();
    c.strokeStyle = "#d9cfb6";
    c.lineWidth = 2;
    c.stroke();
    pips(c, Number(face), 0, 0, 100);
  },
};
const keptPlace = (i: number) => TRAY.x + (i - 2) * (DIE + 0.07);

export function YachtGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<YachtView, null>(props as TableGameProps<YachtView, null>);
  const { game: g, view: v, t, active, mine, picks, name, seats } = match;
  const [sheet, setSheet] = useState(false);
  const acting = Math.max(0, g.players.indexOf(g.turnIds[0])), rolled = v.rolled > 0, roll = v.round * 100 + acting * 10 + v.rolled;
  const fallen = useLanded(roll), landed = !rolled || fallen, held = mine ? picks.filter((pick) => pick < 5) : v.held, may = mine && rolled && landed;
  const line = v.categories[(picks.find((pick) => pick >= LINE) ?? 0) - LINE];
  const said = (category: string) => t(LABELS[category] ?? category);

  // The kept dice stand in a row below the tray, in the order in which they were chosen.
  const things: Thing[] = Array.from({ length: 5 }, (_, i): Thing => {
    const kept = rolled && held.includes(i), [x, z, turn] = LYING[i];
    return {
      id: `die-${i}`, kind: "die", face: String(v.dice[i] ?? i + 1), w: DIE, d: DIE,
      ...(kept ? { x: keptPlace(held.indexOf(i)), z: KEPT, turn: 0 } : { x: TRAY.x + x, z: TRAY.z + z, turn }),
      // A new turn takes the dice back into the tray without a throw.
      roll: rolled ? roll : undefined, kept: v.held.includes(i), loose: !kept, layer: 3,
      pick: may && v.rollsLeft ? String(i) : undefined, label: `${t("주사위")} ${v.dice[i] ?? ""}${kept ? `, ${t("남김")}` : ""}`,
    };
  });
  things.push(...scoreBoard({
    view: v, scores: g.scores, seats, names: seats.map(name), active: g.phase === "playing" ? acting : -1, chosen: line, bonus: !!g.options.bonus, t, place: BOARD,
    offers: rolled && landed ? v.preview : {},
    pick: (category) => may && v.preview[category] !== undefined ? String(LINE + v.categories.indexOf(category)) : undefined,
  }));
  things.push({ id: "rolls", kind: "plate", x: TRAY.x, z: 4.42, w: 4.4, d: 0.8, text: { title: name(acting), value: `${"●".repeat(v.rollsLeft)}${"○".repeat(v.rolled)}`, bare: true } });

  async function throwDice() {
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
  const status = !mine ? waiting(match) : !rolled ? t("주사위를 굴려 주세요.") : !landed ? t("주사위가 굴러가고 있어요.")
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
    <TableMatch match={match} shape={SHAPE} art={yachtArt} ground="tray" things={things} status={status} onPick={pick} rules={RULES}
      info={[["라운드", `${Math.min(v.round, v.rounds)} / ${v.rounds}`]]}
      note={(at) => `${Object.keys(v.cards[at]).length} / ${v.categories.length}`}
      menu={<button type="button" onClick={() => setSheet(true)}><Table2 size={21} aria-hidden="true" /><span>{t("점수표")}</span></button>}
      actions={mine && <>
        <button type="button" className={line ? "secondary-button" : "primary-button"} disabled={!active || !v.rollsLeft || !landed || (rolled && held.length === 5)} onClick={() => void throwDice()}>
          <Dices size={17} aria-hidden="true" /> {t(rolled ? "다시 굴리기" : "굴리기")} ({v.rollsLeft})
        </button>
        <button type="button" className={line ? "primary-button" : "secondary-button"} disabled={!active || !line} onClick={record}>{line ? `${said(line)} +${v.preview[line]}` : t("점수 적기")}</button>
      </>} />
    {sheet && <GameDialog icon={<ClipboardList />} title={t("점수표")} onClose={() => setSheet(false)}>{table}</GameDialog>}
  </>;
}
