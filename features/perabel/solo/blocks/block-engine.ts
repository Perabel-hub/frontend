/** Rules of the falling block game. Every function returns a new state, so the same seed and moves always give the same game. */
export const COLUMNS = 10;
export const ROWS = 18;
export const BLOCK_COLORS = ["#20daff", "#ffcd32", "#ae68ff", "#4986ff", "#ff813b", "#45e6a3", "#ff467d", "#62728d"];
/** What the board shows before the first game. */
export const SAMPLE: readonly number[] = ["4000000000", "4440000005", "0220000055", "6220300775", "6613334770", "0611144440"].join("").padStart(COLUMNS * ROWS, "0").split("").map(Number);
export const PREVIEWS = 5;
const LINE_POINTS = [0, 100, 300, 500, 800];

type Cell = readonly [x: number, y: number];
/** Cells of each block inside a square of the given size. */
const SHAPES: readonly { size: number; cells: readonly Cell[] }[] = [
  { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
  { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
];

export type Piece = { kind: number; turn: number; x: number; y: number };
export const modes = {
  classic: { label: "무제한", text: "끝날 때까지 쌓으며 최고 점수에 도전해요.", target: 0 },
  sprint: { label: "40줄", text: "40줄을 얼마나 빨리 지우는지 겨뤄요.", target: 40 },
  marathon: { label: "100줄", text: "100줄을 얼마나 빨리 지우는지 겨뤄요.", target: 100 },
  rising: { label: "상승 · 100줄", text: "아래에서 한 칸씩 빈 줄이 계속 올라와요.", target: 100 },
};
export type Mode = keyof typeof modes;
/** The number of a cell that came up from below. */
export const RISING = 8;
/** Rows that rise in the rising mode, and that always stay on the board. */
export const RISING_ROWS = 7;
export type BlockState = {
  mode: Mode;
  elapsed: number;
  /** 0 for an empty cell, otherwise the block number. */
  board: readonly number[];
  piece: Piece;
  queue: readonly number[];
  held: number | null;
  /** A block may be held once until the next one lands. */
  canHold: boolean;
  seed: number;
  score: number;
  lines: number;
  /** How many blocks have landed. */
  landed: number;
  /** Row positions before compaction, for the most recent landing. */
  cleared: number[];
  /** How many rows came up from below with the most recent landing. */
  risen: number;
  over: boolean;
};
export type BlockAction = "left" | "right" | "turn" | "counter" | "flip" | "down" | "drop" | "hold";

export function shapeCells(kind: number, turn = 0): Cell[] {
  const { size, cells } = SHAPES[kind - 1];
  return cells.map(([x, y]) => {
    for (let i = 0; i < turn; i++) [x, y] = [size - 1 - y, x];
    return [x, y];
  });
}
export const pieceCells = (piece: Piece): Cell[] => shapeCells(piece.kind, piece.turn).map(([x, y]) => [x + piece.x, y + piece.y]);

function random(seed: number): [value: number, seed: number] {
  const next = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}
/** Rows from below, each with one empty cell in a random column. */
function risingRows(count: number, seed: number): [rows: number[], seed: number] {
  const rows: number[] = [];
  for (let i = 0; i < count; i++) {
    let value;
    [value, seed] = random(seed);
    const gap = Math.floor(value * COLUMNS);
    for (let x = 0; x < COLUMNS; x++) rows.push(x === gap ? 0 : RISING);
  }
  return [rows, seed];
}
/** Deals all seven blocks in random order before any of them repeats. */
function refill(queue: readonly number[], seed: number): [number[], number] {
  const bag = [1, 2, 3, 4, 5, 6, 7];
  for (let i = bag.length - 1; i > 0; i--) {
    let value;
    [value, seed] = random(seed);
    const j = Math.floor(value * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return [[...queue, ...bag], seed];
}
const entering = (kind: number): Piece => ({ kind, turn: 0, x: Math.floor((COLUMNS - SHAPES[kind - 1].size) / 2), y: kind === 1 ? -1 : 0 });
const fits = (board: readonly number[], piece: Piece) =>
  pieceCells(piece).every(([x, y]) => x >= 0 && x < COLUMNS && y < ROWS && (y < 0 || !board[y * COLUMNS + x]));

function enter(state: BlockState): BlockState {
  let { queue, seed } = state;
  if (queue.length <= PREVIEWS) [queue, seed] = refill(queue, seed);
  const piece = entering(queue[0]);
  return { ...state, queue: queue.slice(1), seed, piece, over: !fits(state.board, piece) };
}
export function newGame(seed: number, mode: Mode = "classic"): BlockState {
  let below: number[] = [];
  if (mode === "rising") [below, seed] = risingRows(RISING_ROWS, seed);
  const board = [...Array(COLUMNS * ROWS - below.length).fill(0), ...below];
  return enter({ mode, elapsed: 0, board, piece: entering(1), queue: [], held: null, canHold: true, seed, score: 0, lines: 0, landed: 0, cleared: [], risen: 0, over: false });
}
export const levelOf = (state: BlockState) => Math.floor(state.lines / 10) + 1;
/** Milliseconds a block takes to fall one row. */
export const fallDelay = (level: number) => Math.max(80, Math.round(800 * 0.85 ** (level - 1)));
export const isGrounded = ({ board, piece }: BlockState) => !fits(board, { ...piece, y: piece.y + 1 });

export function landing({ board, piece }: BlockState): Piece {
  let y = piece.y;
  while (fits(board, { ...piece, y: y + 1 })) y++;
  return { ...piece, y };
}
function land(state: BlockState): BlockState {
  const board = [...state.board];
  let above = false;
  for (const [x, y] of pieceCells(state.piece)) {
    if (y < 0) above = true;
    else board[y * COLUMNS + x] = state.piece.kind;
  }
  const rows = Array.from({ length: ROWS }, (_, y) => board.slice(y * COLUMNS, (y + 1) * COLUMNS));
  const cleared = rows.flatMap((row, y) => row.includes(0) ? [] : [y]);
  const remaining = rows.filter(row => row.includes(0)).flat();
  // Every cleared row from below is followed by a new one, so there are always as many to dig through.
  const risen = state.mode === "rising" ? cleared.filter(y => rows[y].includes(RISING)).length : 0;
  const [below, seed] = risingRows(risen, state.seed);
  const next = {
    ...state,
    seed,
    cleared,
    risen,
    board: [...Array((cleared.length - risen) * COLUMNS).fill(0), ...remaining, ...below],
    canHold: true,
    score: state.score + LINE_POINTS[cleared.length] * levelOf(state),
    lines: state.lines + cleared.length,
    landed: state.landed + 1,
  };
  const { target } = modes[state.mode];
  return above || (target && next.lines >= target) ? { ...next, over: true } : enter(next);
}

/** One row down by itself. A block that can not fall any further lands. */
export function fall(state: BlockState): BlockState {
  if (state.over) return state;
  return isGrounded(state) ? land(state) : { ...state, piece: { ...state.piece, y: state.piece.y + 1 } };
}
export function play(state: BlockState, action: BlockAction): BlockState {
  if (state.over) return state;
  const { board, piece } = state;
  if (action === "drop") {
    const end = landing(state);
    return land({ ...state, piece: end, score: state.score + (end.y - piece.y) * 2 });
  }
  if (action === "down") return isGrounded(state) ? state : { ...fall(state), score: state.score + 1 };
  if (action === "hold") {
    if (!state.canHold) return state;
    const next = { ...state, held: piece.kind, canHold: false };
    if (state.held === null) return enter(next);
    const back = entering(state.held);
    return { ...next, piece: back, over: !fits(board, back) };
  }
  if (action === "turn" || action === "counter" || action === "flip") {
    // Test the final orientation directly, including half turns in tight spaces.
    const turns = action === "turn" ? 1 : action === "counter" ? 3 : 2;
    const turned = { ...piece, turn: (piece.turn + turns) % 4 };
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1]]) {
      const moved = { ...turned, x: turned.x + dx, y: turned.y + dy };
      if (fits(board, moved)) return { ...state, piece: moved };
    }
    return state;
  }
  const moved = { ...piece, x: piece.x + (action === "left" ? -1 : 1) };
  return fits(board, moved) ? { ...state, piece: moved } : state;
}

/** Catch up even after the browser throttles background timers. */
export function advanceClock(state: BlockState, seconds: number): BlockState {
  if (state.over || seconds <= state.elapsed || state.mode === "classic") return state;
  return { ...state, elapsed: seconds };
}
