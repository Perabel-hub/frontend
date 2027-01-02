import { tableReel, type Cast, type Effect } from "@/features/perabel/effects/effect";
import { DONE, HOME } from "@/features/perabel/games/yutnori/yut-config";
import { applyMove, shownMs, sticksOf } from "@/features/perabel/games/yutnori/yut-state";
import type { TableEvent } from "@/features/perabel/shared/types";

/** What happens in a show: a throw, or a piece of one side that goes this way. */
type Step = { toss: number } | { side: number; piece: number; path: number[] };
type Scene = { /** Where the pieces of each side stand. */ stand: number[][]; steps: Step[]; /** The side that has won at the end. */ won?: number; /** Whose turn it is at the end; nobody's without it. */ then?: number };
const toss = (steps: number): Step => ({ toss: steps }), go = (side: number, piece: number, ...path: number[]): Step => ({ side, piece, path });
const START = [[3, HOME, HOME, HOME], [7, HOME, HOME, HOME]];
/** After a throw the table may rest for so long, and the last thing that is shown is looked at for a while. */
const REST = 260;

/** Tells a scene as the states that the server would send: with the same log, so the table finds out for itself what has happened. */
function play(cast: Cast, { stand, steps, won, then }: Scene) {
  let pieces = stand, log: TableEvent[] = [], n = 0, thrown = 0, throws: number[] = [], at = 0;
  const view = () => ({ pieces: pieces.map((side) => side.map((place) => ({ at: place }))), throws });
  const reel = tableReel("yutnori", cast, { sides: stand.map((_, side) => side), ...view(), throwsLeft: 1, sticks: [] as boolean[], last: null as number | null, thrown: 0, moves: [] as { piece: number; use: number; path: number[] }[] }, { stage: "throw", turn: [0] });
  for (const step of steps) {
    if ("toss" in step) {
      const { toss: now } = step, next = steps[steps.indexOf(step) + 1], more = now >= 4; at = next && "side" in next ? next.side : at;
      thrown++; log = [...log, { n: ++n, kind: "throw", seat: at, steps: now }]; throws = now ? [...throws, now] : [];
      reel.then(shownMs(log) + REST, { stage: now === 0 ? "passed" : more ? "throw" : "move", turn: now === 0 ? [] : [at], log, view: { ...view(), sticks: sticksOf(now), last: now, thrown, throwsLeft: more ? 1 : 0, moves: now === -1 ? [{ piece: 0, use: 0, path: [pieces[at][0] - 1] }] : [] } });
    } else {
      const event: TableEvent = { n: ++n, kind: "move", seat: step.side, side: step.side, piece: step.piece, from: pieces[step.side][step.piece], path: step.path }, moved = applyMove(pieces, event)!;
      log = [...log, event]; if (moved.caught.length) log = [...log, { n: ++n, kind: "catch", seat: step.side, caught: moved.caught.length }]; pieces = moved.after; throws = throws.slice(1);
      reel.then(shownMs(log) + REST, { stage: "wait", turn: [], log, view: view() });
    }
  }
  // The last move and the end of the match come from the server at the same time.
  // The last move and the end of the match come from the server at the same time.
  if (won !== undefined) { reel.end([won], "모든 말이 먼저 났어요.", { scores: pieces.map((side) => side.filter((place) => place === DONE).length) }); reel.shots.splice(-2, 1); }
  else if (then !== undefined) reel.then(0, { stage: "throw", turn: [then], view: { throwsLeft: 1 } });
  return reel.shots;
}
const show = (group: string, name: string, scene: Scene, rest?: number): Effect => ({ group, name, players: scene.stand.length, rest, shots: (cast) => play(cast, scene) });
const throwing = (name: string, ...all: number[]) => show("던지기", name, { stand: START, steps: all.map(toss) }, 3600);

export const effects: Effect[] = [
  show("게임 시작", "시작", { stand: [[HOME, HOME, HOME, HOME], [HOME, HOME, HOME, HOME]], steps: [], then: 0 }),
  throwing("도", 1), throwing("개", 2), throwing("걸", 3), throwing("윷", 4), throwing("모", 5), throwing("빽도", -1), throwing("낙", 0),
  throwing("윷·모 2연속", 4, 5), throwing("윷·모 3연속", 5, 4, 4), throwing("윷·모 4연속", 4, 4, 5, 5),
  show("말", "말 옮기기", { stand: START, steps: [toss(3), go(0, 0, 4, 5, 6)], then: 1 }, 2600),
  show("말", "새 말 내기", { stand: START, steps: [toss(4), go(0, 1, 1, 2, 3, 4)], then: 1 }, 2600),
  show("말", "한 칸 뒤로 가기", { stand: START, steps: [toss(-1), go(0, 0, 2)], then: 1 }, 2600),
  show("말", "지름길로 들어가기", { stand: [[5, HOME, HOME, HOME], [12, HOME, HOME, HOME]], steps: [toss(4), go(0, 0, 20, 21, 22, 23)], then: 1 }, 2600),
  show("잡기", "말 하나 잡기", { stand: [[3, HOME, HOME, HOME], [7, HOME, HOME, HOME]], steps: [toss(1), go(0, 0, 4), toss(3), go(0, 0, 5, 6, 7)], then: 0 }, 3000),
  show("잡기", "업힌 말 둘 잡기", { stand: [[4, HOME, HOME, HOME], [7, 7, HOME, HOME]], steps: [toss(3), go(0, 0, 5, 6, 7)], then: 0 }, 3000),
  show("잡기", "업힌 말 셋 잡기", { stand: [[4, HOME, HOME, HOME], [7, 7, 7, HOME]], steps: [toss(3), go(0, 0, 5, 6, 7)], then: 0 }, 3000),
  show("잡기", "업힌 말 넷 잡기", { stand: [[4, HOME, HOME, HOME], [7, 7, 7, 7]], steps: [toss(3), go(0, 0, 5, 6, 7)], then: 0 }, 3000),
  show("업기", "말 둘 업기", { stand: [[3, 5, HOME, HOME], [12, HOME, HOME, HOME]], steps: [toss(2), go(0, 0, 4, 5), toss(3), go(0, 0, 20, 21, 22)], then: 1 }, 2600),
  show("업기", "말 셋 업기", { stand: [[3, 5, 5, HOME], [12, HOME, HOME, HOME]], steps: [toss(2), go(0, 0, 4, 5)], then: 1 }, 2600),
  show("업기", "말 넷 업기", { stand: [[3, 5, 5, 5], [12, HOME, HOME, HOME]], steps: [toss(2), go(0, 0, 4, 5)], then: 1 }, 2600),
  show("완주", "말 하나 나가기", { stand: [[18, 3, DONE, HOME], [7, HOME, HOME, HOME]], steps: [toss(3), go(0, 0, 19, 0, DONE)], then: 1 }, 2600),
  show("완주", "업힌 말 셋 함께 나가기", { stand: [[18, 18, 18, HOME], [7, HOME, HOME, HOME]], steps: [toss(3), go(0, 0, 19, 0, DONE)], then: 1 }, 2600),
  show("게임 끝", "승리", { stand: [[19, DONE, DONE, DONE], [7, 12, HOME, DONE]], steps: [toss(2), go(0, 0, 0, DONE)], won: 0 }),
  show("게임 끝", "패배", { stand: [[7, 12, HOME, DONE], [19, DONE, DONE, DONE]], steps: [toss(2), go(1, 0, 0, DONE)], won: 1 }),
  show("게임 끝", "네 명의 게임 끝", { stand: [[7, HOME], [12, DONE], [19, DONE], [3, HOME]], steps: [toss(2), go(2, 0, 0, DONE)], won: 2 }),
];
