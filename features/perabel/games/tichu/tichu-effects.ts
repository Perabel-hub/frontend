import { tableReel, type Effect } from "@/features/perabel/effects/effect";

const DOG = 53, PHOENIX = 54, DRAGON = 55, ONE = 52;
const card = (suit: number, rank: number) => suit * 13 + rank - 2;
type Trick = { seat: number; cards: number[]; combo: { type: string } };
type Call = null | "tichu" | "grand";
const view = { round: 1, target: 1000, counts: [14, 14, 14, 14], calls: [null, null, null, null] as Call[], trick: [] as Trick[], passed: [] as number[], wish: null as number | null, out: [] as number[], piles: [0, 0, 0, 0], history: [] as { teams: [number, number]; calls: Call[]; out: number[] }[] };
const HAND = [card(0, 3), card(1, 5), card(2, 6), card(3, 8), card(1, 9), card(2, 11), card(0, 13)];
const handOf = (cards: number[]) => ({ cards, hints: [], canPass: false });

/** Combinations that are played one after the other, and then taken. */
function trick(name: string, plays: [seat: number, type: string, cards: number[]][], take = true): Effect {
  return { group: "카드 내기", name, players: 4, shots(cast) {
    const held = (played: number) => handOf([...HAND, ...plays.slice(played).flatMap(([seat, , cards]) => seat ? [] : cards)]), counts = [...view.counts];
    const reel = tableReel("tichu", cast, view, { hand: held(0) as ReturnType<typeof handOf> | null, turn: [plays[0][0]] });
    plays.forEach(([seat, , cards], i) => {
      counts[seat] -= cards.length;
      const shown = plays.slice(0, i + 1).map(([seat, type, cards]): Trick => ({ seat, cards, combo: { type } }));
      reel.then(1700, { view: { trick: shown, counts: [...counts] }, hand: held(i + 1), turn: plays[i + 1] ? [plays[i + 1][0]] : [] });
    });
    return take ? reel.then(1800, { stage: "taken" }).then(0, { stage: "play", view: { trick: [] }, turn: [plays.at(-1)![0]] }).shots : reel.shots;
  } };
}
const call = (name: string, kind: Call): Effect => ({ group: "선언", name, players: 4, shots: (cast) => tableReel("tichu", cast, view, { hand: handOf(HAND) as ReturnType<typeof handOf> | null, turn: [2] })
  .then(1400, { view: { calls: [null, null, kind, null] } }).then(0, { view: { calls: [kind, null, kind, null] } }).shots });
const straight = (suits: number[], from: number) => suits.map((suit, i) => card(suit, from + i));

export const effects: Effect[] = [
  trick("싱글과 용", [[1, "single", [card(1, 7)]], [2, "single", [card(2, 14)]], [3, "single", [DRAGON]]]),
  trick("싱글과 봉황", [[2, "single", [card(1, 12)]], [0, "single", [PHOENIX]]]),
  trick("풀하우스", [[1, "fullHouse", [card(0, 4), card(1, 4), card(2, 4), card(0, 9), card(3, 9)]], [0, "fullHouse", [card(0, 10), card(1, 10), card(2, 10), card(0, 2), card(3, 2)]]]),
  trick("스트레이트", [[2, "straight", straight([0, 1, 2, 3, 0, 1], 4)]]),
  trick("연속 페어", [[3, "stairs", [card(0, 6), card(1, 6), card(0, 7), card(1, 7), card(2, 8), card(1, 8)]]]),
  trick("포카드 폭탄", [[1, "pair", [card(0, 14), card(1, 14)]], [0, "four", [card(0, 7), card(1, 7), card(2, 7), card(3, 7)]]]),
  trick("스트레이트 플러시 폭탄", [[2, "single", [DRAGON]], [0, "flush", straight([0, 0, 0, 0, 0], 7)]]),
  trick("개", [[3, "dog", [DOG]]]),
  { group: "카드 내기", name: "참새로 숫자 부르기", players: 4, shots: (cast) => tableReel("tichu", cast, view, { turn: [1] }).then(0, { view: { trick: [{ seat: 1, cards: [ONE], combo: { type: "single" } }], counts: [14, 13, 14, 14], wish: 9 }, turn: [2] }).shots },
  call("티츄", "tichu"),
  call("라지 티츄", "grand"),
  { group: "결과", name: "라운드 결과", players: 4, shots: (cast) => tableReel("tichu", cast, { ...view, counts: [0, 0, 0, 3], out: [0, 2, 1] }).then(0, { stage: "roundEnd", turn: [0, 1, 2, 3], scores: [300, 0, 300, 0], teams: [0, 1, 0, 1], view: { history: [{ teams: [300, 0], calls: ["tichu", null, null, null], out: [0, 2, 1] }] } }).shots },
  { group: "결과", name: "게임 끝", players: 4, shots: (cast) => tableReel("tichu", cast, view, { scores: [1040, 660, 1040, 660], teams: [0, 1, 0, 1] }).end([0, 2], "목표 점수에 도달했어요.").shots },
];
