import { boardOf, boardReel, type Effect } from "@/features/perabel/effects/effect";

/** The number of a square such as "e4". */
const sq = (name: string) => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;
const go = (from: string, to: string) => ({ from: sq(from), to: sq(to) });
const start = boardOf(["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"]);
const scholar = boardOf(["r.bqkb.r", "pppp.ppp", "..n..n..", "....p..Q", "..B.P...", "........", "PPPP.PPP", "RNB.K.NR"]);
export const effects: Effect[] = [
  { group: "이동", name: "말 옮기기", players: 2, shots: (cast) => boardReel("chess", cast, start).move(1200, go("e2", "e4")).move(1200, go("e7", "e5")).move(0, go("g1", "f3")).shots },
  { group: "이동", name: "말 잡기", players: 2, shots: (cast) => boardReel("chess", cast, boardOf(["rnbqkbnr", "ppp.pppp", "........", "...p....", "....P...", "........", "PPPP.PPP", "RNBQKBNR"])).move(1400, go("e4", "d5")).move(0, go("d8", "d5")).shots },
  { group: "이동", name: "캐슬링", players: 2, shots: (cast) => boardReel("chess", cast, boardOf(["r...kbnr", "pppqpppp", "..npb...", "........", "..B.P...", ".....N..", "PPPP.PPP", "RNBQK..R"]))
    .move(1700, { ...go("e1", "g1"), also: { [sq("h1")]: "", [sq("f1")]: "R" } }).move(0, { ...go("e8", "c8"), also: { [sq("a8")]: "", [sq("d8")]: "r" } }).shots },
  { group: "이동", name: "앙파상", players: 2, shots: (cast) => boardReel("chess", cast, boardOf(["rnbqkbnr", "pppppp.p", "........", "....P.p.", "........", "........", "PPPP.PPP", "RNBQKBNR"]), { first: 1 })
    .move(1300, go("d7", "d5")).move(0, { ...go("e5", "d6"), also: { [sq("d5")]: "" } }).shots },
  { group: "이동", name: "폰 승격", players: 2, shots: (cast) => boardReel("chess", cast, boardOf([".....r..", "P...k...", "........", "........", "........", "........", ".....PPP", "......K."])).move(0, { ...go("a7", "a8"), becomes: "Q" }).shots },
  { group: "킹 공격", name: "체크", players: 2, shots: (cast) => boardReel("chess", cast, boardOf(["rnbqkbnr", "ppp..ppp", "........", "...pp...", "....P...", "........", "PPPP.PPP", "RNBQKBNR"])).move(0, go("f1", "b5"), { check: true }).shots },
  { group: "킹 공격", name: "체크메이트", players: 2, shots(cast) {
    const reel = boardReel("chess", cast, scholar);
    return reel.move(0, go("h5", "f7"), reel.end(0, "체크메이트로 승리했어요.")).shots;
  } },
  { group: "킹 공격", name: "킹을 잡음", players: 2, shots(cast) {
    const reel = boardReel("chess", cast, boardOf(["....k...", "........", "........", "........", "........", "........", "....R...", "....K..."]));
    return reel.move(0, go("e2", "e8"), reel.end(0, "킹을 잡아 승리했어요.")).shots;
  } },
];
