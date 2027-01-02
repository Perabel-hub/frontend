import { tableReel, type Cast, type Effect, type EffectTools } from "@/features/perabel/effects/effect";
import type { Dir, Last, QuoridorView, Rehearsal, Wall } from "@/features/perabel/games/quoridor/quoridor-state";
import { SOUNDS, type SoundName } from "@/features/perabel/games/quoridor/sound/sound-map";
import { currentQuoridorSound } from "@/features/perabel/games/quoridor/sound/use-quoridor-sound";
import type { TableGameView } from "@/features/perabel/shared/types";

const SIZE = 9, at = (x: number, y: number) => y * SIZE + x;
const GOALS = { 2: ["top", "bottom"], 4: ["top", "right", "bottom", "left"] } as const;
/** Whether a wall stands between a cell and the next one. */
const shut = (walls: Wall[], x: number, y: number, dx: number, dy: number) => walls.some((wall) => dy ? wall.dir === "h" && wall.y === y + Math.min(0, dy) && (wall.x === x || wall.x === x - 1) : wall.dir === "v" && wall.x === x + Math.min(0, dx) && (wall.y === y || wall.y === y - 1));
/** The cells next to a pawn, for a show in which only the marks matter. What is really allowed only the server says. */
const around = (cell: number, pawns: number[], walls: Wall[]) => [[0, -1], [1, 0], [0, 1], [-1, 0]].flatMap(([dx, dy]) => { const x = cell % SIZE + dx, y = Math.floor(cell / SIZE) + dy, to = at(x, y); return x < 0 || y < 0 || x >= SIZE || y >= SIZE || pawns.includes(to) || shut(walls, cell % SIZE, Math.floor(cell / SIZE), dx, dy) ? [] : [to]; });
const room = (walls: Wall[]) => Array.from({ length: (SIZE - 1) ** 2 }, (_, i) => [i % (SIZE - 1), Math.floor(i / (SIZE - 1))]).flatMap(([x, y]) => (["h", "v"] as Dir[]).flatMap((dir) =>
  walls.some((wall) => (wall.x === x && wall.y === y) || (wall.dir === dir && (dir === "h" ? wall.y === y && Math.abs(wall.x - x) < 2 : wall.x === x && Math.abs(wall.y - y) < 2))) ? [] : [`${dir}${x}-${y}`]));

type Setting = { walls?: Wall[]; /** Walls that each player had at the start. */ each?: number; turn?: number; last?: Last; rehearsal?: Rehearsal; watched?: boolean };
/** Writes down a match as the server would send it. */
function table(cast: Cast, cells: number[], { walls = [], each = 20 / cells.length, turn = 1, last, rehearsal = {}, watched }: Setting = {}) {
  const goals = GOALS[cells.length as 2 | 4], people = watched ? { ...cast, players: cast.players.map((id, i) => (i ? id : "show:9")) } : cast;
  const left = (built: Wall[]) => cells.map((_, seat) => each - built.filter((wall) => wall.seat === seat).length), can = (next: number, where: number[], built: Wall[]) => (next === 0 ? { moves: around(where[0], where, built), spots: room(built) } : { moves: [], spots: [] });
  let now = cells, built = walls, seat = turn;
  const reel = tableReel<QuoridorView>("quoridor", people, { size: SIZE, pawns: cells.map((cell, i) => ({ cell, goal: goals[i] })), walls, left: left(walls), distances: [], last, rehearsal, ...can(turn, cells, walls) }, { turn: [turn] });
  const tell = (wait: number, said: Last | undefined, next: number, more: Rehearsal = rehearsal) => { seat = next; reel.then(wait, { view: { pawns: now.map((cell, i) => ({ cell, goal: goals[i] })), walls: built, left: left(built), last: said, rehearsal: more, ...can(next, now, built) }, turn: [next] }); };
  const self = {
    shots: reel.shots,
    move(who: number, cell: number, wait = 1300, next = (who + 1) % cells.length) { const from = now[who]; now = now.map((one, i) => (i === who ? cell : one)); tell(wait, { seat: who, from }, next); return self; },
    wall(who: number, x: number, y: number, dir: Dir, wait = 1500, next = (who + 1) % cells.length) { const wall = { x, y, dir, seat: who }; built = [...built, wall]; tell(wait, { seat: who, wall }, next); return self; },
    /** What the viewer does before anything is sent. */
    hand(wait: number, more: Rehearsal) { tell(wait, reel.view.last, seat, { ...rehearsal, ...more }); return self; },
    /** The table as it was before the last action. */
    back(wait = 0) { const before = reel.shots.at(-2)!.game as TableGameView<QuoridorView>; reel.then(wait, { view: before.view, turn: before.turnIds.map((id) => people.players.indexOf(id)) }); return self; },
    win(who: number, cell: number) { const from = now[who]; now = now.map((one, i) => (i === who ? cell : one)); reel.end([who], "가장 먼저 반대편에 도착했어요.", { view: { pawns: now.map((one, i) => ({ cell: one, goal: goals[i] })), moves: [], spots: [], last: { seat: who, from } } }); return self; },
    end(who: number, result: string, absent: number[] = []) { reel.end([who], result, { absent: absent.map((one) => people.players[one]), view: { moves: [], spots: [] } }); return self; },
  };
  return self;
}
const WALLS: Wall[] = [{ x: 3, y: 2, dir: "h", seat: 1 }, { x: 5, y: 4, dir: "v", seat: 0 }, { x: 1, y: 5, dir: "h", seat: 0 }], FOUR = [at(4, 8), at(0, 4), at(4, 0), at(8, 4)];
const started: Last = { seat: 0, from: at(4, 7) };
const show = (group: string, name: string, shots: (cast: Cast) => ReturnType<typeof table>, { players = 2, rest = 1800 } = {}): Effect => ({ group, name, players, rest, shots: (cast) => shots(cast).shots });
/** Another match begins on the same table, so that its opening is seen from its first moment. */
function opens(cast: Cast, cells: number[]) {
  const made = table(cast, cells, { turn: 0 }), again = table({ ...cast, id: `${cast.id}-open` }, cells, { turn: 0, rehearsal: { opening: true } });
  made.shots.push({ wait: 0, game: again.shots[0].game });
  return made;
}
/** Four players, each about to step onto their own side. */
const last4 = (cast: Cast, who: number, turn = who) => table(cast, [at(5, 1), at(7, 3), at(3, 7), at(1, 5)], { walls: WALLS, turn, last: started }).win(who, [at(5, 0), at(8, 3), at(3, 8), at(0, 5)][who]);

export const effects: Effect[] = [
  show("시작", "2인 대국 시작", (cast) => opens(cast, [at(4, 8), at(4, 0)]), { rest: 3200 }),
  show("시작", "4인 대국 시작", (cast) => opens(cast, FOUR), { players: 4, rest: 3200 }),
  show("이동", "앞으로 이동", (cast) => table(cast, [at(4, 8), at(4, 0)], { turn: 0 }).move(0, at(4, 7)).move(1, at(4, 1), 0)),
  show("이동", "옆으로 이동", (cast) => table(cast, [at(4, 6), at(4, 2)], { turn: 0 }).move(0, at(5, 6)).move(1, at(3, 2), 0)),
  show("이동", "뒤로 이동", (cast) => table(cast, [at(4, 5), at(4, 2)], { turn: 0 }).move(0, at(4, 6)).move(1, at(4, 1), 0)),
  show("이동", "상대 말 뛰어넘기", (cast) => table(cast, [at(4, 5), at(4, 3)]).move(1, at(4, 4)).move(0, at(4, 3), 0)),
  show("이동", "벽 때문에 대각선으로 우회", (cast) => table(cast, [at(4, 5), at(4, 4)], { walls: [{ x: 4, y: 3, dir: "h", seat: 1 }], turn: 0, last: { seat: 1, wall: { x: 4, y: 3, dir: "h", seat: 1 } } }).move(0, at(5, 4), 0)),
  show("벽", "가로 벽 설치", (cast) => table(cast, [at(4, 6), at(4, 2)], { turn: 0 }).wall(0, 3, 2, "h").wall(1, 4, 5, "h", 0)),
  show("벽", "세로 벽 설치", (cast) => table(cast, [at(4, 6), at(4, 2)], { turn: 0 }).wall(0, 3, 2, "v").wall(1, 2, 4, "v", 0)),
  show("벽", "벽 위치 미리보기", (cast) => table(cast, [at(4, 6), at(4, 2)], { walls: WALLS, turn: 0, last: started }).hand(1100, { walling: true }).hand(1100, { walling: true, cross: { x: 4, y: 3 } }).hand(0, { walling: true, cross: { x: 6, y: 2 } })),
  show("벽", "벽 회전", (cast) => table(cast, [at(4, 6), at(4, 2)], { turn: 0, last: started, rehearsal: { walling: true, cross: { x: 4, y: 3 } } }).hand(900, { dir: "v" }).hand(900, { dir: "h" }).hand(0, { dir: "v" })),
  show("벽", "놓을 수 없는 위치", (cast) => table(cast, [at(4, 6), at(4, 2)], { walls: WALLS, turn: 0, last: started, rehearsal: { walling: true } }).hand(1200, { refuse: { x: 3, y: 2, dir: "h" } }).hand(0, { refuse: { x: 5, y: 4, dir: "v" } })),
  show("벽", "벽 고르고 돌려서 놓기", (cast) => table(cast, [at(4, 6), at(4, 2)], { walls: WALLS, turn: 0, last: started }).hand(700, { walling: true }).hand(700, { walling: true, cross: { x: 3, y: 4 } }).hand(700, { walling: true, cross: { x: 3, y: 4 }, dir: "v" }).wall(0, 3, 4, "v", 0)),
  show("벽", "마지막 벽 사용", (cast) => table(cast, [at(4, 6), at(4, 2)], { walls: WALLS, each: 3, turn: 0, last: started }).hand(1000, { walling: true }).wall(0, 6, 1, "h", 0)),
  show("벽", "4인 대국에서 벽 설치", (cast) => table(cast, [at(4, 6), at(2, 4), at(4, 2), at(6, 4)], { turn: 0, last: started }).wall(0, 4, 4, "h").wall(1, 2, 2, "v").wall(2, 1, 6, "h").wall(3, 6, 6, "v", 0), { players: 4 }),
  show("차례", "내 차례 알림", (cast) => table(cast, [at(4, 7), at(4, 2)]).move(1, at(4, 3), 0), { rest: 4500 }),
  show("차례", "도착 직전", (cast) => table(cast, [at(6, 2), at(2, 5)], { walls: WALLS, turn: 0, last: started }).move(0, at(6, 1), 0), { rest: 2600 }),
  show("승리", "내가 도착", (cast) => table(cast, [at(6, 1), at(2, 5)], { walls: WALLS, turn: 0, last: started }).win(0, at(6, 0)), { rest: 5000 }),
  show("승리", "상대가 도착", (cast) => table(cast, [at(6, 3), at(2, 7)], { walls: WALLS, last: started }).win(1, at(2, 8)), { rest: 5000 }),
  show("승리", "4인 대국: 위쪽 도착", (cast) => last4(cast, 0), { players: 4, rest: 5000 }),
  show("승리", "4인 대국: 오른쪽 도착", (cast) => last4(cast, 1), { players: 4, rest: 5000 }),
  show("승리", "4인 대국: 아래쪽 도착", (cast) => last4(cast, 2), { players: 4, rest: 5000 }),
  show("승리", "4인 대국: 왼쪽 도착", (cast) => last4(cast, 3), { players: 4, rest: 5000 }),
  show("종료", "기권으로 종료", (cast) => table(cast, [at(6, 4), at(2, 5)], { walls: WALLS, last: started }).end(0, "다른 참가자가 모두 나가 승리", [1]), { rest: 3600 }),
  show("종료", "시간 초과로 종료", (cast) => table(cast, [at(6, 4), at(2, 5)], { walls: WALLS, turn: 0, last: started }).end(1, "시간 초과 · 상대 승리"), { rest: 3600 }),
  show("무르기", "이동 무르기", (cast) => table(cast, [at(4, 6), at(4, 2)], { walls: WALLS, turn: 0, last: { seat: 1, from: at(4, 1) } }).move(0, at(4, 5)).back()),
  show("무르기", "벽 설치 무르기", (cast) => table(cast, [at(4, 6), at(4, 2)], { walls: WALLS, turn: 0, last: { seat: 1, from: at(4, 1) } }).wall(0, 5, 6, "h").back()),
  show("접속", "관전 중 입장", (cast) => table({ ...cast, id: `${cast.id}-seen` }, [at(4, 5), at(4, 3)], { walls: WALLS, turn: 0, last: { seat: 1, from: at(4, 2) }, watched: true }).move(0, at(4, 4)).wall(1, 6, 5, "h", 0)),
  show("접속", "다시 접속한 뒤 따라잡기", (cast) => {
    const made = table(cast, [at(4, 7), at(4, 1)], { turn: 0 }), later = table(cast, [at(4, 5), at(5, 3)], { walls: WALLS, turn: 0, last: { seat: 1, from: at(4, 3) } });
    // Several actions arrive at once, and none of them is played again.
    made.shots.push({ wait: 1400, game: later.shots[0].game }, { wait: 0, game: later.move(0, at(4, 4)).shots[1].game });
    return made;
  }),
  show("접속", "빠르게 이어지는 상태 변경", (cast) => table(cast, [at(4, 8), at(4, 0)], { turn: 0 }).move(0, at(4, 7), 130).move(1, at(4, 1), 130).wall(0, 3, 2, "h", 130).wall(1, 4, 5, "h", 130).move(0, at(4, 6), 130).move(1, at(5, 1), 0)),
  show("설정", "소리 끔", (cast) => table(cast, [at(4, 5), at(4, 3)], { rehearsal: { mute: true } }).move(1, at(4, 4)).move(0, at(4, 3)).wall(1, 2, 4, "h", 0)),
  show("설정", "움직임 줄이기", (cast) => table(cast, [at(4, 5), at(4, 3)], { rehearsal: { calm: true } }).move(1, at(4, 4)).move(0, at(4, 3)).wall(1, 2, 4, "h", 0)),
  show("설정", "낮은 그래픽 품질", (cast) => table(cast, [at(4, 5), at(4, 3)], { rehearsal: { low: true } }).move(1, at(4, 4), 2600).move(0, at(4, 3)).wall(1, 2, 4, "h", 0)),
];

const named: Record<SoundName, string> = { pick: "말 선택", lift: "말 들기", step: "말 이동", air: "공기 스침", land: "점프 착지", arrive: "도착", pull: "벽 집기", slide: "벽 꺼내기", swing: "벽 옮기기", choose: "벽 위치 고르기", turn: "벽 돌리기", refuse: "놓을 수 없는 위치", place: "벽 설치", last: "마지막 벽", undo: "무르기", tap: "말 놓기", rack: "벽 정렬", mine: "내 차례", win: "승리", lose: "패배", close: "대국 종료", won: "기권·시간승" };
export const tools: EffectTools = {
  seeded: true,
  sounds: (Object.keys(SOUNDS) as SoundName[]).map((id) => ({ id, name: named[id] })),
  hear: (id) => { const sound = currentQuoridorSound(); sound?.unlock(); sound?.play(id as SoundName); },
};
