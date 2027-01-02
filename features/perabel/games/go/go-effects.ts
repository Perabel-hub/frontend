import { tallyGo } from "@/features/perabel/games/go/go-count";
import { boardOf, boardReel, type Cast, type Effect } from "@/features/perabel/effects/effect";
import type { BoardView } from "@/features/perabel/shared/types";

const at = (x: number, y: number, width = 9) => y * width + x;
const empty = (size: number) => Array<string>(size * size).fill("");
const reel = (cast: Cast, board: string[], more: { first?: number } & Partial<BoardView> = {}) => {
  const size = Math.sqrt(board.length), captures: [number, number] = [...(more.captures ?? [0, 0])];
  const made = boardReel("go", cast, board, { ...more, width: size, height: size });
  const reeled = {
    made,
    /** Puts a stone down and takes away what has no room left. */
    put(wait: number, to: number, change: Partial<BoardView> = {}) {
      const { game } = made, own = game.turnId === game.players[1] ? "w" : "b", next = [...game.board], also: Record<number, string> = {};
      const beside = (i: number) => [i % size ? i - 1 : -1, i % size < size - 1 ? i + 1 : -1, i - size, i + size].filter((n) => n >= 0 && n < next.length);
      next[to] = own;
      for (const first of beside(to)) {
        if (!next[first] || next[first] === own || first in also) continue;
        const group = [first], seen = new Set(group);
        let free = false;
        for (const i of group) for (const n of beside(i)) {
          if (!next[n]) free = true;
          else if (next[n] === next[first] && !seen.has(n)) { seen.add(n); group.push(n); }
        }
        if (!free) for (const i of group) { also[i] = ""; captures[own === "b" ? 0 : 1]++; }
      }
      made.move(wait, { to, also }, { captures: [...captures], ...change });
      return reeled;
    },
    /** Any other state that the server could send next. */
    then(wait: number, change: Partial<BoardView>) { made.shots.push({ wait, game: { ...made.shots[made.shots.length - 1].game as BoardView, ...change } }); return reeled; },
    get shots() { return made.shots; },
  };
  return reeled;
};
const show = (group: string, name: string, shots: Effect["shots"], more: Partial<Effect> = {}): Effect => ({ group, name, players: 2, shots, ...more });

const MIDDLE = boardOf([".........", "..b...w..", ".........", ".........", ".........", ".........", "..w...b..", ".........", "........."]);
const ONE = boardOf([".........", ".........", "....b....", "...bw....", "....b....", ".........", "..w...w..", ".........", "........."]);
const KO = boardOf([".........", ".........", "...bw....", "..bw.w...", "...bw....", ".........", "..b...w..", ".........", "........."]);
const ENDED = boardOf(["..b.bw...", "..b.bw.w.", ".b.bbw...", "..b.bww..", ".w.b.bw.w", "..b.bbw..", ".b..bw.w.", "..b.bw...", "...bbw.b."]);
const DEAD = [at(1, 4), at(7, 8)];
/** A block of White's stones on a large board, which Black has all but closed in. The last free point is on its right. */
function block(wide: number, high: number) {
  const board = empty(19), left = 9 - Math.floor(wide / 2), top = 9 - Math.floor(high / 2);
  for (let y = -1; y <= high; y++) for (let x = -1; x <= wide; x++) {
    const inX = x >= 0 && x < wide, inY = y >= 0 && y < high;
    if (inX || inY) board[at(left + x, top + y, 19)] = inX && inY ? "w" : "b";
  }
  const last = at(left + wide, top + Math.floor(high / 2), 19);
  board[last] = "";
  return { board, last };
}
const taking = (name: string, wide: number, high: number) => show("따내기", name, (cast) => { const { board, last } = block(wide, high); return reel(cast, board).put(0, last).shots; });
/** A board on which hardly a point is free. Every group keeps some room, so nothing is taken. */
export const crowded = () => empty(19).map((_, i) => { const x = i % 19, y = Math.floor(i / 19); return x % 6 === 2 && y % 3 === 1 ? "" : (x + Math.floor(y / 2)) % 6 < 3 ? "b" : "w"; });

const scoring = (cast: Cast, komi: number, more: Partial<BoardView> = {}) => reel(cast, ENDED, { phase: "scoring", deadStones: DEAD, komi, score: tallyGo({ board: ENDED, deadStones: DEAD, width: 9, komi }).total, captures: [3, 2], moves: [{ pass: true }, { pass: true }], passes: 2, scoringApproved: [], ...more });
/** Both agree on the dead stones, and the board is counted. */
const counted = (name: string, komi: number, seats: (players: string[]) => string[] = (players) => players) => show("계가", name, ({ players, ...cast }) => {
  const made = scoring({ ...cast, players: seats(players) }, komi), { game } = made.made, [black, white] = game.score!, winner = black === white ? null : Number(white > black);
  return made.then(0, { ...made.made.end(winner, `계가 완료 · 흑 ${black} / 백 ${white} (덤 ${komi}집)`), scoringApproved: game.players }).shots;
}, { rest: 7000 });
const stopped = (name: string, winner: number | null, result: string) => show("대국 종료", name, (cast) => { const made = reel(cast, MIDDLE); return made.put(900, at(4, 4)).then(0, made.made.end(winner, result)).shots; });
/** The land of both on the board that is counted, without komi. */
const [blackLand, whiteLand] = tallyGo({ board: ENDED, deadStones: DEAD, width: 9, komi: 0 }).total, lead = blackLand - whiteLand;

export const effects: Effect[] = [
  show("착수", "흑돌 놓기", (cast) => reel(cast, MIDDLE).put(0, at(4, 4)).shots),
  show("착수", "백돌 놓기", (cast) => reel(cast, MIDDLE, { first: 1 }).put(0, at(4, 4)).shots),
  show("착수", "중앙·변·귀에 번갈아 놓기", (cast) => reel(cast, empty(19)).put(1000, at(9, 9, 19)).put(1000, at(10, 9, 19)).put(1000, at(9, 0, 19)).put(1000, at(0, 9, 19)).put(1000, at(0, 0, 19)).put(0, at(18, 18, 19)).shots),
  show("착수", "빠르게 이어 두기", (cast) => { const made = reel(cast, empty(9)); [[2, 2], [6, 6], [6, 2], [2, 6], [4, 4], [4, 2], [2, 4], [6, 4], [4, 6], [3, 3]].forEach(([x, y]) => made.put(170, at(x, y))); return made.put(0, at(5, 5)).shots; }),
  show("착수", "거의 찬 19줄 바둑판에 두기", (cast) => { const board = crowded(), free = board.flatMap((code, i) => (code ? [] : [i])), made = reel(cast, board); for (const i of free.slice(0, 7)) made.made.move(600, { to: i }); return made.made.move(0, { to: free[8] }).shots; }),
  show("착수", "내 차례에 둘 곳 고르기", (cast) => reel(cast, MIDDLE, { first: 1 }).put(0, at(4, 4), { legalMoves: MIDDLE.flatMap((code, to) => (code || to === at(4, 4) ? [] : [{ to }])) }).shots),
  show("따내기", "돌 한 점 따내기", (cast) => reel(cast, ONE).put(0, at(5, 3)).shots),
  taking("3점 따내기", 3, 1), taking("6점 따내기", 3, 2), taking("10점 따내기", 5, 2), taking("24점 따내기", 6, 4),
  show("따내기", "24점을 따낸 직후 바로 두기", (cast) => { const { board, last } = block(6, 4); return reel(cast, board).put(120, last).put(120, at(9, 9, 19)).put(0, at(3, 3, 19)).shots; }),
  show("패와 무르기", "패 만들기와 해소", (cast) => {
    const made = reel(cast, KO), ko = at(3, 3), open = (board: string[]) => board.flatMap((code, to) => (code || to === ko ? [] : [{ to }]));
    // Black takes, White may not take back at once, and after an exchange elsewhere the mark is gone.
    made.put(1700, at(4, 3)); made.made.shots[1].game = { ...made.made.shots[1].game, legalMoves: open((made.made.shots[1].game as BoardView).board) } as BoardView;
    return made.put(900, at(6, 2)).put(900, at(2, 7)).put(0, ko).shots;
  }),
  show("패와 무르기", "무르기", (cast) => { const made = reel(cast, ONE); return made.put(1500, at(5, 3)).then(0, { board: ONE, moves: [], captures: [0, 0], turnId: cast.players[0], id: `${cast.id}-undo` }).shots; }),
  show("패와 무르기", "접바둑으로 시작하기", (cast) => { const board = empty(19); for (const [x, y] of [[3, 3], [15, 3], [3, 15], [15, 15]]) board[at(x, y, 19)] = "b"; return reel(cast, board, { first: 1 }).put(0, at(9, 9, 19)).shots; }),
  show("패스", "첫 번째 패스", (cast) => { const made = reel(cast, ENDED); made.made.move(0, { pass: true }, { passes: 1 }); return made.shots; }),
  show("패스", "양쪽 연속 패스", (cast) => { const made = reel(cast, ENDED, { komi: 6.5 }); made.made.move(1300, { pass: true }, { passes: 1 }).move(0, { pass: true }, { passes: 2, phase: "scoring", deadStones: [], scoringApproved: [] }); return made.shots; }),
  show("패스", "초읽기", (cast) => { const made = reel(cast, MIDDLE, { turnSeconds: 30, endsAt: cast.now + 11_800, serverNow: cast.now }); return made.then(11_100, { serverNow: cast.now + 1 }).then(0, made.made.end(1, "시간 초과 · 상대 승리")).shots; }),
  show("계가", "사석 고르고 되돌리기", (cast) => scoring(cast, 6.5, { deadStones: [] }).then(900, { deadStones: [DEAD[0]] }).then(900, { deadStones: DEAD }).then(900, { deadStones: [DEAD[0]] }).then(0, { deadStones: DEAD }).shots),
  show("계가", "계가 동의", (cast) => scoring(cast, 6.5).then(1200, { scoringApproved: [cast.players[0]] }).then(0, { scoringApproved: [] }).shots),
  counted("집 세기 (흑 승리)", lead - 8.5), counted("집 세기 (백 승리)", lead + 8.5), counted("반집 승리", lead - 0.5), counted("집 세기 (무승부)", lead),
  counted("관전자가 보는 결과", lead - 5.5, () => ["show:2", "show:1"]),
  stopped("기권 승리", 0, "기권 · 상대 승리"), stopped("기권 패배", 1, "기권 · 상대 승리"), stopped("시간승", 0, "시간 초과 · 상대 승리"), stopped("합의 무승부", null, "합의 무승부"),
  show("대국 종료", "대국 도중 다시 접속하기", (cast) => { const made = reel(cast, MIDDLE), later = [...ENDED]; return made.then(0, { board: later, moves: Array.from({ length: 48 }, (_, to) => ({ to })), captures: [3, 2] }).shots; }),
];
