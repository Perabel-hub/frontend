import { COLUMNS, newGame, play, ROWS, type BlockAction, type BlockState, type Mode } from "@/features/perabel/solo/blocks/block-engine";

/** One move of a show: what is pressed, how often, and how long the board is seen before it. */
type Step = [action: BlockAction, times?: number, wait?: number];
export type BlockEffect = { group: string; name: string; start: () => BlockState; steps: Step[] };

const I = 1, O = 2, T = 3;
/** The bottom rows of a board, a dot being an empty cell, and the block over it. */
function at(rows: string[], piece: Partial<BlockState["piece"]>, { mode = "marathon", ...more }: Partial<BlockState> & { mode?: Mode } = {}): BlockState {
  const game = newGame(1, mode), board = Array<number>(COLUMNS * ROWS).fill(0);
  rows.forEach((row, i) => [...row].forEach((cell, x) => { if (cell !== ".") board[(ROWS - rows.length + i) * COLUMNS + x] = cell === "8" ? 8 : (x + i * 2) % 7 + 1; }));
  return { ...game, board, piece: { kind: I, turn: 0, x: 3, y: 2, ...piece }, ...more };
}
const rows = (row: string, many: number) => Array<string>(many).fill(row);
const well = "#########.", gap = "########..", rest = ["##........", "###...##.."];
const LONG = { kind: I, turn: 1, x: 7 }, SQUARE = { kind: O, x: 8 };
const clear = (name: string, board: string[], piece: Partial<BlockState["piece"]>, more?: Parameters<typeof at>[2]): BlockEffect => ({ group: "줄 지우기", name, start: () => at(board, piece, more), steps: [["drop"]] });

export const blockEffects: BlockEffect[] = [
  clear("한 줄", ["##........", "######...."], { kind: I, x: 6 }),
  clear("두 줄", [...rest, ...rows(gap, 2)], SQUARE),
  clear("세 줄", ["#.........", ...rows(well, 3)], LONG),
  clear("네 줄 (페트리스)", [...rest, ...rows(well, 4)], LONG),
  clear("퍼펙트 클리어", rows(gap, 2), SQUARE),
  clear("페트리스 퍼펙트 클리어", rows(well, 4), LONG),
  { group: "기술", name: "T스핀 더블", start: () => at(["#....#....", "###...####", "####.#####"], { kind: T, turn: 3, x: 3 }), steps: [["down", ROWS], ["counter", 1, 500], ["drop", 1, 700]] },
  { group: "기술", name: "콤보", start: () => at([...rest, ...rows(gap, 8)], SQUARE, { queue: Array<number>(12).fill(O) }), steps: [["drop"], ...Array.from({ length: 3 }, (): Step[] => [["right", 4, 800], ["drop", 1, 200]]).flat()] },
  { group: "기술", name: "페트리스 연속 기술", start: () => at([...rest, ...rows(well, 8)], LONG, { queue: Array<number>(12).fill(I) }), steps: [["drop"], ["turn", 1, 1500], ["right", 4, 100], ["drop", 1, 300]] },
  { group: "진행", name: "높은 곳에서 떨어뜨리기", start: () => at(rest, { kind: T, x: 4 }), steps: [["drop"]] },
  { group: "진행", name: "단계 올라가기", start: () => at(["##........", "######...."], { kind: I, x: 6 }, { lines: 9 }), steps: [["drop"]] },
  { group: "진행", name: "디그에서 줄 올라오기", start: () => at(["##........", ...rows("888888888.", 4)], LONG, { mode: "dig" }), steps: [["drop"]] },
  { group: "진행", name: "위험한 높이", start: () => at(rows("####..####", 17), { kind: T, x: 0 }), steps: [["drop"]] },
  { group: "끝", name: "게임 종료", start: () => at(rows(well, 20), { kind: O, x: 4, y: 0 }, { queue: Array<number>(12).fill(O) }), steps: [["drop"]] },
  { group: "끝", name: "목표 달성", start: () => at([...rest, ...rows(gap, 2)], SQUARE, { mode: "sprint20", lines: 18, elapsed: 42.18 }), steps: [["drop"]] },
];

/** Presses this as often as it does something. */
export function press(state: BlockState, [action, times = 1]: Step): BlockState {
  let next = state;
  for (let i = 0; i < times; i++) {
    const moved = play(next, action);
    if (moved === next) break;
    next = moved;
  }
  return next;
}
