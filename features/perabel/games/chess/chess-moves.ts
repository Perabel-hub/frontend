const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]], slanted = [[1, 1], [1, -1], [-1, 1], [-1, -1]], all = [...straight, ...slanted];
const leaps = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const ways: Record<string, number[][]> = { r: straight, b: slanted, q: all, k: all, n: leaps };
const black = (piece: string) => piece !== piece.toUpperCase();

/** Every square this piece attacks. A pawn attacks only sideways, also where nobody stands. */
export function chessReach(board: string[], from: number): number[] {
  const piece = board[from];
  if (!piece) return [];
  const kind = piece.toLowerCase(), x = from % 8, y = Math.floor(from / 8), out: number[] = [];
  const add = (tx: number, ty: number) => {
    if (tx < 0 || tx > 7 || ty < 0 || ty > 7) return false;
    const to = ty * 8 + tx;
    if (!board[to] || black(board[to]) !== black(piece)) out.push(to);
    return !board[to];
  };
  if (kind === "p") for (const dx of [-1, 1]) add(x + dx, y + (black(piece) ? 1 : -1));
  else for (const [dx, dy] of ways[kind]) for (let k = 1; add(x + dx * k, y + dy * k) && kind !== "n" && kind !== "k"; k++);
  return out;
}

/** The board after a move, with castling and a pawn taken in passing. */
export function chessAfter(board: string[], from: number, to: number) {
  const next = [...board], kind = board[from].toLowerCase();
  if (kind === "p" && !board[to] && from % 8 !== to % 8) next[to + (black(board[from]) ? -8 : 8)] = "";
  if (kind === "k" && Math.abs(to - from) === 2) {
    const rook = to > from ? from + 3 : from - 4;
    next[(from + to) / 2] = next[rook];
    next[rook] = "";
  }
  next[to] = next[from];
  next[from] = "";
  return next;
}
