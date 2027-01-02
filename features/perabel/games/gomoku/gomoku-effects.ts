import { BEFORE, type Cast, type Effect, type Shot } from "@/features/perabel/effects/effect";
import type { GomokuView } from "@/features/perabel/shared/types";

const SIZE = 15;
type Place = [x: number, y: number];
/** The stones in the order in which they were played, Black first. `before` of them lie there already. */
function played({ id, players, now }: Cast, places: Place[], before: number, end?: { winner: number; cells: Place[] }): Shot[] {
  return Array.from({ length: places.length - before + 1 }, (_, i): Shot => {
    const moves = places.slice(0, before + i).map(([x, y], at) => ({ x, y, stone: (at % 2 + 1) as 1 | 2 })), over = !!end && moves.length === places.length;
    const board = Array<number>(SIZE * SIZE).fill(0);
    for (const { x, y, stone } of moves) board[y * SIZE + x] = stone;
    const game: GomokuView = {
      id, size: SIZE, phase: over ? "finished" : "playing", players, board, moves, turnId: over ? "" : players[moves.length % 2], winnerId: over ? players[end.winner] : null,
      winningCells: over ? end.cells.map(([x, y]) => y * SIZE + x) : [], result: over ? "오목을 완성했습니다." : "", turnSeconds: 0, startedAt: now, finishedAt: over ? now + 184_000 : null, allowUndo: false,
    };
    return { wait: i ? 900 : BEFORE, game };
  });
}
const row: Place[] = [[4, 7], [5, 7], [6, 7], [7, 7], [8, 7]], slant: Place[] = [[5, 5], [6, 6], [7, 7], [8, 8], [9, 9]];
const weave = (a: Place[], b: Place[]) => a.flatMap((place, i) => b[i] ? [place, b[i]] : [place]);
export const effects: Effect[] = [
  { group: "착수", name: "돌 놓기", players: 2, shots: (cast) => played(cast, [[7, 7], [8, 7], [7, 8], [7, 6]], 0) },
  { group: "승리", name: "오목 완성 (승리)", players: 2, shots: (cast) => played(cast, weave(row, [[5, 8], [6, 8], [7, 8], [6, 6]]), 7, { winner: 0, cells: row }) },
  { group: "승리", name: "오목 완성 (패배)", players: 2, shots: (cast) => played(cast, weave([[8, 7], [4, 5], [10, 5], [6, 9], [3, 11]], slant), 8, { winner: 1, cells: slant }) },
];
