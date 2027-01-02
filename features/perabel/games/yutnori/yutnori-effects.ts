import { tableReel, type Cast, type Effect } from "@/features/perabel/effects/effect";

const HOME = -1, DONE = 99;
/** How long the sticks roll and are then looked at. */
const THROW = 3200;
type Spots = [own: number[], other: number[]];
const at = (spots: Spots) => spots.map((team) => team.map((spot) => ({ at: spot })));
const table = (cast: Cast, spots: Spots) => tableReel("yutnori", cast, { sides: [0, 1], pieces: at(spots), throws: [] as number[], throwsLeft: 1, sticks: [] as boolean[], last: null as number | null, thrown: 0, moves: [] as { piece: number; use: number; path: number[] }[] }, { stage: "throw", turn: [0] });
/** Which sticks lie on their round side for each throw. Only the marked one is flat for a step back. */
const flat = (steps: number) => steps === -1 ? [true, false, false, false] : steps === 0 ? [true, false, true, true] : steps === 5 ? [false, false, false, false] : [steps === 4, true, steps >= 2, steps >= 3];
const thrown = (last: number, count = 1) => ({ sticks: flat(last), last, thrown: count, throws: last ? [last] : [], throwsLeft: 0 });
const START: Spots = [[3, HOME, HOME, HOME], [7, HOME, HOME, HOME]];
const toss = (name: string, steps: number): Effect => ({ group: "던지기", name, players: 2, shots: (cast) => table(cast, START).then(0, { stage: steps ? "move" : "passed", view: thrown(steps), turn: steps ? [0] : [] }).shots });
/** The sticks are thrown, and then the pieces go over these places one after the other. */
function move(name: string, steps: number, from: Spots, ways: Spots[]): Effect {
  return { group: "말", name, players: 2, shots(cast) {
    const reel = table(cast, from).then(THROW, { stage: "move", view: thrown(steps) });
    ways.forEach((spots) => reel.then(1100, { view: { pieces: at(spots), throws: [] }, turn: [] }));
    return reel.shots;
  } };
}
export const effects: Effect[] = [
  toss("도", 1), toss("개", 2), toss("걸", 3), toss("윷", 4), toss("모", 5), toss("빽도", -1), toss("낙", 0),
  move("말 옮기기", 3, START, [[[6, HOME, HOME, HOME], START[1]]]),
  move("상대 말 잡기", 4, START, [[[7, HOME, HOME, HOME], [HOME, HOME, HOME, HOME]]]),
  move("말 업고 함께 가기", 2, [[3, 5, HOME, HOME], [12, HOME, HOME, HOME]], [[[5, 5, HOME, HOME], [12, HOME, HOME, HOME]], [[21, 21, HOME, HOME], [12, HOME, HOME, HOME]]]),
  move("말 나가기", 3, [[18, 3, DONE, HOME], [7, HOME, HOME, HOME]], [[[DONE, 3, DONE, HOME], [7, HOME, HOME, HOME]]]),
  { group: "말", name: "모든 말이 나고 게임 끝", players: 2, shots: (cast) => table(cast, [[19, DONE, DONE, DONE], [7, 12, HOME, DONE]]).then(THROW, { stage: "move", view: thrown(2), scores: [3, 1] })
    .end([0], "모든 말이 먼저 났어요.", { scores: [4, 1], view: { pieces: at([[DONE, DONE, DONE, DONE], [7, 12, HOME, DONE]]), throws: [] } }).shots },
];
