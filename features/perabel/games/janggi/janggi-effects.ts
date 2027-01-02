import { boardOf, boardReel, type Effect } from "@/features/perabel/effects/effect";

const go = (from: [number, number], to: [number, number]) => ({ from: from[1] * 9 + from[0], to: to[1] * 9 + to[0] });
const start = boardOf(["rnea.aenr", "....k....", ".c.....c.", "p.p.p.p.p", ".........", ".........", "P.P.P.P.P", ".C.....C.", "....K....", "RNEA.AENR"]);
const open = boardOf(["r..a.a..r", "....k....", ".........", "p.p...p.p", ".........", "R........", "..P...P..", ".........", "...K.....", "...A.A..R"]);
const answered = boardOf(["...a.a...", "....k....", ".........", "p.p...p.r", ".........", ".........", "P.P...P..", "...R.....", "...K.....", "...A....."]);
const trapped = boardOf(["....k....", "R........", ".........", "..p...p..", ".........", "........R", "..P...P..", ".........", "...K.....", "........."]);
export const effects: Effect[] = [
  { group: "이동", name: "말 옮기기", players: 2, shots: (cast) => boardReel("janggi", cast, start).move(1200, go([4, 6], [3, 6])).move(0, go([4, 3], [5, 3])).shots },
  { group: "이동", name: "말 잡기", players: 2, shots: (cast) => boardReel("janggi", cast, open).move(1500, go([0, 5], [0, 3])).move(0, go([0, 0], [0, 3])).shots },
  { group: "왕 공격", name: "장군", players: 2, shots: (cast) => boardReel("janggi", cast, open).move(0, go([0, 5], [4, 5]), { check: true }).shots },
  { group: "왕 공격", name: "장군과 멍군", players: 2, shots: (cast) => boardReel("janggi", cast, open).move(2400, go([0, 5], [4, 5]), { check: true }).move(0, go([4, 1], [5, 1]), { check: false }).shots },
  { group: "왕 공격", name: "멍군 장군", players: 2, shots: (cast) => boardReel("janggi", cast, answered, { first: 1 }).move(2400, go([8, 3], [8, 8]), { check: true }).move(0, go([3, 7], [4, 8]), { check: true }).shots },
  { group: "왕 공격", name: "외통", players: 2, shots(cast) {
    const reel = boardReel("janggi", cast, trapped);
    return reel.move(0, go([8, 5], [8, 0]), reel.end(0, "외통으로 승리했어요.")).shots;
  } },
];
