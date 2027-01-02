import { boardOf, boardReel, type Cast, type Effect, type EffectTools, type Shot } from "@/features/perabel/effects/effect";
import { SOUNDS, type SoundName } from "@/features/perabel/games/janggi/sound/sound-map";
import { currentJanggiSound } from "@/features/perabel/games/janggi/sound/use-janggi-sound";
import type { BoardView } from "@/features/perabel/shared/types";

type At = [x: number, y: number];
const go = (from: At, to: At) => ({ from: from[1] * 9 + from[0], to: to[1] * 9 + to[0] });
/** A board on which every kind of piece may walk and has something to take. Upper case is Cho, which is the viewer. */
const field = boardOf(["...aka...", ".........", "..n......", "p......c.", "........r", ".p..P.p.P", ".PP..E...", "..C..e.N.", "R...K....", "...ApA..."]);
const start = boardOf(["rnea.aenr", "....k....", ".c.....c.", "p.p.p.p.p", ".........", ".........", "P.P.P.P.P", ".C.....C.", "....K....", "RNEA.AENR"]);
/** The same with the horse and the elephant of Cho's right side changed. */
const chosen = boardOf(["rnea.aenr", "....k....", ".c.....c.", "p.p.p.p.p", ".........", ".........", "P.P.P.P.P", ".C.....C.", "....K....", "RNEA.ANER"]);
/** Han may answer the chariot by a step of the king, by taking it, or with a soldier in between. */
const duel = boardOf(["r..a.a...", "....k....", ".........", "p..p..p.p", ".........", "R.......r", "..P...P..", ".........", "...K.....", "...A.A..R"]);
const answered = boardOf(["...a.a...", "....k....", ".........", "p.p...p.r", ".........", ".........", "P.P...P..", "...R.....", "...K.....", "...A....."]);
const trapped = boardOf(["....k....", "R........", ".........", "..p...p..", ".........", "........R", "..P...P..", ".........", "...K.....", "........."]);

const moves = (name: string, ...ways: [At, At][]): Effect => ({ group: "이동", name, players: 2, rest: 1300, shots(cast) {
  const reel = boardReel("janggi", cast, field);
  // The viewer moves every time, so that one kind of piece is seen on a short and on a long way.
  ways.forEach(([from, to], i) => reel.move(i === ways.length - 1 ? 0 : 1300, go(from, to), { turnId: cast.players[0] }));
  return reel.shots;
} });
const takes = (name: string, from: At, to: At): Effect => ({ group: "포획", name, players: 2, rest: 1600, shots: (cast) => boardReel("janggi", cast, field).move(0, go(from, to)).shots });
const answers = (name: string, from: At, to: At): Effect => ({ group: "왕 공격", name, players: 2, rest: 1500, shots: (cast) => boardReel("janggi", cast, duel).move(2300, go([0, 5], [4, 5]), { check: true }).move(0, go(from, to), { check: false }).shots });
/** A match that ends without a last move. */
const ends = (name: string, winner: number | null, result: string): Effect => ({ group: "종료", name, players: 2, rest: 3200, shots(cast: Cast) {
  const reel = boardReel("janggi", cast, duel);
  reel.move(1500, go([2, 6], [2, 5]));
  reel.shots.push({ wait: 0, game: { ...reel.game, ...reel.end(winner, result) } });
  return reel.shots;
} });

/** How long the choice of horses and elephants waits for the viewer. */
const CHOOSING = 8000;
/** The viewer has chosen, and the match begins once the other side has as well. The board is laid as the server would do it. */
function confirmed(game: BoardView, formation: number): Shot[] {
  const board = [...game.board];
  for (const [bit, outer, inner] of [[1, 82, 83], [2, 88, 87]]) { board[outer] = formation & bit ? "N" : "E"; board[inner] = formation & bit ? "E" : "N"; }
  const ready = { ...game, board, endsAt: undefined, setupReady: [game.players[0]] };
  return [{ wait: 1400, game: ready }, { wait: 0, game: { ...ready, phase: "playing", turnId: game.players[0], setupReady: game.players } }];
}

export const effects: Effect[] = [
  { group: "시작", name: "마·상 선택", players: 2, rest: 2600, shots(cast) {
    const { game } = boardReel("janggi", cast, start, { phase: "setup", setupReady: [], endsAt: cast.now + CHOOSING });
    // Whoever only watches sees the default taken when the time is up, as in a match.
    return [{ wait: CHOOSING, game }, ...confirmed(game, 3)];
  }, answer: (game, { action, formation }) => (action === "setup" && "setupReady" in game && !game.setupReady?.length ? confirmed(game, Number(formation)) : null) },
  { group: "시작", name: "기물 배치와 시작", players: 2, rest: 1800, shots(cast) {
    const reel = boardReel("janggi", cast, start, { phase: "setup", setupReady: [cast.players[0]] }), { game } = reel;
    reel.shots[0].wait = 2600;
    reel.shots.push({ wait: 1400, game: { ...game, board: chosen } }, { wait: 0, game: { ...game, board: chosen, phase: "playing", turnId: cast.players[0], setupReady: cast.players } });
    return reel.shots;
  } },
  moves("차 이동", [[0, 8], [0, 7]], [[0, 7], [0, 4]]),
  moves("포 이동", [[2, 7], [2, 4]]),
  moves("마 이동", [[7, 7], [5, 8]], [[5, 8], [7, 7]]),
  moves("상 이동", [[5, 6], [3, 3]], [[3, 3], [0, 1]]),
  moves("사 이동", [[5, 9], [5, 8]], [[5, 8], [5, 9]]),
  moves("졸 이동", [[4, 5], [3, 5]], [[3, 5], [3, 4]]),
  moves("궁 이동", [[4, 8], [3, 7]], [[3, 7], [3, 8]]),
  takes("차 포획", [0, 8], [0, 3]),
  takes("포 포획", [2, 7], [2, 2]),
  takes("마 포획", [7, 7], [6, 5]),
  takes("상 포획", [5, 6], [7, 3]),
  takes("사 포획", [3, 9], [4, 9]),
  takes("졸 포획", [1, 6], [1, 5]),
  takes("졸이 차를 포획", [8, 5], [8, 4]),
  takes("궁 포획", [4, 8], [5, 7]),
  { group: "왕 공격", name: "장군", players: 2, rest: 2400, shots: (cast) => boardReel("janggi", cast, duel).move(0, go([0, 5], [4, 5]), { check: true }).shots },
  answers("멍군: 궁 이동", [4, 1], [5, 1]),
  answers("멍군: 공격 기물 포획", [8, 5], [4, 5]),
  answers("멍군: 길 막기", [3, 3], [4, 3]),
  { group: "왕 공격", name: "멍군 장군", players: 2, rest: 2400, shots: (cast) => boardReel("janggi", cast, answered, { first: 1 }).move(2400, go([8, 3], [8, 8]), { check: true }).move(0, go([3, 7], [4, 8]), { check: true }).shots },
  { group: "종료", name: "외통 승리", players: 2, rest: 7000, shots(cast) { const reel = boardReel("janggi", cast, trapped); return reel.move(0, go([8, 5], [8, 0]), reel.end(0, "외통 · 승리")).shots; } },
  { group: "종료", name: "외통 패배", players: 2, rest: 7000, shots(cast) { const reel = boardReel("janggi", { ...cast, players: [cast.players[1], cast.players[0]] }, trapped); return reel.move(0, go([8, 5], [8, 0]), reel.end(0, "외통 · 승리")).shots; } },
  ends("기권", 0, "기권 · 상대 승리"),
  ends("시간 초과", 1, "시간 초과 · 상대 승리"),
  ends("무승부", null, "합의 무승부"),
  { group: "무르기", name: "이동 무르기", players: 2, rest: 1200, shots(cast) { const reel = boardReel("janggi", cast, field), before = reel.game; reel.move(1500, go([0, 8], [0, 4])); reel.shots.push({ wait: 0, game: before }); return reel.shots; } },
  { group: "무르기", name: "포획 무르기", players: 2, rest: 1400, shots(cast) { const reel = boardReel("janggi", cast, field), before = reel.game; reel.move(1900, go([0, 8], [0, 3])); reel.shots.push({ wait: 0, game: before }); return reel.shots; } },
];

const named: Partial<Record<SoundName, string>> = { pick: "기물 선택", drop: "선택 취소", hop: "말발굽", tray: "잡은 기물 놓기", deal: "기물 배치", swap: "마·상 교체", begin: "대국 시작", check: "장군", free: "장군 해소", final: "결정타", crack: "궁 균열", win: "승리 음악", lose: "패배 음악", won: "기권·시간승", lost: "기권·시간패", drawn: "무승부", bell: "시간 종료", give: "기권", prize: "대기물 포획", turn: "내 차례", low: "시간 부족", undo: "무르기", "go-r": "차 출발", "go-c": "포 도약", "go-e": "상 걸음" };
const pieces: Record<string, string> = { r: "차", c: "포", n: "마", e: "상", a: "사", p: "졸", k: "궁" };
export const tools: EffectTools = {
  sounds: (Object.keys(SOUNDS) as SoundName[]).map((id) => ({ id, name: named[id] ?? `${pieces[id.at(-1)!]} ${id.startsWith("hit") ? "포획음" : "착지음"}` })),
  hear: (id) => { const sound = currentJanggiSound(); sound?.unlock(); sound?.play(id as SoundName); },
};
