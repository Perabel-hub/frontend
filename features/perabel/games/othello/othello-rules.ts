/** The rules of Reversi as far as the shows need them. In a match only the server decides what may be played and what is turned over. */
const ways = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** The discs that the first (0) or second player (1) turns over by playing here. */
export function flipsOf(board: string[], to: number, side: number): number[] {
  if (board[to]) return [];
  const own = side ? "w" : "b";
  return ways.flatMap(([dx, dy]) => {
    const line: number[] = [];
    for (let x = to % 8 + dx, y = Math.floor(to / 8) + dy; x >= 0 && x < 8 && y >= 0 && y < 8; x += dx, y += dy) {
      const code = board[y * 8 + x];
      if (!code) return [];
      if (code === own) return line;
      line.push(y * 8 + x);
    }
    return [];
  });
}
export const movesOf = (board: string[], side: number) => board.flatMap((_, to) => (flipsOf(board, to, side).length ? [{ to }] : []));
export const countOf = (board: string[]): [number, number] => [board.filter((code) => code === "b").length, board.filter((code) => code === "w").length];
