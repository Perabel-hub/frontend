import { tableReel, type Cast, type Effect } from "@/features/perabel/effects/effect";

const CATEGORIES = ["ones", "twos", "threes", "fours", "fives", "sixes", "choice", "fourKind", "fullHouse", "smallStraight", "largeStraight", "yacht"];
type Card = Record<string, number>;
const blank = { dice: [] as number[], held: [] as number[], rolled: 0, rollsLeft: 3, round: 3, rounds: 12, categories: CATEGORIES, cards: [{ ones: 3, choice: 21 }, { sixes: 18, fours: 12 }] as Card[], bonus: [0, 0], preview: {} as Card };
/** How long the dice tumble and are then looked at. */
const ROLL = 3900;
const table = (cast: Cast) => tableReel("yacht", cast, blank, { turn: [0], stage: "roll", scores: [24, 30] });
/** Throws one after the other, each with the dice that were kept from the one before. */
function rolls(name: string, throws: [dice: number[], held: number[]][], preview: Card = {}): Effect {
  return { group: "주사위", name, players: 2, shots(cast) {
    const reel = table(cast);
    throws.forEach(([dice, held], i) => reel.then(ROLL, { view: { dice, held, rolled: i + 1, rollsLeft: 2 - i, preview: i === throws.length - 1 ? preview : {} } }));
    return reel.shots;
  } };
}
/** A card that is full except for the last line. */
const full = (points: number[]): Card => Object.fromEntries(CATEGORIES.slice(0, 11).map((category, i) => [category, points[i]]));
export const effects: Effect[] = [
  rolls("굴리기", [[[2, 5, 1, 6, 3], []]]),
  rolls("남기고 다시 굴리기", [[[4, 4, 1, 6, 3], []], [[4, 4, 4, 2, 5], [0, 1]], [[4, 4, 4, 4, 1], [0, 1, 2]]], { fours: 16, fourKind: 17 }),
  rolls("포 카인드", [[[5, 5, 5, 5, 2], []]], { fives: 20, fourKind: 22 }),
  rolls("풀 하우스", [[[5, 5, 5, 2, 2], []]], { fives: 15, fullHouse: 19 }),
  rolls("스몰 스트레이트", [[[1, 2, 3, 4, 6], []]], { smallStraight: 15 }),
  rolls("라지 스트레이트", [[[2, 3, 4, 5, 6], []]], { smallStraight: 15, largeStraight: 30 }),
  rolls("야추", [[[6, 6, 6, 2, 1], []], [[6, 6, 6, 6, 6], [0, 1, 2]]], { yacht: 50, sixes: 30, fourKind: 30 }),
  { group: "점수", name: "게임 끝", players: 2, shots(cast) {
    const cards = [full([3, 8, 12, 16, 20, 24, 23, 22, 25, 15, 30]), { ...full([2, 6, 9, 12, 15, 18, 19, 0, 17, 15, 0]), yacht: 0 }], scores = [233, 113];
    return tableReel("yacht", cast, { ...blank, round: 12, cards, bonus: [35, 0] }, { turn: [0], stage: "roll", scores }).then(ROLL, { view: { dice: [3, 3, 3, 3, 3], rolled: 1, rollsLeft: 2, preview: { yacht: 50 } } })
      .end([0], "모든 족보를 채웠어요.", { scores: [283, 113], view: { cards: [{ ...cards[0], yacht: 50 }, cards[1]] } }).shots;
  } },
];
