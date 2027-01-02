import { BEFORE, type Cast, type Effect, type Shot } from "@/features/perabel/effects/effect";
import type { GomokuView } from "@/features/perabel/shared/types";

const SIZE = 15;
type Place = [x: number, y: number];
const cellOf = ([x, y]: Place) => y * SIZE + x;
/** Writes down a match of Gomoku. Black is the viewer unless White is asked for, and every stone is told as the server tells it. */
function match({ id, players, now }: Cast, places: Place[], { white = false, ...start }: { white?: boolean } & Partial<GomokuView> = {}) {
  // The viewer always has the first seat on the stage, but may hold either colour.
  const seats = white ? [players[1], players[0]] : players;
  const stones = (list: Place[]) => {
    const board = Array<number>(SIZE * SIZE).fill(0), moves = list.map(([x, y], at) => ({ x, y, stone: (at % 2 + 1) as 1 | 2 }));
    for (const { x, y, stone } of moves) board[y * SIZE + x] = stone;
    return { board, moves, turnId: seats[moves.length % 2] };
  };
  let on = places, game: GomokuView = {
    id, size: SIZE, phase: "playing", players: seats, winnerId: null, winningCells: [], result: "", turnSeconds: 0, startedAt: now, finishedAt: null, allowUndo: true, forbidDoubleThree: false, ...stones(places), ...start,
  };
  const shots: Shot[] = [{ wait: BEFORE, game }];
  const told = {
    shots,
    change(wait: number, more: Partial<GomokuView>) { game = { ...game, ...more }; shots.push({ wait, game }); return told; },
    play(wait: number, place: Place, more: Partial<GomokuView> = {}) { on = [...on, place]; return told.change(wait, { ...stones(on), ...more }); },
    back(wait: number, count: number) { on = on.slice(0, on.length - count); return told.change(wait, { ...stones(on), undoRequest: null }); },
    over(winner: "흑" | "백" | null, result: string, more: Partial<GomokuView> = {}) {
      return told.change(0, { phase: "finished", turnId: "", endsAt: 0, winnerId: winner && seats[winner === "흑" ? 0 : 1], result, finishedAt: now + 184_000, undoRequest: null, drawRequest: null, ...more });
    },
    /** The stone that completes a row, which is told with the verdict, its last stone first. */
    five(place: Place, row: Place[]) {
      const winner = on.length % 2 ? "백" : "흑";
      on = [...on, place];
      return told.over(winner, `${winner} 승리 · 오목 완성`, { ...stones(on), turnId: "", winningCells: [cellOf(place), ...row.filter((other) => cellOf(other) !== cellOf(place)).map(cellOf)] });
    },
  };
  return told;
}
const line = ([x, y]: Place, [dx, dy]: Place, count = 5): Place[] => Array.from({ length: count }, (_, i) => [x + dx * i, y + dy * i]);
const weave = (a: Place[], b: Place[]) => a.flatMap((place, i) => b[i] ? [place, b[i]] : [place]);
const far: Place[] = [[2, 2], [12, 3], [3, 12], [11, 12], [1, 7], [13, 8], [6, 1], [9, 13]];
/** Black has four of these, and then the fifth, which is the one at `last`. */
const black = (cast: Cast, row: Place[], last = 4, others = far) => match(cast, weave(row.filter((_, i) => i !== last), others).slice(0, 8)).five(row[last], row).shots;
const show = (group: string, name: string, shots: Effect["shots"]): Effect => ({ group, name, players: 2, shots });
const middle: Place[] = [[7, 7], [8, 7], [7, 8], [7, 6], [6, 8], [8, 6], [9, 6], [8, 8], [8, 9], [6, 7]], flat = line([5, 7], [1, 0]), upright = line([7, 5], [0, 1]), down = line([5, 5], [1, 1]), up = line([5, 9], [1, -1]);
const tactics = { preview: { tactics: true } };

export const effects: Effect[] = [
  show("대국", "대국 시작", (cast) => match(cast, []).change(0, {}).shots),
  show("착수", "흑 착수", (cast) => match(cast, middle.slice(0, 4)).play(0, [6, 8]).shots),
  show("착수", "백 착수", (cast) => match(cast, middle.slice(0, 5), { white: true }).play(0, [8, 6]).shots),
  show("착수", "상대방 착수", (cast) => match(cast, middle.slice(0, 5)).play(0, [8, 6]).shots),
  show("착수", "마지막 착수 표시", (cast) => match(cast, middle.slice(0, 4)).play(1300, [6, 8]).play(1300, [8, 6]).play(0, [9, 6]).shots),
  show("착수", "금수 선택", (cast) => match(cast, [[6, 6], [2, 2], [7, 6], [12, 2], [8, 7], [2, 12], [8, 8], [12, 12]], { forbidDoubleThree: true }).change(0, { preview: { refused: cellOf([8, 6]) } }).shots),
  show("진행", "내 턴 시작", (cast) => match(cast, middle.slice(0, 5)).play(0, [8, 6]).shots),
  show("진행", "제한시간 임박", (cast) => match(cast, middle.slice(0, 6), { turnSeconds: 30, endsAt: cast.now + 13_000 }).change(11_000, {}).play(0, [9, 6], { endsAt: cast.now + 41_000 }).shots),
  show("진행", "무르기", (cast) => match(cast, middle).change(1500, { undoRequest: { playerId: cast.players[0], moveNumber: 10 } }).back(0, 2).shots),
  show("진행", "다음 대국 준비", (cast) => match(cast, middle).back(0, middle.length).shots),
  show("전술 (연습 전용)", "열린 3", (cast) => match(cast, [[6, 7], [2, 2], [7, 7], [12, 2]], tactics).play(0, [8, 7]).shots),
  show("전술 (연습 전용)", "열린 4", (cast) => match(cast, [[6, 7], [2, 2], [7, 7], [12, 2], [8, 7], [2, 12]], tactics).play(0, [9, 7]).shots),
  show("전술 (연습 전용)", "방어", (cast) => match(cast, [[6, 7], [5, 7], [7, 7], [12, 2], [8, 7], [2, 12], [9, 7]], tactics).play(0, [10, 7]).shots),
  show("승리", "가로 승리", (cast) => black(cast, flat)),
  show("승리", "세로 승리", (cast) => black(cast, upright)),
  show("승리", "좌상단 대각선 승리", (cast) => black(cast, down)),
  show("승리", "우상단 대각선 승리", (cast) => black(cast, up)),
  show("승리", "가운데 착수로 완성", (cast) => black(cast, flat, 2)),
  show("승리", "여러 방향 동시 승리", (cast) => match(cast, weave([...flat.filter((_, i) => i !== 2), ...upright.filter((_, i) => i !== 2)], far)).five([7, 7], flat).shots),
  show("승리", "흑 승리", (cast) => black(cast, flat, 4, [[5, 8], [6, 8], [7, 8], [6, 6]])),
  show("승리", "백 승리", (cast) => match(cast, weave([[2, 2], [7, 8], [12, 3], [6, 9], [3, 11]], up.slice(0, 4)), { white: true }).five(up[4], up).shots),
  show("승리", "패배", (cast) => match(cast, weave([[2, 2], [7, 8], [12, 3], [6, 9], [3, 11]], down.slice(0, 4))).five(down[4], down).shots),
  show("종료", "무승부", (cast) => match(cast, middle).over(null, "무승부 · 상호 합의").shots),
  show("종료", "기권", (cast) => match(cast, middle).over("흑", "백 포기 · 흑 승리").shots),
  show("종료", "시간 초과", (cast) => match(cast, middle, { turnSeconds: 30, endsAt: cast.now + 6_000 }).change(4_500, {}).over("백", "흑 시간 초과 · 백 승리").shots),
];
