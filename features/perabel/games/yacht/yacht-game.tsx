"use client";
import { useEffect, useState } from "react";
import { ClipboardList, Dices, PencilLine, Table2 } from "lucide-react";
import { felt, rounded, type Art } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { ACROSS, type TableShape, type Thing } from "@/features/perabel/games/table-game/things";
import { useLanded } from "@/features/perabel/games/table-game/use-landed";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { LABELS, paintRow, pips, scoreBoard, type YachtView } from "@/features/perabel/games/yacht/yacht-board";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import type { MatchAction } from "@/features/perabel/shared/match-actions";
import { GameDialog } from "@/features/perabel/shared/game-dialog";

const RULES = [
  "차례마다 주사위 다섯 개를 굴리고, 남길 주사위를 골라 나머지를 다시 굴려요.",
  "굴리기를 마치면 비어 있는 족보 하나를 골라 점수를 적어요. 조건에 맞지 않으면 0점이에요.",
  "1부터 6까지의 족보는 그 숫자의 합을 받아요. 보너스를 켜면 합이 63점 이상일 때 35점을 더 받아요.",
  "판을 뒤집으면 한쪽에서는 주사위를 굴리고, 다른 쪽에서는 점수를 적어요.",
  "모든 족보를 채운 뒤 총점이 가장 높은 사람이 이겨요.",
];
/** Picks 0-4 are dice to keep, the others are lines of the score board. */
const LINE = 10;
/** What a cup that still stands hands to the game. */
const CUP = 5;
const DEEP = 10.6, DIE = 1.06;
const TRAY = { x: 0, z: -1.72, w: 9, d: 6.3, rim: true }, KEPT = { x: 0, z: 2.72 };
/** One side of the table is for throwing the dice, the other for writing the points. */
const SHAPE = { deep: DEEP, tilt: 0.3, tray: TRAY, back: "board" } satisfies TableShape;
const BOARD = { x: 0, z: 0, w: ACROSS - 0.4, d: DEEP - 0.4 };
/** The cups, one for each throw of a turn. The last one stands at the right edge. */
const CUPS = { x: 4.1, z: 4.32, w: 0.84, step: 1.24 };
/** How long a player sees what they have just written before the table turns back. */
const WRITTEN_MS = 1500;
/** Where the dice lie before anybody has thrown them. */
const LYING: [number, number, number][] = [[-2.9, -1.1, -14], [-0.2, -1.5, 11], [2.7, -0.9, 24], [-1.6, 1.3, 8], [1.5, 1.4, -19]];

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
  ground(c, name, height) {
    felt(c, "#2f7358", "#164231", undefined, height);
    if (name === SHAPE.back) return;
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
      rounded(c, 500 + keptPlace(i) * 100 - w / 2, height / 2 + KEPT.z * 100 - w / 2, w, w, 12);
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
const keptPlace = (i: number) => KEPT.x + (i - 2) * (DIE + 0.14);

export function YachtGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<YachtView, null>(props as TableGameProps<YachtView, null>);
  const { game: g, view: v, t, active, mine, picks, name, seats } = match;
  const [sheet, setSheet] = useState(false);
  const acting = Math.max(0, g.players.indexOf(g.turnIds[0])), rolled = v.rolled > 0, roll = v.round * 100 + acting * 10 + v.rolled;
  const fallen = useLanded(roll), landed = !rolled || fallen, held = mine ? picks.filter((pick) => pick < 5) : v.held, may = mine && rolled && landed;
  const line = v.categories[(picks.find((pick) => pick >= LINE) ?? 0) - LINE];
  const said = (category: string) => t(LABELS[category] ?? category);

  const canThrow = active && !!v.rollsLeft && landed && !(rolled && held.length === 5);

  // The table turns to the points by itself when nothing is left to throw, and back to the dice for the next turn.
  // Turning it by hand holds until then; whoever only watches keeps the side they have chosen.
  const points = g.phase !== "playing" || (may && !v.rollsLeft), moment = `${mine ? `${v.round}/${acting}` : ""}/${points}`;
  const [side, setSide] = useState({ moment, back: points }), [writing, setWriting] = useState<"" | "sent" | "written">("");
  const back = !!writing || (side.moment === moment ? side.back : points);
  useEffect(() => {
    if (writing !== "written") return;
    const timer = setTimeout(() => setWriting(""), WRITTEN_MS);
    return () => clearTimeout(timer);
  }, [writing]);
  const flip: MatchAction = { kind: "flip", label: t(back ? "주사위 굴리기" : "점수 적기"), disabled: false, onPress: () => { setWriting(""); setSide({ moment, back: !back }); } };

  // The kept dice stand in a row below the tray, in the order in which they were chosen.
  const things: Thing[] = Array.from({ length: 5 }, (_, i): Thing => {
    const kept = rolled && held.includes(i), [x, z, turn] = LYING[i];
    return {
      id: `die-${i}`, kind: "die", face: String(v.dice[i] ?? i + 1), w: DIE, d: DIE,
      ...(kept ? { x: keptPlace(held.indexOf(i)), z: KEPT.z, turn: 0 } : { x: TRAY.x + x, z: TRAY.z + z, turn }),
      // A new turn takes the dice back into the tray without a throw.
      roll: rolled ? roll : undefined, kept: v.held.includes(i), loose: !kept, layer: 3,
      pick: may && !back && v.rollsLeft ? String(i) : undefined, label: `${t("주사위")} ${v.dice[i] ?? ""}${kept ? `, ${t("남김")}` : ""}`,
    };
  });
  things.push(...scoreBoard({
    view: v, scores: g.scores, seats, names: seats.map(name), active: g.phase === "playing" ? acting : -1, chosen: line, bonus: !!g.options.bonus, t, place: BOARD,
    offers: rolled && landed ? v.preview : {}, dice: rolled && landed ? v.dice : [],
    pick: (category) => may && back && v.preview[category] !== undefined ? String(LINE + v.categories.indexOf(category)) : undefined,
  }));
  // A cup stands for every throw that is left. One that is used up has fallen over.
  const throws = v.rollsLeft + v.rolled;
  for (let i = 0; i < throws; i++) {
    const used = i >= v.rollsLeft, turn = used ? [28, 36, 24, 32][i % 4] : 0, lying = turn * Math.PI / 180, x = CUPS.x - (throws - 1 - i) * CUPS.step;
    things.push({
      id: `cup-${i}`, kind: "cup", w: CUPS.w, d: CUPS.w, down: used, turn,
      // It falls around its middle, so that it keeps to its own place.
      x: x + Math.sin(lying) * 0.5, z: CUPS.z - (used ? Math.cos(lying) * 0.5 : 0),
      pick: canThrow && !back && !used ? String(CUP) : undefined, label: `${t("남은 굴림")} ${v.rollsLeft}`,
    });
  }
  const last = g.log.findLast(({ kind }) => kind === "score") as { seat?: number; category?: string; points?: number } | undefined;
  things.push({ id: "player", kind: "plate", x: -2.75, z: 4.3, w: 3.7, d: 1, text: {
    title: name(acting), tone: seatColor(acting), active: g.phase === "playing",
    sub: last?.seat !== undefined && last.category ? `${name(last.seat)} · ${said(last.category)} +${last.points ?? 0}` : undefined,
  } });

  async function throwDice() {
    if (!canThrow) return;
    const hold = rolled ? held : [];
    if (await match.send({ type: "roll", hold })) match.choose(hold);
  }
  async function record() {
    if (!line) return;
    setWriting("sent");
    setWriting(await match.send({ type: "score", category: line }) ? "written" : "");
  }
  function pick(value: string) {
    const at = Number(value);
    if (at < 5) match.toggle(at);
    else if (at === CUP) void throwDice();
    else if (line === v.categories[at - LINE]) void record();
    else match.choose([...held, at]);
  }
  const status = !mine ? waiting(match) : !rolled ? t(back ? "판을 뒤집어 주사위를 굴려 주세요." : "주사위를 굴려 주세요.") : !landed ? t("주사위가 굴러가고 있어요.")
    : !back ? t(v.rollsLeft ? "남길 주사위를 고르고 다시 굴리거나, 판을 뒤집어 점수를 적으세요." : "판을 뒤집어 점수를 적으세요.") : t("점수를 적을 족보를 선택하세요.");
  const table = <div className="tg-sheet"><table>
    <thead><tr><th>{t("족보")}</th>{seats.map((at) => <th key={at}>{name(at)}</th>)}</tr></thead>
    <tbody>
      {v.categories.map((category) => <tr key={category}><th>{said(category)}</th>{seats.map((at) => <td key={at}>{v.cards[at][category] ?? "–"}</td>)}</tr>)}
      <tr><th>{t("보너스")}</th>{seats.map((at) => <td key={at}>{v.bonus[at]}</td>)}</tr>
      <tr data-strong="true"><th>{t("총점")}</th>{seats.map((at) => <td key={at}>{g.scores[at]}</td>)}</tr>
    </tbody>
  </table></div>;
  return <>
    <TableMatch match={match} shape={SHAPE} art={yachtArt} ground="tray" things={things} status={status} onPick={pick} rules={RULES} roster={false} resign={false} flipped={back} tools={[flip]}
      info={[["라운드", `${Math.min(v.round, v.rounds)} / ${v.rounds}`]]}
      note={(at) => `${Object.keys(v.cards[at]).length} / ${v.categories.length}`}
      menu={<button type="button" onClick={() => setSheet(true)}><Table2 size={21} aria-hidden="true" /><span>{t("점수표")}</span></button>}
      actions={mine && (back
        ? <button type="button" className="primary-button" disabled={!active || !line} onClick={() => void record()}><PencilLine size={17} aria-hidden="true" /> {line ? `${said(line)} +${v.preview[line]}` : t("점수 적기")}</button>
        : <button type="button" className="primary-button" disabled={!canThrow} onClick={() => void throwDice()}>
          <Dices size={17} aria-hidden="true" /> {t(rolled ? "다시 굴리기" : "굴리기")} ({v.rollsLeft})
        </button>)} />
    {sheet && <GameDialog icon={<ClipboardList />} title={t("점수표")} onClose={() => setSheet(false)}>{table}</GameDialog>}
  </>;
}
