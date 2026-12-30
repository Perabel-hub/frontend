/** Rules of the falling block game. Every function returns a new state, so the same seed and moves always give the same game. */
export const COLUMNS = 10;
export const ROWS = 18;
/** Wood and dye colors of the seven blocks, by block number minus one. */
export const BLOCK_COLORS = ["#d9b679", "#8c5a3c", "#7f9a6b", "#c2694a", "#5f8088", "#e3cfa6", "#a88a9c"];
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
export type BlockState = {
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
  over: boolean;
};
export type BlockAction = "left" | "right" | "turn" | "down" | "drop" | "hold";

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
  if (queue.length < 5) [queue, seed] = refill(queue, seed);
  const piece = entering(queue[0]);
  return { ...state, queue: queue.slice(1), seed, piece, over: !fits(state.board, piece) };
}
export function newGame(seed: number): BlockState {
  return enter({ board: Array(COLUMNS * ROWS).fill(0), piece: entering(1), queue: [], held: null, canHold: true, seed, score: 0, lines: 0, landed: 0, over: false });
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
  const rows = Array.from({ length: ROWS }, (_, y) => board.slice(y * COLUMNS, (y + 1) * COLUMNS)).filter(row => row.includes(0));
  const cleared = ROWS - rows.length;
  const next = {
    ...state,
    board: [...Array(cleared * COLUMNS).fill(0), ...rows.flat()],
    canHold: true,
    score: state.score + LINE_POINTS[cleared] * levelOf(state),
    lines: state.lines + cleared,
    landed: state.landed + 1,
  };
  return above ? { ...next, over: true } : enter(next);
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
  if (action === "turn") {
    const turned = { ...piece, turn: (piece.turn + 1) % 4 };
    // Beside a wall or another block the turned block steps aside, or up one row.
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) {
      const moved = { ...turned, x: turned.x + dx, y: turned.y + dy };
      if (fits(board, moved)) return { ...state, piece: moved };
    }
    return state;
  }
  const moved = { ...piece, x: piece.x + (action === "left" ? -1 : 1) };
  return fits(board, moved) ? { ...state, piece: moved } : state;
}
