import { boardOf, boardReel, type Cast, type Effect } from "@/features/perabel/effects/effect";
import { countOf, flipsOf, movesOf } from "@/features/perabel/games/othello/othello-rules";

const at = (x: number, y: number) => y * 8 + x;
/** Plays by the rules, just as the server does: it turns the discs over, passes over a player who cannot move, and counts when nobody can. */
function match(cast: Cast, rows: string[], first = 0) {
  const start = boardOf(rows), reel = boardReel("othello", cast, start, { first, legalMoves: movesOf(start, first) });
  let side = first, board = start;
  const self = {
    get shots() { return reel.shots; },
    play(wait: number, x: number, y: number) {
      const to = at(x, y), code = side ? "w" : "b", flips = flipsOf(board, to, side), other = 1 - side;
      if (!flips.length) throw new Error(`Nothing is turned over at ${x}, ${y}.`);
      board = board.map((was, i) => (i === to || flips.includes(i) ? code : was));
      const next = movesOf(board, other).length ? other : side, legalMoves = movesOf(board, next), score = countOf(board);
      const winner = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
      reel.move(wait, { to, also: Object.fromEntries(flips.map((i) => [i, code])) }, legalMoves.length ? { turnId: cast.players[next], legalMoves }
        : { ...reel.end(winner, `대국 종료 · 흑 ${score[0]} : 백 ${score[1]}`), score, legalMoves });
      side = next;
      return self;
    },
  };
  return self;
}

const start = ["........", "........", "........", "...wb...", "...bw...", "........", "........", "........"];
const wide = ["........", "wb.b.b..", "..www...", ".bw.wwb.", "..www...", ".b.w.b..", "...b....", "........"];
const long = [".wwwwwwb", "ww.w....", "w.w.....", "w..w....", "w...w...", "w....w..", "w.....w.", "b......b"];
const last = ["bbbbbbbb", "bwwwbbbb", "bwwbwbbb", "bwbwwwbb", "bbwwwwbb", "bwwwwwbb", "bbwwwwwb", ".wwwwwwb"];
/** Black takes the edge, and White is left without a move while Black still has one. */
const stuck = ["........", "........", "........", "bw...bb.", ".....bbb", ".....wwb", "......b.", "........"];
/** Both keep 32 discs. */
const even = ["bbbbbbbb", "bbbbbbbb", "bbbbbbbb", "bbbwwwww", "wwwwwwww", "wwwwwwww", "bbwwwwww", ".wbwwwww"];
/** Nobody can move, although squares are empty. */
const early = ["......ww", "........", "........", "..wwbb..", "..bbbb..", "...bb...", "........", "........"];
export const effects: Effect[] = [
  { group: "뒤집기", name: "한 줄 뒤집기", players: 2, shots: (cast) => match(cast, start).play(1500, 3, 2).play(0, 2, 2).shots },
  { group: "뒤집기", name: "여러 방향 뒤집기", players: 2, shots: (cast) => match(cast, wide).play(0, 3, 3).shots },
  { group: "뒤집기", name: "코너와 가장 긴 줄", players: 2, shots: (cast) => match(cast, long).play(0, 0, 0).shots },
  { group: "차례", name: "자동 패스", players: 2, shots: (cast) => match(cast, stuck).play(0, 4, 5).shots },
  { group: "게임 끝", name: "마지막 돌과 결과", players: 2, shots: (cast) => match(cast, last).play(0, 0, 7).shots },
  { group: "게임 끝", name: "빈칸을 남긴 종료", players: 2, shots: (cast) => match(cast, early).play(0, 1, 3).shots },
  { group: "게임 끝", name: "무승부", players: 2, shots: (cast) => match(cast, even).play(0, 0, 7).shots },
];
