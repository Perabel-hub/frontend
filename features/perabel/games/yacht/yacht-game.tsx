"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ClipboardList, Dices, PencilLine, Table2 } from "lucide-react";
import { felt, rounded, type Art } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { ACROSS, type Dial, type TableShape, type Thing } from "@/features/perabel/games/table-game/things";
import { usePhotos } from "@/features/perabel/games/table-game/use-photos";
import { createDesk } from "@/features/perabel/games/table/desk";
import { useLanded } from "@/features/perabel/games/table-game/use-landed";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { LABELS, paintConsole, paintMedal, paintRolls, paintRow, paintTurn, pips, scoreBoard, type TurnFace, type YachtView } from "@/features/perabel/games/yacht/yacht-board";
import { seatColor } from "@/features/perabel/shared/game-catalog";
import type { MatchAction } from "@/features/perabel/shared/match-actions";
import { GameDialog } from "@/features/perabel/shared/game-dialog";

const RULES = [
  "차례마다 주사위 다섯 개를 굴리고, 남길 주사위를 골라 나머지를 다시 굴려요.",
  "굴리기를 마치면 비어 있는 족보 하나를 골라 점수를 적어요. 조건에 맞지 않으면 0점이에요.",
  "1부터 6까지의 족보는 그 숫자의 합을 받아요. 보너스를 켜면 합이 63점 이상일 때 35점을 더 받아요.",
  "점수표는 주사위판 옆에 있어요. 폰에서는 버튼으로 주사위판과 점수표를 오갈 수 있어요.",
  "모든 족보를 채운 뒤 총점이 가장 높은 사람이 이겨요.",
];
/** Picks 0-4 are dice to keep, the others are lines of the score board. */
const LINE = 10;
/** What the next medal hands to the game. */
const THROW = 5;
const DEEP = 10.6, DIE = 1.06;
const TRAY = { x: 0, z: -1.72, w: 9, d: 6.3, rim: true }, KEPT = { x: 0, z: 2.72 };
/** The score sheet lies beside the table, or takes its place on a phone. */
const PAGE = { w: 7.4, d: DEEP + 0.5 }, WHOLE_PAGE = { w: ACROSS + 0.3, d: DEEP + 0.5 };
const SHAPE = { deep: DEEP, tilt: 0.3, tray: TRAY, page: PAGE } satisfies TableShape;
/** The piece of wood at the near edge: the clock, whose turn it is, and a medal for each throw. */
const CONSOLE = { x: 0, z: 4.3, w: 9.6, d: 1.66 }, RAISED = 0.165, SPLIT = 1.3;
const CLOCK = { x: -3.98, z: CONSOLE.z, size: 1.34, lift: RAISED, to: null, reach: 1, tone: "#ffb52e" } satisfies Dial;
const MEDALS = { x: 3, z: 4.6, w: 0.76 };
/** How long a player sees what they have just written before a phone shows the dice again. */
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
  ground(c, _name, height) {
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
    if (face === "console") return paintConsole(c, height, 50 + SPLIT / CONSOLE.w * 100);
    if (face.startsWith("turn:")) return paintTurn(c, JSON.parse(face.slice(5)) as TurnFace, height);
    if (face.startsWith("rolls:")) return paintRolls(c, JSON.parse(face.slice(6)) as Parameters<typeof paintRolls>[1], height);
    if (face.startsWith("won-") || face.startsWith("open-")) return paintMedal(c, face.slice(face.indexOf("-") + 1), face[0] === "w");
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

  // A wide picture shows the score sheet beside the dice. On a phone it comes by itself when nothing is left to throw,
  // and the dice come back for the next turn. What was chosen by hand holds until then; whoever only watches keeps the side they have chosen.
  const points = g.phase !== "playing" || (may && !v.rollsLeft), moment = `${mine ? `${v.round}/${acting}` : ""}/${points}`;
  const [desk] = useState(createDesk), wide = useSyncExternalStore(desk.subscribe, desk.wide, () => false);
  const [side, setSide] = useState({ moment, back: points }), [writing, setWriting] = useState<"" | "sent" | "written">("");
  const sheetUp = !!writing || (side.moment === moment ? side.back : points), dice = wide || !sheetUp, lines = wide || sheetUp, photos = usePhotos(seats.map(match.photo));
  useEffect(() => {
    if (writing !== "written") return;
    const timer = setTimeout(() => setWriting(""), WRITTEN_MS);
    return () => clearTimeout(timer);
  }, [writing]);
  const flip: MatchAction = { kind: "flip", label: t(sheetUp ? "주사위판" : "점수표"), disabled: false, onPress: () => { setWriting(""); setSide({ moment, back: !sheetUp }); } };

  // The kept dice stand in a row below the tray, in the order in which they were chosen.
  const things: Thing[] = Array.from({ length: 5 }, (_, i): Thing => {
    const kept = rolled && held.includes(i), [x, z, turn] = LYING[i];
    return {
      id: `die-${i}`, kind: "die", face: String(v.dice[i] ?? i + 1), w: DIE, d: DIE,
      ...(kept ? { x: keptPlace(held.indexOf(i)), z: KEPT.z, turn: 0 } : { x: TRAY.x + x, z: TRAY.z + z, turn }),
      // A new turn takes the dice back into the tray without a throw.
      roll: rolled ? roll : undefined, kept: v.held.includes(i), loose: !kept, layer: 3,
      pick: may && dice && v.rollsLeft ? String(i) : undefined, label: `${t("주사위")} ${v.dice[i] ?? ""}${kept ? `, ${t("남김")}` : ""}`,
    };
  });
  things.push(...scoreBoard({
    view: v, scores: g.scores, seats, names: seats.map(name), active: g.phase === "playing" ? acting : -1, chosen: line, bonus: !!g.options.bonus, t, place: wide ? PAGE : WHOLE_PAGE,
    offers: rolled && landed ? v.preview : {}, dice: rolled && landed ? v.dice : [],
    pick: (category) => may && lines && v.preview[category] !== undefined ? String(LINE + v.categories.indexOf(category)) : undefined,
  }));
  const last = g.log.findLast(({ kind }) => kind === "score") as { seat?: number; category?: string; points?: number } | undefined, playing = g.phase === "playing";
  const turn: TurnFace = {
    name: name(acting), seat: acting, photo: photos[acting] ?? "", tone: seatColor(acting), mine, say: playing ? t(mine ? "내 차례" : "차례") : "",
    sub: last?.seat !== undefined && last.category ? `${name(last.seat)} · ${said(last.category)} +${last.points ?? 0}` : "",
  };
  // A medal for each throw of the turn. One that has been used is turned over to its golden side.
  const throws = v.rollsLeft + v.rolled, step = throws > 3 ? 0.82 : 0.98;
  things.push(
    { id: "console", kind: "slab", tone: "#35190f", ...CONSOLE },
    { id: "console-line", kind: "plate", face: "console", ...CONSOLE, lift: RAISED },
    { id: "turn", kind: "plate", face: `turn:${JSON.stringify(turn)}`, x: -1.02, z: CONSOLE.z, w: 4.36, d: 1.4, lift: RAISED, layer: 1, label: `${turn.name} ${turn.say}` },
    { id: "rolls", kind: "plate", face: `rolls:${JSON.stringify({ label: t("굴린 횟수"), used: v.rolled, all: throws })}`, x: MEDALS.x, z: 3.86, w: 3.1, d: 0.46, lift: RAISED, layer: 1 },
    ...Array.from({ length: throws }, (_, i): Thing => ({
      id: `medal-${i}`, kind: "medal", face: String(i + 1), down: i >= v.rolled, x: MEDALS.x + (i - (throws - 1) / 2) * step, z: MEDALS.z, w: MEDALS.w, d: MEDALS.w, lift: RAISED,
      pick: canThrow && dice && i === v.rolled ? String(THROW) : undefined, label: `${t("굴리기")} ${i + 1} / ${throws}`,
    })),
  );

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
    else if (at === THROW) void throwDice();
    else if (line === v.categories[at - LINE]) void record();
    else match.choose([...held, at]);
  }
  const status = !mine ? waiting(match) : !rolled ? t("주사위를 굴려 주세요.") : !landed ? t("주사위가 굴러가고 있어요.")
    : v.rollsLeft && dice ? t("남길 주사위를 고르고 다시 굴리거나, 점수표에 점수를 적으세요.") : t(lines ? "점수를 적을 족보를 선택하세요." : "점수표에 점수를 적으세요.");
  const table = <div className="tg-sheet"><table>
    <thead><tr><th>{t("족보")}</th>{seats.map((at) => <th key={at}>{name(at)}</th>)}</tr></thead>
    <tbody>
      {v.categories.map((category) => <tr key={category}><th>{said(category)}</th>{seats.map((at) => <td key={at}>{v.cards[at][category] ?? "–"}</td>)}</tr>)}
      <tr><th>{t("보너스")}</th>{seats.map((at) => <td key={at}>{v.bonus[at]}</td>)}</tr>
      <tr data-strong="true"><th>{t("총점")}</th>{seats.map((at) => <td key={at}>{g.scores[at]}</td>)}</tr>
    </tbody>
  </table></div>;
  return <>
    <TableMatch match={match} shape={SHAPE} art={yachtArt} ground="tray" things={things} status={status} onPick={pick} rules={RULES} roster={false} resign={false} desk={desk} dial={CLOCK} paged={!wide && sheetUp} tools={wide ? undefined : [flip]}
      info={[["라운드", `${Math.min(v.round, v.rounds)} / ${v.rounds}`]]}
      note={(at) => `${Object.keys(v.cards[at]).length} / ${v.categories.length}`}
      menu={<button type="button" onClick={() => setSheet(true)}><Table2 size={21} aria-hidden="true" /><span>{t("점수표")}</span></button>}
      actions={mine && <>
        {dice && <button type="button" className={wide && line ? "secondary-button" : "primary-button"} disabled={!canThrow} onClick={() => void throwDice()}>
          <Dices size={17} aria-hidden="true" /> {t(rolled ? "다시 굴리기" : "굴리기")} ({v.rollsLeft})
        </button>}
        {lines && <button type="button" className={wide && !line ? "secondary-button" : "primary-button"} disabled={!active || !line} onClick={() => void record()}><PencilLine size={17} aria-hidden="true" /> {line ? `${said(line)} +${v.preview[line]}` : t("점수 적기")}</button>}
      </>} />
    {sheet && <GameDialog icon={<ClipboardList />} title={t("점수표")} onClose={() => setSheet(false)}>{table}</GameDialog>}
  </>;
}
