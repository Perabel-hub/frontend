"use client";
import { useState } from "react";
import { planksOf, rounded, type Art } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import type { TableShape, Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";

type Goal = "top" | "bottom" | "left" | "right";
type Dir = "h" | "v";
type Wall = { x: number; y: number; dir: Dir; seat: number };
type QuoridorView = {
  size: number; pawns: { cell: number; goal: Goal }[]; walls: Wall[]; left: number[]; moves: number[]; spots: string[]; distances: number[];
  last?: { seat: number; from?: number; wall?: Wall };
};
const RULES = [
  "차례마다 말을 한 칸 옮기거나 벽을 하나 놓아요.",
  "처음 있던 변의 반대편에 먼저 도착하면 이겨요.",
  "벽은 두 칸 길이이고 다른 벽과 겹치거나 엇갈려 놓을 수 없어요.",
  "누구든지 목표까지 가는 길이 하나는 남아 있어야 해요.",
  "상대 말과 마주 보고 있으면 뛰어넘을 수 있어요. 뒤가 막혀 있으면 옆으로 비켜 가요.",
];
/** The square of cells on the table. The grooves between them are a fifth as wide as a cell. */
const SHAPE = { tilt: 0.38 } satisfies TableShape;
/** The cells are blocks; pawns stand on them and walls between them. */
const BLOCK = 0.17;
const SIDE = 8.9, MIDDLE = -0.75, GROOVE = 0.2;
const grid = (size: number) => { const cell = SIDE / (size + (size - 1) * GROOVE); return { cell, step: cell * (1 + GROOVE) }; };

const quoridorArt: Art = {
  ground(c, name) {
    const size = Number(name), { cell, step } = grid(size), first = 500 - (size - 1) / 2 * step * 100, top = 550 + MIDDLE * 100 - (size - 1) / 2 * step * 100;
    planksOf(c, 0, 0, 1000, 1100, "#6d3b1d", "#2a1206");
    c.fillStyle = "#3d1d0c";
    rounded(c, 40, 10, 920, 930, 18);
    c.fill();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const w = cell * 100;
      c.save();
      rounded(c, first + x * step * 100 - w / 2, top + y * step * 100 - w / 2, w, w, 9);
      c.clip();
      planksOf(c, first + x * step * 100 - w / 2, top + y * step * 100 - w / 2, w, w, (x + y) % 2 ? "#c58d52" : "#bd8449", "#6b3c16");
      c.restore();
    }
  },
  face(c, face, height) {
    if (face.startsWith("cell")) {
      c.save();
      rounded(c, 0, 0, 100, height, 10);
      c.clip();
      planksOf(c, 0, 0, 100, height, face === "cell1" ? CELLS[1] : CELLS[0], "#6b3c16");
      c.restore();
      return;
    }
    if (face === "wall") {
      rounded(c, 0, 0, 100, height, Math.min(100, height) * 0.2);
      c.fillStyle = "#f3d9a4";
      c.fill();
      c.strokeStyle = "#8a5425";
      c.lineWidth = Math.min(100, height) * 0.08;
      c.stroke();
      return;
    }
    const color = seatColor(Number(face));
    c.beginPath(); c.arc(50, 50, 46, 0, 7); c.fillStyle = color; c.fill();
    c.strokeStyle = "#0004"; c.lineWidth = 5; c.stroke();
    const shine = c.createRadialGradient(40, 36, 4, 50, 50, 30);
    shine.addColorStop(0, "#fffc"); shine.addColorStop(1, "#fff0");
    c.beginPath(); c.arc(50, 50, 27, 0, 7); c.fillStyle = color; c.fill(); c.strokeStyle = "#fff6"; c.stroke(); c.fillStyle = shine; c.fill();
  },
};

const CELLS = ["#bd8449", "#c9925a"];

export function QuoridorGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<QuoridorView, null>(props as TableGameProps<QuoridorView, null>);
  const { view: v, t, active, mine, picks, seat, seats, name } = match;
  const [walling, setWalling] = useState(false), [wanted, setWanted] = useState<Dir>("h");
  const { size } = v, { cell, step } = grid(size), half = (size - 1) / 2;
  // Everybody starts at the bottom of their own table and walks up.
  const goal = v.pawns[Math.max(0, seat)].goal;
  const spin = ([x, z]: [number, number]): [number, number] => goal === "top" ? [x, z] : goal === "bottom" ? [-x, -z] : goal === "right" ? [z, -x] : [-z, x];
  const sideways = goal === "left" || goal === "right";
  const place = (x: number, y: number) => { const [px, pz] = spin([(x - half) * step, (y - half) * step]); return { x: px, z: pz + MIDDLE }; };
  const at = (index: number) => place(index % size, Math.floor(index / size));
  const long = cell * 2 + cell * GROOVE, thin = cell * GROOVE * 0.95;
  const shape = (dir: Dir) => (dir === "h") !== sideways ? { w: long, d: thin } : { w: thin, d: long };
  const fits = (x: number, y: number, dir: Dir) => v.spots.includes(`${dir}${x}-${y}`);
  const placing = mine && walling && v.left[seat] > 0;
  const crossing = placing && picks.length ? { x: picks[0] % 100, y: Math.floor(picks[0] / 100) } : null;
  const other: Dir = wanted === "h" ? "v" : "h";
  const dir = crossing && !fits(crossing.x, crossing.y, wanted) ? other : wanted;

  const things: Thing[] = Array.from({ length: size * size }, (_, i): Thing => {
    const shade = (i % size + Math.floor(i / size)) % 2;
    return { id: `cell-${i}`, kind: "slab", face: `cell${shade}`, tone: CELLS[shade], still: true, ...at(i), w: cell, d: cell };
  });
  if (v.last?.from !== undefined) things.push({ id: "from", kind: "spot", ...at(v.last.from), lift: BLOCK, layer: 1, w: cell * 0.9, d: cell * 0.9 });
  v.walls.forEach((wall, i) => things.push({ id: `wall-${i}`, kind: "wall", face: "wall", ...place(wall.x + 0.5, wall.y + 0.5), ...shape(wall.dir), layer: 3, from: [0, 5], glow: v.last?.wall && i === v.walls.length - 1, label: `${name(wall.seat)} ${t("벽")}` }));
  v.pawns.forEach((pawn, i) => things.push({ id: `pawn-${i}`, kind: "pawn", face: String(i), tone: seatColor(i), ...at(pawn.cell), w: cell * 0.72, d: cell * 0.72, lift: BLOCK, layer: 5, glow: match.turn(i), label: `${name(i)} ${t("말")}` }));
  if (mine && !placing) for (const to of v.moves) things.push({ id: `move-${to}`, kind: "spot", face: "dot", ...at(to), lift: BLOCK, w: cell * 0.96, d: cell * 0.96, layer: 2, pick: `m${to}`, label: `${t("이동")} ${to % size + 1}, ${size - Math.floor(to / size)}` });
  if (placing) {
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (fits(x, y, "h") || fits(x, y, "v"))
      things.push({ id: `cross-${x}-${y}`, kind: "spot", face: "dot", ...place(x + 0.5, y + 0.5), w: step * 0.62, d: step * 0.62, lift: BLOCK, layer: 6, pick: `w${y * 100 + x}`, label: `${t("벽 위치")} ${x + 1}, ${y + 1}` });
    if (crossing) things.push({ id: "wall-new", kind: "wall", face: "wall", ...place(crossing.x + 0.5, crossing.y + 0.5), ...shape(dir), layer: 8, dim: true, glow: true });
  }
  // Beside each name stand the walls that are left, so that everybody sees them become fewer.
  seats.forEach((one, i) => {
    const x = (i - (seats.length - 1) / 2) * (9.6 / seats.length), w = Math.min(4.4, 9.4 / seats.length), room = w * 0.36, start = seats.length > 2 ? 5 : 10, gap = room / start;
    things.push({
      id: `name-${one}`, kind: "plate", x: x - (room + 0.12) / 2, z: 4.75, w: w - room - 0.12, d: 0.9,
      text: { title: name(one), sub: `${t("목표까지")} ${v.distances[one]}${t("칸")}`, tone: seatColor(one), active: match.turn(one) },
    });
    for (let n = 0; n < v.left[one]; n++) things.push({ id: `left-${one}-${n}`, kind: "wall", face: "wall", still: true, x: x + w / 2 - room + (n % start + 0.5) * gap, z: 4.75, w: gap * 0.55, d: 0.84 });
  });

  const build = () => { if (crossing) void match.send({ type: "wall", ...crossing, dir }).then((done) => { if (done) setWalling(false); }); };
  function pick(value: string) {
    const index = Number(value.slice(1));
    if (value[0] === "m") void match.send({ type: "move", to: index });
    else if (index === picks[0]) setWanted(dir === "h" ? "v" : "h");
    else match.choose([index]);
  }
  const status = !mine ? waiting(match) : placing ? t(crossing ? "같은 자리를 다시 누르면 벽을 돌릴 수 있어요." : "벽을 놓을 자리를 골라 주세요.") : t("움직일 칸을 고르거나 벽을 놓으세요.");
  return <TableMatch match={match} shape={SHAPE} art={quoridorArt} ground={String(size)} things={things} status={status} onPick={pick} rules={RULES} points={false}
    note={(one) => `${t("벽")} ${v.left[one]} · ${v.distances[one]}${t("칸")}`}
    actions={mine && <>
      <button type="button" className="secondary-button" aria-pressed={!placing} disabled={!active} onClick={() => { setWalling(false); match.choose([]); }}>{t("이동")}</button>
      <button type="button" className="secondary-button" aria-pressed={placing} disabled={!active || !v.spots.length} onClick={() => setWalling(true)}>{t("벽")} ({v.left[seat]})</button>
      {placing && <button type="button" className="primary-button" disabled={!active || !crossing} onClick={build}>{t("벽 놓기")}</button>}
    </>} />;
}
