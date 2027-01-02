import { tableReel, type Cast, type Effect } from "@/features/perabel/effects/effect";
import { beatsOf } from "@/features/perabel/games/yacht/yacht-show";

const CATEGORIES = ["ones", "twos", "threes", "fours", "fives", "sixes", "choice", "fourKind", "fullHouse", "smallStraight", "largeStraight", "yacht"];
type Card = Record<string, number>;
const blank = { dice: [] as number[], held: [] as number[], rolled: 0, rollsLeft: 3, round: 3, rounds: 12, categories: CATEGORIES, cards: [{}, { sixes: 18, fours: 12 }] as Card[], bonus: [0, 0], preview: {} as Card };
/** How long the dice tumble and are then looked at, and how long they lie there before a line is written. */
const ROLL = 3900, LOOK = 250;
const sum = (card: Card) => Object.values(card).reduce((a, b) => a + b, 0);
const table = (cast: Cast) => tableReel("yacht", cast, blank, { turn: [0], stage: "roll", scores: [0, 30] });
/** Throws one after the other, each with the dice that were kept from the one before. */
function rolls(name: string, throws: [dice: number[], held: number[]][]): Effect {
  return { group: "주사위", name, players: 2, shots(cast) {
    const reel = table(cast);
    throws.forEach(([dice, held], i) => reel.then(ROLL, { view: { dice, held, rolled: i + 1, rollsLeft: 2 - i, preview: {} } }));
    return reel.shots;
  } };
}
type Line = { group: string; name: string; category: string; points: number; dice: number[]; /** What the player has written before. */ card?: Card; seat?: number; end?: boolean };
/** The dice already lie there, and a line is written at once: that is what starts its show. */
function line({ group, name, category, points, dice, card = { ones: 3, choice: 21 }, seat = 0, end }: Line): Effect {
  return { group, name, players: 2, shots(cast) {
    const other = end ? full([2, 6, 9, 12, 15, 18, 19, 0, 17, 15, 0, 0]) : blank.cards[1], own = { ...card };
    delete own[category];
    const upper = (made: Card) => CATEGORIES.slice(0, 6).reduce((all, one) => all + (made[one] ?? 0), 0), written = { ...own, [category]: points }, before = upper(own) >= 63 ? 35 : 0, after = upper(written) >= 63 ? 35 : 0;
    const sides = <T,>(a: T, b: T) => seat ? [b, a] : [a, b], view = { ...blank, round: end ? 12 : 3, dice, rolled: 3, rollsLeft: 0, cards: sides(own, other), bonus: sides(before, 0), preview: { [category]: points } };
    const reel = tableReel("yacht", cast, view, { turn: [seat], stage: "roll", scores: sides(sum(own) + before, sum(other)) }), won = { cards: sides(written, other), bonus: sides(after, 0) }, scores = sides(sum(written) + after, sum(other)), log = [{ n: 1, kind: "score", seat, category, points, dice }];
    reel.shots[0].wait = LOOK;
    if (end) return reel.end([0], "", { scores, log, view: { ...won, preview: {} } }).shots;
    return reel.then(beatsOf({ category, points, bonus: after - before }).at(-1)! + 400, { scores, log, turn: [1 - seat], view: { ...won, dice: [], rolled: 0, rollsLeft: 3, preview: {} } }).shots;
  } };
}
/** A card with points in every line, in the order of the sheet. */
const full = (points: number[]): Card => Object.fromEntries(CATEGORIES.map((category, i) => [category, points[i]]));
const NUMBERS = ["에이스", "투", "쓰리", "포 (주사위)", "파이브", "식스"];
/** This many dice of one number, and others beside them. */
const some = (n: number, many: number) => Array.from({ length: 5 }, (_, i) => i < many ? n : (n + i - 1) % 6 + 1);
const number = (n: number, many: number): Effect => line({ group: "숫자 족보", name: `${NUMBERS[n - 1]} ${many}개`, category: CATEGORIES[n - 1], points: n * many, dice: some(n, many) });
const hand = (name: string, category: string, points: number, dice: number[], more: Partial<Line> = {}) => line({ group: "족보", name, category, points, dice, ...more });
export const effects: Effect[] = [
  hand("초이스", "choice", 23, [6, 5, 4, 5, 3]),
  hand("포 카인드", "fourKind", 22, [5, 5, 2, 5, 5]),
  hand("풀 하우스", "fullHouse", 19, [5, 2, 5, 2, 5]),
  hand("스몰 스트레이트", "smallStraight", 15, [3, 1, 4, 6, 2]),
  hand("라지 스트레이트", "largeStraight", 30, [4, 2, 6, 3, 5]),
  hand("야추", "yacht", 50, [6, 6, 6, 6, 6]),
  hand("야추 (상대)", "yacht", 50, [4, 4, 4, 4, 4], { seat: 1 }),
  ...[1, 2, 3, 4, 5, 6].map((n) => number(n, 3)),
  ...[1, 2, 4, 5].map((many) => number(6, many)),
  line({ group: "점수", name: "상단 보너스", category: "sixes", points: 24, dice: [6, 6, 6, 6, 2], card: { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15 } }),
  line({ group: "점수", name: "0점", category: "yacht", points: 0, dice: [1, 3, 3, 6, 2] }),
  line({ group: "점수", name: "게임 끝", category: "yacht", points: 50, dice: [3, 3, 3, 3, 3], card: full([3, 8, 12, 16, 20, 24, 23, 22, 25, 15, 30, 0]), end: true }),
  rolls("굴리기", [[[2, 5, 1, 6, 3], []]]),
  rolls("남기고 다시 굴리기", [[[4, 4, 1, 6, 3], []], [[4, 4, 4, 2, 5], [0, 1]], [[4, 4, 4, 4, 1], [0, 1, 2]]]),
];
