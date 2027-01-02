import { tableReel, type Effect } from "@/features/perabel/effects/effect";
import { isPoint, JOKER } from "@/features/perabel/games/mighty/mighty-art";

const card = (suit: number, rank: number) => suit * 13 + rank - 2;
type Play = { seat: number; card: number };
type Point = { declarer: number; friend: number | null; bid: { trump: number; points: number }; points: number; gains: number[] };
const view = { round: 1, rounds: 5, minBid: 13, bids: [{ trump: 0, points: 14 }, "pass", "pass", "pass", "pass"], best: { trump: 0, points: 14, seat: 0 }, declarer: 0, friend: { kind: "card", card: JOKER }, friendSeat: null as number | null,
  trick: { plays: [] as Play[], suit: null as number | null, called: false, number: 4 }, taken: undefined as number | undefined, counts: [7, 7, 7, 7, 7], points: [[], [], [], [], []] as number[][], history: [] as Point[] };
const HAND = [card(0, 3), card(1, 7), card(2, 9), card(3, 5), card(3, 8), card(1, 4)];

/** One trick, led by the next player, with the viewer last. */
function trick(name: string, cards: [number, number, number, number, number], winner: number, friendSeat: number | null = null): Effect {
  return { group: "판", name, players: 5, shots(cast) {
    const plays = cards.map((one, i): Play => ({ seat: (i + 1) % 5, card: one })), hand = (own: boolean) => ({ cards: own ? [...HAND, cards[4]] : HAND, playable: [], misdeal: false, isFriend: false });
    const reel = tableReel("mighty", cast, view, { hand: hand(true) as ReturnType<typeof hand> | null, turn: [1] });
    plays.forEach((_, i) => reel.then(700, { view: { trick: { ...view.trick, suit: 0, plays: plays.slice(0, i + 1) }, counts: view.counts.map((count, seat) => count - Number(plays.slice(0, i + 1).some((play) => play.seat === seat))) }, hand: hand(i < 4), turn: i < 4 ? [plays[i + 1].seat] : [] }));
    return reel.then(0, { stage: "taken", view: { taken: winner, friendSeat, points: view.points.map((_, seat) => seat === winner ? cards.filter(isPoint) : []) } }).shots;
  } };
}
function round(name: string, points: number): Effect {
  const won = points >= view.best.points, gains = won ? [6, -3, 3, -3, -3] : [-4, 2, -2, 2, 2];
  return { group: "결과", name, players: 5, shots: (cast) => tableReel("mighty", cast, { ...view, friendSeat: 2 }).then(0, { stage: "roundEnd", turn: [0, 1, 2, 3, 4], scores: gains, view: { history: [{ declarer: 0, friend: 2, bid: view.best, points, gains }] } }).shots };
}
export const effects: Effect[] = [
  trick("점수 카드를 모아 가져감", [card(1, 13), card(1, 10), card(1, 6), card(1, 12), card(1, 14)], 0),
  trick("점수 없는 판", [card(2, 4), card(2, 8), card(2, 3), card(2, 6), card(2, 7)], 2),
  trick("조커로 프렌드 공개", [card(3, 12), JOKER, card(3, 11), card(3, 4), card(3, 10)], 2, 2),
  round("공약 성공", 16),
  round("공약 실패", 11),
  { group: "결과", name: "게임 끝", players: 5, shots: (cast) => tableReel("mighty", cast, view, { scores: [12, -4, 6, -8, -6] }).end([0], "가장 많은 점수를 얻었어요.").shots },
];
