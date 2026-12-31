import type { BoardView } from "@/features/perabel/shared/types";

/** What each player has on the board at the end of a match of Go. */
export type Tally = {
  /** The board without the dead stones. */
  board: string[];
  /** The empty points that belong to each player, from the top of the board down. */
  land: [number[], number[]];
  stones: [number, number];
  /** Extra points of White, who starts second. */
  komi: number;
  total: [number, number];
};

/** Counts stones and surrounded points, the same way as the server. */
export function tallyGo({ board: played, deadStones = [], width, komi = 0 }: Pick<BoardView, "board" | "deadStones" | "width" | "komi">): Tally {
  const board = played.map((stone, i) => (deadStones.includes(i) ? "" : stone));
  const land: Tally["land"] = [[], []], seen = new Set<number>();
  board.forEach((stone, start) => {
    if (stone || seen.has(start)) return;
    const area = [start], edge = new Set<string>();
    seen.add(start);
    for (const i of area) {
      const x = i % width;
      for (const n of [x ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
        if (n < 0 || n >= board.length) continue;
        if (board[n]) edge.add(board[n]);
        else if (!seen.has(n)) { seen.add(n); area.push(n); }
      }
    }
    if (edge.size === 1) land[edge.has("b") ? 0 : 1].push(...area);
  });
  for (const points of land) points.sort((a, b) => a - b);
  const count = (stone: string) => board.filter(each => each === stone).length, stones: [number, number] = [count("b"), count("w")];
  return { board, land, stones, komi, total: [stones[0] + land[0].length, stones[1] + land[1].length + komi] };
}
