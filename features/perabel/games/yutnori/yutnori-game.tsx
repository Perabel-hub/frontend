"use client";
import { planksOf, rounded, SERIF, write, type Art } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import type { TableShape, Thing } from "@/features/perabel/games/table-game/things";
import { useLanded } from "@/features/perabel/games/table-game/use-landed";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";

type YutView = {
  sides: number[]; pieces: { at: number }[][]; throws: number[]; throwsLeft: number; sticks: boolean[];
  last: number | null; thrown: number; moves: { piece: number; use: number; path: number[] }[];
};
const HOME = -1, DONE = 99;
/** The board takes nearly the whole table. Its spots reach this far from its middle, which lies a little behind that of the table. */
const DEEP = 10.4, HALF = 3.7, MIDDLE = -0.6, FRAME = HALF + 0.75;
/** The sticks are thrown right onto the board and then gathered in its near field, where they cover no spot. */
const SHAPE = { deep: DEEP, tilt: 0.34, tray: { x: 0, z: MIDDLE, w: 7.4, d: 7.4 } } satisfies TableShape;
const NAMES: Record<number, string> = { [-1]: "빽도", 0: "낙", 1: "도", 2: "개 (윷)", 3: "걸", 4: "윷", 5: "모" };
const RULES = [
  "차례마다 윷가락 네 개를 던져 나온 만큼 말을 움직여요. 도 1칸, 개 2칸, 걸 3칸, 윷 4칸, 모 5칸이에요.",
  "윷이나 모가 나오면 한 번 더 던져요.",
  "모서리나 가운데에 멈추면 다음 차례에 지름길로 갈 수 있어요.",
  "상대 말이 있는 자리에 멈추면 그 말을 잡고 한 번 더 던져요. 잡힌 말은 처음부터 다시 출발해요.",
  "우리 말이 있는 자리에 멈추면 업어서 함께 움직여요.",
  "표시된 윷가락 하나만 뒤집히면 빽도로 한 칸 뒤로 가요. 방 설정에서 끌 수 있어요.",
  "모든 말이 먼저 출발점을 지나 나가면 이겨요.",
];

/** Where each spot of the board is on the table. 0 is the corner at the lower right. */
function spotPlace(spot: number): [number, number] {
  const step = 2 * HALF / 5, inner = HALF / 3;
  const [x, z] = spot === 22 ? [0, 0]
    : spot <= 5 ? [HALF, HALF - spot * step] : spot <= 10 ? [HALF - (spot - 5) * step, -HALF]
    : spot <= 15 ? [-HALF, -HALF + (spot - 10) * step] : spot <= 19 ? [-HALF + (spot - 15) * step, HALF]
    // 20, 21, 23 and 24 run from the upper right to the lower left, 25 to 28 from the upper left to the lower right.
    : spot <= 24 ? [HALF - (spot - 19) * inner, -HALF + (spot - 19) * inner]
    : [-HALF + (spot - (spot < 27 ? 24 : 23)) * inner, -HALF + (spot - (spot < 27 ? 24 : 23)) * inner];
  return [x, z + MIDDLE];
}
const SPOTS = [...Array.from({ length: 20 }, (_, i) => i), 20, 21, 22, 23, 24, 25, 26, 27, 28];
const paintAt = ([x, z]: [number, number]): [number, number] => [(x + 5) * 100, (z + DEEP / 2) * 100];

const yutArt: Art = {
  ground(c) {
    planksOf(c, 0, 0, 1000, DEEP * 100, "#a9763f", "#4d2a0e");
    c.fillStyle = "#e6cf9c";
    const edge = 2 * FRAME * 100, [left, far] = paintAt([-FRAME, MIDDLE - FRAME]);
    rounded(c, left, far, edge, edge, 24);
    c.fill();
    c.strokeStyle = "#6e4a22";
    c.lineWidth = 5;
    c.stroke();
    c.lineWidth = 2;
    rounded(c, left + 14, far + 14, edge - 28, edge - 28, 16);
    c.stroke();
    c.lineWidth = 6;
    c.strokeStyle = "#6b3f18";
    for (const line of [[0, 5, 10, 15, 0], [5, 15], [10, 0]]) {
      c.beginPath();
      line.forEach((spot, i) => { const [x, y] = paintAt(spotPlace(spot)); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
      c.stroke();
    }
    for (const spot of SPOTS) {
      const [x, y] = paintAt(spotPlace(spot)), corner = [0, 5, 10, 15, 22].includes(spot);
      c.beginPath();
      c.arc(x, y, corner ? 48 : 33, 0, 7);
      c.fillStyle = corner ? "#f8ecca" : "#c98f3d";
      c.fill();
      c.lineWidth = corner ? 6 : 4;
      c.stroke();
      if (corner) { c.beginPath(); c.arc(x, y, 38, 0, 7); c.strokeStyle = spot === 22 ? "#2b5fa0" : "#b3382a"; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#6b3f18"; }
    }
    const [x, y] = paintAt(spotPlace(0));
    write(c, "출발", x, y, 26, { color: "#5a2f10", font: SERIF });
  },
  face(c, face, height) {
    if (face === "back") face = "round";
    if (face === "flat" || face === "marked" || face === "round") {
      rounded(c, 8, 1, 84, height - 2, 26);
      c.fillStyle = face === "round" ? "#7b4a22" : "#f0d9a6";
      c.fill();
      c.strokeStyle = face === "round" ? "#4b2a10" : "#b88f4e";
      c.lineWidth = 5;
      c.stroke();
      c.lineWidth = 7;
      c.strokeStyle = face === "round" ? "#2f190a" : "#b3382a";
      const marks = face === "round" ? [0.25, 0.5, 0.75] : face === "marked" ? [0.5] : [];
      for (const at of marks) {
        c.beginPath();
        c.moveTo(30, height * at - 20); c.lineTo(70, height * at + 20); c.moveTo(70, height * at - 20); c.lineTo(30, height * at + 20);
        c.stroke();
      }
      return;
    }
    const color = seatColor(Number(face));
    c.beginPath(); c.arc(50, 50, 48, 0, 7); c.fillStyle = color; c.fill();
    c.strokeStyle = "#00000040"; c.lineWidth = 4; c.stroke();
    c.beginPath(); c.arc(50, 50, 32, 0, 7); c.strokeStyle = "#fff8e0cc"; c.lineWidth = 5; c.stroke();
    write(c, "馬", 50, 53, 36, { color: "#fff8e0", font: SERIF });
  },
};

export function YutnoriGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<YutView, null>(props as TableGameProps<YutView, null>);
  const { game: g, view: v, t, active, mine, stage, picks, seats, name } = match;
  const seat = g.players.indexOf(g.turnIds[0]), side = seat < 0 ? 0 : v.sides[seat], landed = useLanded(v.thrown), moving = stage === "move" && mine && landed;
  const movable = [...new Set(v.moves.map((move) => move.piece))];
  const chosen = movable.includes(picks[0]) ? picks[0] : movable.length === 1 ? movable[0] : undefined;
  const moves = moving ? v.moves.flatMap((move, index) => move.piece === chosen ? [{ ...move, index }] : []) : [];
  const go = (index: number) => { const move = v.moves[index]; void match.send({ type: "move", piece: move.piece, use: move.use }); };
  const owners = (at: number) => seats.filter((one) => v.sides[one] === at);

  const things: Thing[] = [];
  const total = v.pieces.length, wide = Math.min(4.4, 9.4 / total);
  v.pieces.forEach((pieces, team) => {
    const x = (team - (total - 1) / 2) * (9.6 / total), done = pieces.filter(({ at }) => at === DONE).length;
    things.push({ id: `side-${team}`, kind: "plate", x, z: 4.16, w: wide, d: 0.52, text: { title: owners(team).map(name).join(", "), value: `${done} / ${pieces.length}`, tone: seatColor(team), active: owners(team).some(match.turn) } });
    pieces.forEach(({ at }, i) => {
      const home = at === HOME || at === DONE;
      const below = home ? 0 : pieces.slice(0, i).filter((other) => other.at === at).length;
      const [px, pz] = home ? [x + (i - (pieces.length - 1) / 2) * 0.56, 4.76] : spotPlace(at);
      const same = team === side && moving && movable.some((piece) => piece === i || (!home && pieces[piece].at === at));
      const leader = same ? movable.find((piece) => piece === i || (!home && pieces[piece].at === at)) : undefined;
      things.push({
        id: `piece-${team}-${i}`, kind: "disc", face: String(team), tone: seatColor(team), w: home ? 0.5 : 0.72, d: home ? 0.5 : 0.72,
        x: px + below * 0.1, z: pz - below * 0.1, layer: 2 + below * 20, dim: at === DONE, glow: same && leader !== chosen, selected: same && leader === chosen,
        pick: leader !== undefined ? `p${leader}` : undefined, label: `${owners(team).map(name).join(", ")} ${t("말")} ${i + 1}${at === DONE ? `, ${t("나감")}` : ""}`,
      });
    });
  });
  for (const { index, path, use } of moves) {
    const to = path.at(-1)!;
    if (to === DONE) continue;
    const [x, z] = spotPlace(to);
    things.push({ id: `to-${index}`, kind: "spot", x, z, w: 0.95, d: 0.95, layer: 1, pick: `m${index}`, label: `${t(NAMES[v.throws[use]])} ${t("이동")}` });
    things.push({ id: `to-name-${index}`, kind: "plate", x, z: z - 0.66, w: 0.95, d: 0.4, layer: 45, text: { title: t(NAMES[v.throws[use]]), active: true } });
  }
  // The four sticks and what has been thrown but not used yet.
  for (let i = 0; i < 4; i++) {
    const flat = v.sticks[i] ?? false, fell = v.last === 0 && i === 3;
    things.push({
      id: `stick-${i}`, kind: "stick", face: flat ? i === 0 ? "marked" : "flat" : "round", down: !flat, w: 0.42, d: 1.3,
      // One that fell off the board lies beside it.
      x: fell ? FRAME + 0.29 : (i - 1.5) * 0.52, z: MIDDLE + (fell ? 0.6 : 2.3),
      turn: v.thrown ? fell ? 4 : (v.thrown * 31 + i * 47) % 7 - 3 : 0, roll: v.thrown, label: t(flat ? "윷가락 배" : "윷가락 등"),
    });
  }
  if (v.last !== null && landed) things.push({ id: "last", kind: "plate", x: 0, z: MIDDLE - 2.3, w: 1.7, d: 0.8, layer: 2, text: { title: t(NAMES[v.last]), active: true, big: true } });
  v.throws.forEach((steps, i) => (landed || i < v.throws.length - 1) && things.push({ id: `throw-${i}`, kind: "plate", x: 2.05 + Math.floor(i / 3) * 0.86, z: MIDDLE + (i % 3 - 1) * 0.56, w: 0.8, d: 0.5, layer: 2, text: { title: t(NAMES[steps]), active: moves.some(({ use }) => use === i) } }));

  const status = !landed && v.thrown ? t("윷가락이 구르고 있어요.") : stage === "throw" && mine ? t("윷을 던져 주세요.")
    : moving ? t(chosen === undefined ? "움직일 말을 골라 주세요." : "갈 곳을 선택해 주세요.")
    : stage === "passed" ? t(v.last === 0 ? "윷가락이 판 밖으로 떨어졌어요." : "움직일 수 있는 말이 없어요.") : waiting(match);
  return <TableMatch match={match} shape={SHAPE} art={yutArt} ground="board" things={things} status={status} rules={RULES} sign
    onPick={(value) => { const at = Number(value.slice(1)); if (value[0] === "m") go(at); else match.choose([at]); }}
    note={(at) => `${v.pieces[v.sides[at]].filter((piece) => piece.at !== HOME && piece.at !== DONE).length}${t("개 이동 중")}`}
    actions={mine && <>
      {stage === "throw" && <button type="button" className="primary-button" disabled={!active || !landed} onClick={() => void match.send({ type: "throw" })}>{t("윷 던지기")}{v.throwsLeft > 1 ? ` (${v.throwsLeft})` : ""}</button>}
      {moves.map(({ index, use, path }) => <button key={index} type="button" className="secondary-button" disabled={!active} onClick={() => go(index)}>
        {t(NAMES[v.throws[use]])} · {t(path.at(-1) === DONE ? "나가기" : "이동")}</button>)}
    </>} />;
}
