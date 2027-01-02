import type { Shows } from "@/features/perabel/games/quoridor/quoridor-config";

export type Goal = "top" | "bottom" | "left" | "right";
export type Dir = "h" | "v";
export type Wall = { x: number; y: number; dir: Dir; seat: number };
export type Last = { seat: number; from?: number; wall?: Wall };
/** What the server tells about the board. */
export type QuoridorView = {
  size: number; pawns: { cell: number; goal: Goal }[]; walls: Wall[]; left: number[]; moves: number[]; spots: string[]; distances: number[]; last?: Last;
  /** Only the list of shows sets this: what a player would have chosen on their own device. The server never sends it. */
  rehearsal?: Rehearsal;
};
export type Rehearsal = { walling?: boolean; cross?: { x: number; y: number }; dir?: Dir; refuse?: { x: number; y: number; dir: Dir }; opening?: boolean; calm?: boolean; mute?: boolean; low?: boolean };
export type Ending = { winner: number; /** Only who arrived is shown arriving. */ kind: "arrive" | "resign" | "timeout" | "other" };
/** Everything the table has to know, as plain data. */
export type QuoridorState = {
  run: string; pawns: { cell: number; goal: Goal }[]; walls: Wall[]; left: number[]; last: Last | null;
  /** The seat of the viewer, or null for somebody who watches, and whose turn it is. */
  own: number | null; turn: number | null;
  /** The viewer may act at this moment, and what they can do. */
  active: boolean; moves: number[];
  placing: boolean; spots: string[]; cross: { x: number; y: number; dir: Dir; turns: boolean } | null; wanted: Dir;
  /** A place where no wall fits was pressed; the number tells one press from the next. */
  refused: { n: number; x: number; y: number; dir: Dir } | null;
  ending: Ending | null;
  /** The match has just begun in front of this viewer, and whether somebody still has to load it. */
  fresh: boolean; loading: boolean;
  names: string[]; photos: string[]; words: { turn: string; won: string; reason: string };
  look: { shows: Shows; calm: boolean };
};

export type Way = "step" | "jump" | "diagonal";
/** What the table shows. They only name what the server has already decided, or what the viewer does before they send it. */
export const eventNames = [
  "GAME_START", "TURN_START", "PAWN_SELECT", "PAWN_MOVE", "PAWN_JUMP", "PAWN_DIAGONAL", "PAWN_LAND", "WALL_SELECT", "WALL_ROTATE", "WALL_PREVIEW", "WALL_PLACE", "WALL_IMPACT", "WALL_LAST_USED",
  "INVALID_ACTION", "UNDO", "GOAL_REACHED", "GAME_WIN", "GAME_LOSE", "GAME_END",
] as const;
export type EventName = (typeof eventNames)[number];
export type Move = { seat: number; from: number; to: number; way: Way; /** The cell of the pawn it went over or round. */ over: number | null };
export type Happened =
  | { kind: "same" }
  /** Another match, or more than one thing at once as after a broken connection: nothing is played again. */
  | { kind: "other" }
  | { kind: "move"; event: "PAWN_MOVE" | "PAWN_JUMP" | "PAWN_DIAGONAL"; move: Move }
  | { kind: "wall"; event: "WALL_PLACE" | "WALL_LAST_USED"; wall: Wall; /** Its number among all walls on the board. */ at: number }
  | { kind: "undoMove"; event: "UNDO"; move: Move }
  | { kind: "undoWall"; event: "UNDO"; wall: Wall; at: number };
type Board = Pick<QuoridorState, "run" | "pawns" | "walls" | "last">;

const same = (a: Wall, b: Wall) => a.x === b.x && a.y === b.y && a.dir === b.dir && a.seat === b.seat;
/** Whether a wall stands between two cells that lie next to each other. */
export function blocked(walls: readonly Wall[], a: number, b: number, size: number) {
  const ax = a % size, ay = Math.floor(a / size), bx = b % size, by = Math.floor(b / size), x = Math.min(ax, bx), y = Math.min(ay, by);
  return ax === bx ? walls.some((wall) => wall.dir === "h" && wall.y === y && (wall.x === ax || wall.x === ax - 1)) : walls.some((wall) => wall.dir === "v" && wall.x === x && (wall.y === ay || wall.y === ay - 1));
}
/** How a pawn came from one cell to another. The server has allowed it; this only says what it looks like. */
export function wayOf(from: number, to: number, others: readonly number[], walls: readonly Wall[], size: number): Pick<Move, "way" | "over"> {
  const dx = to % size - from % size, dy = Math.floor(to / size) - Math.floor(from / size);
  if (Math.abs(dx) + Math.abs(dy) === 1) return { way: "step", over: null };
  if (Math.abs(dx) === 1 && Math.abs(dy) === 1) {
    const sides = [from + dx, from + dy * size].filter((cell) => others.includes(cell));
    return { way: "diagonal", over: sides.find((cell) => !blocked(walls, from, cell, size) && !blocked(walls, cell, to, size)) ?? sides[0] ?? null };
  }
  const middle = from + Math.sign(dx) + Math.sign(dy) * size;
  return { way: "jump", over: others.includes(middle) ? middle : null };
}
/** Compares two states that the server has sent one after the other. */
export function whatHappened(before: Board, after: Board, size: number): Happened {
  if (before.run !== after.run || before.pawns.length !== after.pawns.length) return { kind: "other" };
  const moved = after.pawns.flatMap(({ cell }, seat) => cell === before.pawns[seat].cell ? [] : [seat]), more = after.walls.length - before.walls.length, kept = Math.min(before.walls.length, after.walls.length);
  for (let i = 0; i < kept; i++) if (!same(before.walls[i], after.walls[i])) return { kind: "other" };
  if (!moved.length && !more) return { kind: "same" };
  if (moved.length + Math.abs(more) !== 1) return { kind: "other" };
  if (more) {
    const at = kept, wall = (more > 0 ? after : before).walls[at];
    if (more < 0) return { kind: "undoWall", event: "UNDO", wall, at };
    return { kind: "wall", event: "WALL_PLACE", wall, at };
  }
  const [seat] = moved, from = before.pawns[seat].cell, to = after.pawns[seat].cell, others = after.pawns.flatMap(({ cell }, i) => i === seat ? [] : [cell]);
  if (after.last?.seat === seat && after.last.from === from) {
    const way = wayOf(from, to, others, after.walls, size);
    return { kind: "move", event: ({ step: "PAWN_MOVE", jump: "PAWN_JUMP", diagonal: "PAWN_DIAGONAL" } as const)[way.way], move: { seat, from, to, ...way } };
  }
  // Taken back: the pawn stands again where its last move had begun.
  if (before.last?.seat === seat && before.last.from === to) return { kind: "undoMove", event: "UNDO", move: { seat, from, to, ...wayOf(to, from, others, after.walls, size) } };
  return { kind: "other" };
}

export const reaches = (cell: number, goal: Goal, size: number) => goal === "top" ? cell < size : goal === "bottom" ? cell >= size * (size - 1) : cell % size === (goal === "left" ? 0 : size - 1);
/** How many rows lie between a cell and a side of the board. */
export const rowsTo = (cell: number, goal: Goal, size: number) => goal === "top" ? Math.floor(cell / size) : goal === "bottom" ? size - 1 - Math.floor(cell / size) : goal === "left" ? cell % size : size - 1 - cell % size;
/** The cell in front of a pawn on its way, if it stands next to its goal and everybody can see that nothing is in between. */
export function nextToGoal({ pawns, walls }: Pick<QuoridorState, "pawns" | "walls">, seat: number, size: number) {
  const { cell, goal } = pawns[seat];
  if (rowsTo(cell, goal, size) !== 1) return false;
  const ahead = cell + { top: -size, bottom: size, left: -1, right: 1 }[goal];
  return !blocked(walls, cell, ahead, size) && !pawns.some((pawn) => pawn.cell === ahead);
}
/** How the match ended, read from what the server decided. */
export function endingOf({ phase, players, winnerIds, absent, result }: { phase: string; players: string[]; winnerIds: string[]; absent: string[]; result: string }, pawns: QuoridorView["pawns"], size: number): Ending | null {
  const winner = players.findIndex((id) => winnerIds.includes(id));
  if (phase !== "finished" || winner < 0) return null;
  if (reaches(pawns[winner].cell, pawns[winner].goal, size)) return { winner, kind: "arrive" };
  return { winner, kind: result.includes("시간") ? "timeout" : absent.length ? "resign" : "other" };
}

/** What a press on the table means: a cell, a crossing where a wall may stand, or the walls of the viewer. */
export const CROSS = 1000, RACK = 9000;
export const crossing = (x: number, y: number) => CROSS + y * 100 + x;
export const readPick = (at: number) => at === RACK ? { rack: true as const } : at >= CROSS ? { cross: { x: (at - CROSS) % 100, y: Math.floor((at - CROSS) / 100) } } : { cell: at };
/** Turned the way the player wants it, or the other way round where only that fits. Null where no wall fits at all. */
export function fitting(spots: readonly string[], x: number, y: number, wanted: Dir) {
  const fits = (dir: Dir) => spots.includes(`${dir}${x}-${y}`), other: Dir = wanted === "h" ? "v" : "h";
  return fits(wanted) ? { dir: wanted, turns: fits(other) } : fits(other) ? { dir: other, turns: false } : null;
}
