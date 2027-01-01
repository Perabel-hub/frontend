import { tableReel, type Cast, type Effect } from "@/features/perabel/effects/effect";

const SIZE = 9, at = (x: number, y: number) => y * SIZE + x;
type Wall = { x: number; y: number; dir: "h" | "v"; seat: number };
type Last = { seat: number; from?: number; wall?: Wall };
const GOALS = { 2: ["top", "bottom"], 4: ["top", "right", "bottom", "left"] } as const;
function table(cast: Cast, cells: number[], walls: Wall[] = []) {
  const goals = GOALS[cells.length as 2 | 4], start = 20 / cells.length, pawns = (where: number[]) => where.map((cell, i) => ({ cell, goal: goals[i] }));
  const left = (built: Wall[]) => cells.map((_, seat) => start - built.filter((wall) => wall.seat === seat).length);
  const reel = tableReel("quoridor", cast, { size: SIZE, pawns: pawns(cells), walls, left: left(walls), moves: [] as number[], spots: [] as string[], distances: [] as number[], last: undefined as Last | undefined }, { turn: [1] });
  let now = cells, built = walls;
  const self = {
    shots: reel.shots,
    move(seat: number, cell: number, wait = 1300) {
      const from = now[seat];
      now = now.map((one, i) => i === seat ? cell : one);
      reel.then(wait, { view: { pawns: pawns(now), last: { seat, from } } });
      return self;
    },
    wall(seat: number, x: number, y: number, dir: Wall["dir"], wait = 1300) {
      const wall = { x, y, dir, seat };
      built = [...built, wall];
      reel.then(wait, { view: { walls: built, left: left(built), last: { seat, wall } } });
      return self;
    },
    win(seat: number, cell: number) {
      const from = now[seat];
      reel.end([seat], "가장 먼저 반대편에 도착했어요.", { view: { pawns: pawns(now.map((one, i) => i === seat ? cell : one)), last: { seat, from } } });
      return self;
    },
  };
  return self;
}
const WALLS: Wall[] = [{ x: 3, y: 2, dir: "h", seat: 1 }, { x: 5, y: 4, dir: "v", seat: 0 }, { x: 1, y: 5, dir: "h", seat: 0 }];
export const effects: Effect[] = [
  { group: "진행", name: "말 옮기기", players: 2, shots: (cast) => table(cast, [at(4, 8), at(4, 0)]).move(0, at(4, 7)).move(1, at(4, 1)).move(0, at(3, 7), 0).shots },
  { group: "진행", name: "벽 세우기", players: 2, shots: (cast) => table(cast, [at(4, 6), at(4, 2)]).wall(1, 4, 5, "h").wall(0, 3, 2, "h").wall(1, 2, 4, "v", 0).shots },
  { group: "진행", name: "상대 말 뛰어넘기", players: 2, shots: (cast) => table(cast, [at(4, 5), at(4, 3)]).move(1, at(4, 4)).move(0, at(4, 3), 0).shots },
  { group: "승리", name: "내가 도착", players: 2, shots: (cast) => table(cast, [at(6, 1), at(2, 5)], WALLS).win(0, at(6, 0)).shots },
  { group: "승리", name: "상대가 도착", players: 2, shots: (cast) => table(cast, [at(6, 3), at(2, 7)], WALLS).win(1, at(2, 8)).shots },
  { group: "승리", name: "4인 대국에서 도착", players: 4, shots: (cast) => table(cast, [at(5, 3), at(7, 4), at(3, 6), at(2, 5)], WALLS).win(1, at(8, 4)).shots },
];
