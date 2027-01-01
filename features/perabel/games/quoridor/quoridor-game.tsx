"use client";
import { useState } from "react";
import { planksOf, rounded, write, type Art, type Ctx } from "@/features/perabel/games/table-game/paint";
import { photoOf } from "@/features/perabel/games/table/photos";
import { portrait } from "@/features/perabel/games/table/stage/desk-paint";
import { TableMatch, holdup } from "@/features/perabel/games/table-game/table-match";
import type { TableShape, Thing } from "@/features/perabel/games/table-game/things";
import { useFinale } from "@/features/perabel/games/table-game/use-finale";
import { usePhotos } from "@/features/perabel/games/table-game/use-photos";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";

type Goal = "top" | "bottom" | "left" | "right";
type Dir = "h" | "v";
type Wall = { x: number; y: number; dir: Dir; seat: number };
type QuoridorView = {
  size: number; pawns: { cell: number; goal: Goal }[]; walls: Wall[]; left: number[]; moves: number[]; spots: string[]; distances: number[];
  last?: { seat: number; from?: number; wall?: Wall };
};
/** The square of cells on the table. The grooves between them are a fifth as wide as a cell. */
const SHAPE = { tilt: 0.38, deep: 11.8 } satisfies TableShape;
/** The cells are blocks; pawns stand on them and walls between them. */
const BLOCK = 0.17;
const SIDE = 8.9, GROOVE = 0.2;
/** Where the coloured edges and the players lie, counted from the middle of the board. */
const EDGE = 4.72, SEAT = 5.36;
const CELLS = ["#bd8449", "#c9925a"], WOOD = "#ecd0a0";
const grid = (size: number) => { const cell = SIDE / (size + (size - 1) * GROOVE); return { cell, step: cell * (1 + GROOVE) }; };
/** A cell on the side that a player has to reach takes on most of their colour. */
function tinted(shade: number, seat: number | undefined) {
  if (seat === undefined) return CELLS[shade];
  const parts = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)), wood = parts(CELLS[shade]);
  return `#${parts(seatColor(seat)).map((part, i) => Math.round(part * 0.72 + wood[i] * 0.28).toString(16).padStart(2, "0")).join("")}`;
}
/** The show at the end: the winner arrives, their side lights up from there cell by cell, and their name appears. */
const lightUp = (size: number) => [450, ...Array<number>(size - 1).fill(80), 200, 2100];

/** The sign of a player that is let into the frame. `turn` is the viewer's own one, `next` that of anybody else who has to move. */
type Sign = { seat: number; name: string; left: number; photo: string; turn: boolean; next: boolean };

/** A plate of dark wood with a line of brass, the picture of the player in a ring of their colour and how many walls are left. */
function paintSign(c: Ctx, { seat, name, left, photo, turn, next }: Sign, h: number) {
  const r = h * 0.35, x = h * 0.52, size = h * 0.42, ink = turn ? "#3b1d08" : "#ffeccb";
  c.save();
  rounded(c, 0.4, 0.4, 99.2, h - 0.8, h * 0.24);
  c.clip();
  if (turn) {
    const brass = c.createLinearGradient(0, 0, 0, h);
    brass.addColorStop(0, "#ffe28a"); brass.addColorStop(0.5, "#f5bf45"); brass.addColorStop(1, "#d8952a");
    c.fillStyle = brass; c.fillRect(0, 0, 100, h);
  } else {
    c.scale(0.25, 0.25);
    planksOf(c, 0, 0, 400, h * 4, next ? "#6a3a18" : "#4a2611", "#1c0a03");
  }
  c.restore();
  rounded(c, h * 0.07, h * 0.07, 100 - h * 0.14, h * 0.86, h * 0.2);
  c.strokeStyle = turn ? "#8a4d12" : next ? "#ffd453" : "#b98a45";
  c.lineWidth = h * (next ? 0.07 : 0.035);
  c.stroke();
  portrait(c, { photo, active: false }, seat, x, h / 2, r, photoOf);
  c.beginPath(); c.arc(x, h / 2, r, 0, 7);
  c.strokeStyle = "#fff1d2"; c.lineWidth = h * 0.11; c.stroke();
  c.strokeStyle = seatColor(seat); c.lineWidth = h * 0.07; c.stroke();
  // How many walls are left stands in a well next to the rack.
  const well = h * 0.86, from = 100 - well - h * 0.16;
  rounded(c, from, h * 0.18, well, h * 0.64, h * 0.16);
  c.fillStyle = turn ? "#5a2f0e" : "#22100580"; c.fill();
  write(c, String(left), from + well / 2, h * 0.52, h * 0.48, { color: "#ffdf9a", weight: 800, max: well * 0.86 });
  const text = x + r + h * 0.16;
  write(c, name, text, h * 0.52, size, { color: ink, weight: 800, align: "left", max: from - text - h * 0.1 });
}

const quoridorArt: Art = {
  ground(c, name, height) {
    const size = Number(name), { cell, step } = grid(size), first = 500 - (size - 1) / 2 * step * 100, top = first + height / 2 - 500;
    planksOf(c, 0, 0, 1000, height, "#6d3b1d", "#2a1206");
    c.fillStyle = "#3d1d0c";
    rounded(c, 45, height / 2 - 455, 910, 910, 16);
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
    const [, kind, of] = /^([a-z]*)(.*)$/.exec(face)!;
    if (kind === "cell") {
      const [shade, seat] = of.split("-");
      c.save();
      rounded(c, 0, 0, 100, height, 10);
      c.clip();
      planksOf(c, 0, 0, 100, height, tinted(Number(shade), seat === undefined ? undefined : Number(seat)), "#6b3c16");
      c.restore();
      return;
    }
    if (kind === "name") return paintSign(c, JSON.parse(of) as Sign, height);
    if (kind === "rack") {
      // A groove in the frame with a slot for every wall the player had at the start
      const slots = Number(of), gap = 100 / slots, w = Math.min(height * 0.2, gap * 0.55);
      rounded(c, 0.4, height * 0.04, 99.2, height * 0.92, height * 0.14);
      c.fillStyle = "#2f1508"; c.fill();
      c.strokeStyle = "#b98a4588"; c.lineWidth = height * 0.03; c.stroke();
      for (let i = 0; i < slots; i++) {
        rounded(c, (i + 0.5) * gap - w / 2, height * 0.13, w, height * 0.74, w * 0.3);
        c.fillStyle = "#150702"; c.fill();
        c.strokeStyle = "#8a5a2c77"; c.lineWidth = height * 0.018; c.stroke();
      }
      return;
    }
    if (kind === "wall") {
      rounded(c, 0, 0, 100, height, Math.min(100, height) * 0.2);
      c.fillStyle = of ? seatColor(Number(of)) : "#f3d9a4";
      c.fill();
      c.strokeStyle = of ? "#fff6df" : "#8a5425";
      c.lineWidth = Math.min(100, height) * (of ? 0.16 : 0.08);
      c.stroke();
      return;
    }
    if (kind === "goal") {
      // Arrows that point off the board, to where this colour wants to go
      rounded(c, 0, 0, 100, height, height / 2);
      c.fillStyle = seatColor(Number(of));
      c.fill();
      c.strokeStyle = "#fff6df";
      c.lineCap = c.lineJoin = "round";
      c.lineWidth = height * 0.15;
      for (let i = 1; i < 18; i++) {
        const x = i * 100 / 18;
        c.beginPath(); c.moveTo(x - height * 0.3, height * 0.64); c.lineTo(x, height * 0.34); c.lineTo(x + height * 0.3, height * 0.64); c.stroke();
      }
      return;
    }
    if (kind === "from" || kind === "to") {
      // Inlaid in the block itself: a coloured frame, and on the cell that was left an arrow to where the pawn went
      const [seat, angle] = of.split("-"), color = seatColor(Number(seat));
      rounded(c, 7, 7, 86, height - 14, 9);
      c.fillStyle = `${color}${kind === "from" ? "59" : "8c"}`; c.fill();
      c.strokeStyle = "#fff6df"; c.lineWidth = 11; c.stroke();
      c.strokeStyle = color; c.lineWidth = 6; c.stroke();
      if (kind === "to") return;
      c.translate(50, height / 2);
      c.rotate(Number(angle) * Math.PI / 180);
      c.lineCap = c.lineJoin = "round";
      for (const [tone, width] of [["#fff6df", 19], [color, 10]] as const) {
        c.strokeStyle = tone; c.lineWidth = width;
        c.beginPath(); c.moveTo(0, 20); c.lineTo(0, -18); c.moveTo(-17, -3); c.lineTo(0, -20); c.lineTo(17, -3); c.stroke();
      }
      return;
    }
    if (kind === "turn") {
      // Two arrows in a circle: another touch turns the wall
      c.beginPath(); c.arc(50, 50, 46, 0, 7);
      c.fillStyle = "#1d5a45"; c.fill();
      c.strokeStyle = "#fff8e0"; c.lineWidth = 6; c.stroke();
      c.fillStyle = "#fff8e0"; c.lineWidth = 8;
      for (const start of [0, Math.PI]) {
        c.save();
        c.translate(50, 50);
        c.rotate(start);
        c.beginPath(); c.arc(0, 0, 24, 0.35, 2.45); c.stroke();
        c.rotate(2.45);
        c.beginPath(); c.moveTo(11, 0); c.lineTo(37, 0); c.lineTo(24, 19); c.fill();
        c.restore();
      }
      return;
    }
    if (kind === "win") {
      rounded(c, 3, 3, 94, height - 6, 12);
      const light = c.createRadialGradient(50, height / 2, 5, 50, height / 2, 66);
      light.addColorStop(0, "#fff7cf"); light.addColorStop(1, "#ffc22e");
      c.fillStyle = light; c.fill();
      c.strokeStyle = "#fffbe8"; c.lineWidth = 5; c.stroke();
      return;
    }
    if (kind === "fleck") {
      rounded(c, 6, 6, 88, height - 12, 14);
      c.fillStyle = ["#ffd24a", "#fff1b8", "#e89a1c"][Number(of) % 3] ?? "#ffd24a";
      c.fill();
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

export function QuoridorGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<QuoridorView, null>(props as TableGameProps<QuoridorView, null>);
  const { view: v, t, active, mine, picks, seat, seats, name } = match;
  const [walling, setWalling] = useState(false), [wanted, setWanted] = useState<Dir>("h");
  const photos = usePhotos(seats.map(match.photo));
  const { size } = v, { cell, step } = grid(size), half = (size - 1) / 2;
  const waits = lightUp(size), beat = useFinale(match.game, waits), ended = beat >= 0, showing = ended && beat < waits.length;
  const winner = ended ? seats.find((one) => match.game.winnerIds.includes(match.game.players[one])) : undefined;
  // Everybody starts at the bottom of their own table and walks up.
  const goal = v.pawns[Math.max(0, seat)].goal;
  const spin = ([x, z]: [number, number]): [number, number] => goal === "top" ? [x, z] : goal === "bottom" ? [-x, -z] : goal === "right" ? [z, -x] : [-z, x];
  const sideways = goal === "left" || goal === "right";
  const place = (x: number, y: number) => { const [px, pz] = spin([(x - half) * step, (y - half) * step]); return { x: px, z: pz }; };
  const at = (index: number) => place(index % size, Math.floor(index / size));
  const long = cell * 2 + cell * GROOVE, thin = cell * GROOVE * 0.95;
  const shape = (dir: Dir) => (dir === "h") !== sideways ? { w: long, d: thin } : { w: thin, d: long };
  const fits = (x: number, y: number, dir: Dir) => v.spots.includes(`${dir}${x}-${y}`);
  const placing = mine && walling && v.left[seat] > 0;
  const crossing = placing && picks.length ? { x: picks[0] % 100, y: Math.floor(picks[0] / 100) } : null;
  const other: Dir = wanted === "h" ? "v" : "h";
  const dir = crossing && !fits(crossing.x, crossing.y, wanted) ? other : wanted;

  const face = (one: number) => ({ seat: one, photo: photos[one] });
  const reaches = (index: number, side: Goal) => side === "top" ? index < size : side === "bottom" ? index >= size * (size - 1) : index % size === (side === "left" ? 0 : size - 1);
  /** Whose goal a cell is. A corner that belongs to two players keeps the colour of the wood. */
  const owner = (index: number) => { const all = seats.filter((one) => reaches(index, v.pawns[one].goal)); return all.length === 1 ? all[0] : undefined; };

  const things: Thing[] = Array.from({ length: size * size }, (_, i): Thing => {
    const shade = (i % size + Math.floor(i / size)) % 2, seat = owner(i);
    return { id: `cell-${i}`, kind: "slab", face: `cell${shade}${seat === undefined ? "" : `-${seat}`}`, tone: tinted(shade, seat), still: true, ...at(i), w: cell, d: cell };
  });
  v.pawns.forEach((pawn, i) => {
    const side: Record<Goal, [number, number]> = { top: [0, -EDGE], bottom: [0, EDGE], left: [-EDGE, 0], right: [EDGE, 0] }, [x, z] = spin(side[pawn.goal]);
    things.push({ id: `goal-${i}`, kind: "plate", face: `goal${i}`, x, z, w: SIDE, d: 0.24, turn: Math.round(Math.atan2(x, -z) * 180 / Math.PI), label: `${name(i)} ${t("도착 지점")}` });
  });
  // The last move: from where to where the pawn went, or the wall in the colour of the player who built it.
  const last = v.last;
  if (last?.from !== undefined) {
    // Every move has marks of its own, so that they appear where they belong instead of sliding there.
    const cellNow = v.pawns[last.seat].cell, from = at(last.from), to = at(cellNow), move = `${last.seat}-${last.from}-${cellNow}`;
    const angle = (Math.round(Math.atan2(to.x - from.x, from.z - to.z) * 180 / Math.PI) + 360) % 360;
    const mark = { kind: "plate", lift: BLOCK, layer: 1, w: cell, d: cell } as const;
    things.push({ id: `from-${move}`, face: `from${last.seat}-${angle}`, ...from, ...mark }, { id: `to-${move}`, face: `to${last.seat}`, ...to, ...mark });
  }
  v.walls.forEach((wall, i) => {
    const newest = !!last?.wall && i === v.walls.length - 1;
    things.push({ id: `wall-${i}`, kind: "wall", face: newest ? `wall${wall.seat}` : "wall", tone: newest ? seatColor(wall.seat) : WOOD, ...place(wall.x + 0.5, wall.y + 0.5), ...shape(wall.dir), layer: newest ? 4 : 3, from: [0, SEAT * (match.rel(wall.seat) ? -1 : 1)], glow: newest, label: `${name(wall.seat)} ${t("벽")}` });
  });
  const hopping = showing && [2, 3, 6, 7].includes(beat);
  v.pawns.forEach((pawn, i) => things.push({ id: `pawn-${i}`, kind: "pawn", face: String(i), tone: seatColor(i), ...at(pawn.cell), w: cell * 0.72, d: cell * 0.72, lift: i === winner && hopping ? 0.8 : BLOCK, layer: 5, selected: i === winner && hopping, label: `${name(i)} ${t("말")}` }));
  if (mine && !placing) for (const to of v.moves) things.push({ id: `move-${to}`, kind: "spot", face: "dot", ...at(to), lift: BLOCK, w: cell * 0.96, d: cell * 0.96, layer: 2, pick: `m${to}`, label: `${t("이동")} ${to % size + 1}, ${size - Math.floor(to / size)}` });
  if (placing) {
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (fits(x, y, "h") || fits(x, y, "v"))
      things.push({ id: `cross-${x}-${y}`, kind: "spot", face: "dot", ...place(x + 0.5, y + 0.5), w: step * 0.62, d: step * 0.62, lift: BLOCK, layer: 6, pick: `w${y * 100 + x}`, label: `${t("벽 위치")} ${x + 1}, ${y + 1}` });
    if (crossing) things.push({ id: "wall-new", kind: "wall", face: "wall", ...place(crossing.x + 0.5, crossing.y + 0.5), ...shape(dir), layer: 8, dim: true, glow: true });
    if (crossing && fits(crossing.x, crossing.y, other) && fits(crossing.x, crossing.y, wanted))
      things.push({ id: "turn-wall", kind: "plate", face: "turn", ...place(crossing.x + 0.5, crossing.y + 0.5), w: cell * 0.78, d: cell * 0.78, lift: 0.75, layer: 9, pick: `w${picks[0]}`, label: t("벽 돌리기") });
  }
  // Everybody sits at the side they start from: two face each other, four go round the corners. Their walls lie beside them.
  seats.forEach((one) => {
    const rel = match.rel(one), four = seats.length > 2, near = four ? rel === 0 || rel === 3 : rel === 0, z = near ? SEAT : -SEAT;
    const x = !four ? 0 : rel === 0 || rel === 1 ? -2.36 : 2.36, w = four ? 4.5 : SIDE, plate = four ? 2.9 : 4.1, room = w - plate - 0.1;
    const start = v.left[one] + v.walls.filter((wall) => wall.seat === one).length, gap = room / Math.max(1, start), from = x + w / 2 - room;
    const turn = mine && one === seat, sign: Sign = { seat: one, name: turn ? t("내 턴") : name(one), left: v.left[one], photo: photos[one], turn, next: !turn && match.turn(one) };
    // The own sign rises and turns to brass while the viewer has to move.
    things.push({ id: `name-${one}`, kind: "plate", face: `name${JSON.stringify(sign)}`, x: x - (w - plate) / 2, z: turn ? z + 0.2 : z, w: plate, d: 0.86, layer: 1, selected: turn, label: `${name(one)} · ${t("벽")} ${v.left[one]}` });
    if (start) things.push({ id: `rack-${one}`, kind: "plate", face: `rack${start}`, x: from + room / 2, z, w: room, d: 0.9 });
    for (let n = 0; n < v.left[one]; n++) things.push({ id: `left-${one}-${n}`, kind: "wall", face: "wall", tone: WOOD, still: true, x: from + (n + 0.5) * gap, z, w: Math.min(0.17, gap * 0.5), d: 0.64 });
  });
  if (winner !== undefined && ended) {
    const { cell: home, goal: side } = v.pawns[winner], spot = at(home), arrived = reaches(home, side);
    if (arrived) for (let i = 0; i < size * size; i++) if (reaches(i, side)) {
      const away = Math.abs(i % size - home % size) + Math.abs(Math.floor(i / size) - Math.floor(home / size));
      if (away < beat) things.push({ id: `win-${i}`, kind: "plate", face: "win", ...at(i), lift: BLOCK, layer: 2, w: cell, d: cell });
    }
    if (showing && beat >= 2) for (let i = 0; i < 30; i++) {
      const angle = i * 2.4, far = 0.9 + (i * 7 % 10) * 0.36, x = spot.x + Math.cos(angle) * far, z = spot.z + Math.sin(angle) * far;
      if (Math.abs(x) < 4.9 && Math.abs(z) < 5.7) things.push({ id: `fleck-${i}`, kind: "plate", face: `fleck${i % 3}`, x, z, w: 0.17 + i % 3 * 0.04, d: 0.12 + i % 4 * 0.03, turn: i * 47, lift: 0.3, layer: 9, from: [spot.x, spot.z] });
    }
    if (showing && beat >= size) things.push({ id: "winner", kind: "plate", x: 0, z: 0, w: 6.4, d: 1.4, lift: 1, layer: 20, from: [spot.x, spot.z], text: { title: `${name(winner)} ${t("승리!")}`, tone: seatColor(winner), active: true, big: true, face: face(winner) } });
  }

  const build = () => { if (crossing) void match.send({ type: "wall", ...crossing, dir }).then((done) => { if (done) setWalling(false); }); };
  function pick(value: string) {
    const index = Number(value.slice(1));
    if (value[0] === "m") void match.send({ type: "move", to: index });
    else if (index === picks[0]) setWanted(dir === "h" ? "v" : "h");
    else match.choose([index]);
  }
  const news = last ? `${name(last.seat)} · ${t(last.wall ? "벽을 놓았어요." : "말을 옮겼어요.")}` : t("벽으로 길을 막으며 반대편에 먼저 도착해 보세요.");
  const status = ended ? winner === undefined ? "" : `${name(winner)} ${t("승리!")}`
    : !mine ? holdup(match) || news : holdup(match);
  return <TableMatch match={match} shape={SHAPE} art={quoridorArt} ground={String(size)} things={things} status={status} onPick={pick} points={false} plain finale={showing}
    note={(one) => `${t("벽")} ${v.left[one]}`}
    actions={mine && <>
      <button type="button" className="secondary-button" aria-pressed={!placing} disabled={!active} onClick={() => { setWalling(false); match.choose([]); }}>{t("이동")}</button>
      <button type="button" className="secondary-button" aria-pressed={placing} disabled={!active || !v.spots.length} onClick={() => setWalling(true)}>{t("벽")} ({v.left[seat]})</button>
      {placing && <button type="button" className="primary-button" disabled={!active || !crossing} onClick={build}>{t("벽 놓기")}</button>}
    </>} />;
}
