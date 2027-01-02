import { boardOf, boardReel, type Cast, type Effect, type EffectTools } from "@/features/perabel/effects/effect";
import { openChessSound, type ChessSound } from "@/features/perabel/games/chess/sound/chess-sound";

/** The number of a square such as "e4". */
const sq = (name: string) => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;
const go = (from: string, to: string) => ({ from: sq(from), to: sq(to) });
const start = boardOf(["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"]);
const scholar = boardOf(["r.bqkb.r", "pppp.ppp", "..n..n..", "....p..Q", "..B.P...", "........", "PPPP.PPP", "RNB.K.NR"]);
const show = (group: string, name: string, shots: Effect["shots"]): Effect => ({ group, name, players: 2, shots });
/** One move, and then the same board once more with the other side to answer. */
const one = (rows: string[], from: string, to: string, more: { becomes?: string; check?: boolean; first?: number; also?: Record<number, string> } = {}) => (cast: Cast) =>
  boardReel("chess", cast, boardOf(rows), { first: more.first ?? 0 }).move(0, { ...go(from, to), ...(more.becomes ? { becomes: more.becomes } : {}), ...(more.also ? { also: more.also } : {}) }, { check: more.check }).shots;
const open = ["r.bqk.nr", "ppp..ppp", "..np....", "..b.p...", "..B.P...", "..NP.N..", "PPP..PPP", "R.BQK..R"];
const prey = ["....k...", "p.p.r.p.", ".n..b...", "...p.q..", "..P.....", ".BN.Q...", "P....PPP", "...RK..."];
const crown = ["....n...", "P..P.k..", "........", "........", "........", "........", ".....PPP", "......K."];
const mid = ["r.bq.rk.", "ppp..ppp", "..np.n..", "..b.p...", "..B.P...", "..NP.N..", "PPP..PPP", "R.BQ.RK."];
/** The match ends without a move, as by agreement, by resigning or when the time has run out. */
const ends = (winner: number | null, result: string) => (cast: Cast) => { const reel = boardReel("chess", cast, boardOf(mid)); return [...reel.shots, { wait: 0, game: { ...reel.game, ...reel.end(winner, result) } }]; };
const mate = (cast: Cast, lost: boolean) => {
  const reel = lost ? boardReel("chess", cast, boardOf(["rnbqkbnr", "pppp.ppp", "....p...", "........", "......P.", ".....P..", "PPPPP..P", "RNBQKBNR"]), { first: 1 }) : boardReel("chess", cast, scholar);
  return lost ? reel.move(0, go("d8", "h4"), reel.end(1, "체크메이트로 승리했어요.")).shots : reel.move(0, go("h5", "f7"), reel.end(0, "체크메이트로 승리했어요.")).shots;
};
export const effects: Effect[] = [
  show("이동", "말 옮기기", (cast) => boardReel("chess", cast, start).move(1200, go("e2", "e4")).move(1200, go("e7", "e5")).move(0, go("g1", "f3")).shots),
  show("이동", "폰 이동", (cast) => boardReel("chess", cast, start).move(0, go("e2", "e4")).shots),
  show("이동", "나이트 이동", one(open, "c3", "d5")),
  show("이동", "비숍 이동", one(open, "c1", "h6")),
  show("이동", "룩 이동", one(["....k...", "pp...ppp", "........", "........", "........", "........", "PP...PPP", "R...K..."], "a1", "d1")),
  show("이동", "퀸 이동", one(open, "d1", "d2")),
  show("이동", "킹 이동", one(["....k...", "pp...ppp", "........", "........", "........", "........", "PP...PPP", "....K..."], "e1", "d2")),
  show("이동", "킹사이드 캐슬링", (cast) => boardReel("chess", cast, boardOf(open)).move(0, { ...go("e1", "g1"), also: { [sq("h1")]: "", [sq("f1")]: "R" } }).shots),
  show("이동", "퀸사이드 캐슬링", (cast) => boardReel("chess", cast, boardOf(["r...kbnr", "pppqpppp", "..npb...", "........", "..B.P...", ".....N..", "PPPP.PPP", "RNBQ.RK."]), { first: 1 }).move(0, { ...go("e8", "c8"), also: { [sq("a8")]: "", [sq("d8")]: "r" } }).shots),
  show("이동", "앙파상", (cast) => boardReel("chess", cast, boardOf(["rnbqkbnr", "pppppp.p", "........", "....P.p.", "........", "........", "PPPP.PPP", "RNBQKBNR"]), { first: 1 }).move(1300, go("d7", "d5")).move(0, { ...go("e5", "d6"), also: { [sq("d5")]: "" } }).shots),
  show("이동", "무르기", (cast) => { const reel = boardReel("chess", cast, boardOf(prey)).move(1300, go("c4", "d5")); return [...reel.shots, { ...reel.shots[0], wait: 0 }]; }),
  show("잡기", "말 잡기", (cast) => boardReel("chess", cast, boardOf(["rnbqkbnr", "ppp.pppp", "........", "...p....", "....P...", "........", "PPPP.PPP", "RNBQKBNR"])).move(1400, go("e4", "d5")).move(0, go("d8", "d5")).shots),
  show("잡기", "폰으로 잡기", one(prey, "c4", "d5")),
  show("잡기", "나이트로 잡기", one(prey, "c3", "d5")),
  show("잡기", "비숍으로 잡기", one(["....k...", "p.p.r.p.", ".n..b...", "...p.q..", "........", ".BN.Q...", "P....PPP", "...RK..."], "b3", "d5")),
  show("잡기", "룩으로 잡기", one(["....k...", "p.p.r.p.", ".n..b...", "...p.q..", "........", ".B..Q...", "P....PPP", "...RK..."], "d1", "d5")),
  show("잡기", "퀸으로 잡기", one(["....k...", "p.p...p.", ".n..b...", "...p.q..", "........", ".B..Q...", "P....PPP", "...RK..."], "e3", "e6", { check: true })),
  show("잡기", "킹으로 잡기", one(["....k...", "p.p...p.", "........", "........", "........", "........", "P..n.PPP", "....K..."], "e1", "d2")),
  ...([["Q", "퀸으로"], ["R", "룩으로"], ["B", "비숍으로"], ["N", "나이트로"]] as const).map(([becomes, name]) => show("승격", `${name} 승격`, one(crown, "a7", "a8", { becomes }))),
  show("승격", "폰 승격", one(crown, "d7", "e8", { becomes: "Q", check: true })),
  show("킹 공격", "체크", one(["rnbqkbnr", "ppp..ppp", "........", "...pp...", "....P...", "........", "PPPP.PPP", "RNBQKBNR"], "f1", "b5", { check: true })),
  show("킹 공격", "나이트 체크", one(["r.bqk..r", "pppp.ppp", "........", "..bNp...", "....P...", "........", "PPPP.PPP", "R.BQKB.R"], "d5", "f6", { check: true })),
  show("킹 공격", "더블 체크", one(["rnbqk..r", "pppp.ppp", "........", "........", "....N...", "........", "PPPP.PPP", "RNB.R.K."], "e4", "f6", { check: true })),
  show("킹 공격", "체크메이트", (cast) => mate(cast, false)),
  show("킹 공격", "킹을 잡음", (cast) => { const reel = boardReel("chess", cast, boardOf(["....k...", "........", "........", "........", "........", "........", "....R...", "....K..."])); return reel.move(0, go("e2", "e8"), reel.end(0, "킹을 잡아 승리했어요.")).shots; }),
  show("끝", "체크메이트 패배", (cast) => mate(cast, true)),
  show("끝", "무승부", ends(null, "합의 무승부")),
  show("끝", "상대 기권", ends(0, "기권 · 상대 승리")),
  show("끝", "시간 초과", ends(1, "시간 초과 · 상대 승리")),
];

const voices: [id: string, name: string, play: (sound: ChessSound) => void][] = [
  ...([["p", "폰"], ["n", "나이트"], ["b", "비숍"], ["r", "룩"], ["q", "퀸"], ["k", "킹"]] as const).flatMap(([kind, name]): typeof voices => [
    [`land-${kind}`, `${name} 착지`, (sound) => sound.land(kind, { side: 0, white: true })], [`take-${kind}`, `${name} 잡기`, (sound) => sound.capture(kind, { side: 0, major: kind === "q" })],
  ]),
  ["select", "기물 선택", (sound) => sound.select("n")], ["deselect", "선택 해제", (sound) => sound.deselect()], ["check", "체크", (sound) => sound.check(false, 0)], ["double", "더블 체크", (sound) => sound.check(true, 0)],
  ["castle", "캐슬링의 룩", (sound) => sound.castle(0)], ["passing", "앙파상", (sound) => sound.passing(0)], ["topple", "쓰러지는 킹", (sound) => sound.topple(0, false)],
  ...([["q", "퀸"], ["r", "룩"], ["b", "비숍"], ["n", "나이트"]] as const).map(([kind, name]): (typeof voices)[number] => [`promote-${kind}`, `${name} 승격`, (sound) => sound.promotion(kind, 0)]),
  ["win", "승리", (sound) => sound.win()], ["loss", "패배", (sound) => sound.loss()], ["draw", "무승부", (sound) => sound.draw()], ["resign", "기권", (sound) => sound.resign()], ["timeout", "시간 초과", (sound) => sound.timeout()], ["turn", "내 차례", (sound) => sound.turn()], ["tick", "시계", (sound) => sound.tick(8)],
];
export const tools: EffectTools = {
  seeded: true,
  sounds: voices.map(([id, name]) => ({ id, name })),
  hear(id) { const sound = openChessSound(); if (!sound) return; sound.unlock(); voices.find(([each]) => each === id)?.[2](sound); },
};
