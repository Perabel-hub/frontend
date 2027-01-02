import { tallyGo } from "@/features/perabel/games/go/go-count";
import { boardOf, boardReel, type Effect } from "@/features/perabel/effects/effect";

const at = (x: number, y: number) => y * 9 + x;
const ended = boardOf([
  "..b.bw...",
  "..b.bw.w.",
  ".b.bbw...",
  "..b.bww..",
  ".w.b.bw.w",
  "..b.bbw..",
  ".b..bw.w.",
  "..b.bw...",
  "...bbw.b.",
]);
const DEAD = [at(1, 4), at(7, 8)];
/** Both agree on the dead stones, and the board is counted. */
const counted = (name: string, komi: number): Effect => ({
  group: "계가", name, players: 2, shots(cast) {
    const { total: score } = tallyGo({ board: ended, deadStones: DEAD, width: 9, komi }), winner = score[0] > score[1] ? 0 : 1;
    const reel = boardReel("go", cast, ended, { phase: "scoring", deadStones: DEAD, komi, score, captures: [3, 2], moves: [{ pass: true }, { pass: true }], passes: 2, scoringApproved: [] });
    return [...reel.shots, { wait: 0, game: { ...reel.game, ...reel.end(winner, `${winner ? "백" : "흑"} 승리`), scoringApproved: cast.players } }];
  },
});
export const effects: Effect[] = [
  { group: "착수", name: "돌 놓기", players: 2, shots: (cast) => boardReel("go", cast, boardOf(Array<string>(9).fill("........."))).move(1000, { to: at(2, 2) }).move(1000, { to: at(6, 6) }).move(0, { to: at(6, 2) }).shots },
  { group: "착수", name: "돌 한 점 따내기", players: 2, shots: (cast) => boardReel("go", cast, boardOf([".........", ".........", "....b....", "...bw....", "....b....", ".........", "..w...w..", ".........", "........."])).move(0, { to: at(5, 3), also: { [at(4, 3)]: "" } }, { captures: [1, 0] }).shots },
  { group: "착수", name: "여러 점 따내기", players: 2, shots: (cast) => boardReel("go", cast, boardOf([".........", "...bbb...", "..bwwwb..", "..bwwwb..", "...bb....", ".........", "..w...w..", ".........", "........."]))
    .move(0, { to: at(5, 4), also: Object.fromEntries([2, 3].flatMap((y) => [3, 4, 5].map((x) => [at(x, y), ""]))) }, { captures: [6, 0] }).shots },
  counted("집 세기 (흑 승리)", 6.5),
  counted("집 세기 (백 승리)", 15),
];
