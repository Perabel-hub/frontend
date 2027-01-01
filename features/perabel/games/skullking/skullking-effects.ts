import { tableReel, type Effect } from "@/features/perabel/effects/effect";
import { landing } from "@/features/perabel/games/skullking/skull-duels";
import type { Play, Scored, WonTrick } from "@/features/perabel/games/skullking/skull-show";

/** Numbers by suit: red, blue, yellow and black. */
const red = (n: number) => n - 1, blue = (n: number) => n + 13, yellow = (n: number) => n + 27, black = (n: number) => n + 41;
const FLAG = 56, PIRATE = 61, PIRATE_2 = 62, TIGRESS = 66, MERMAID = 67, KING = 69, LOOT = 70, KRAKEN = 72, WHALE = 73;
const HAND = [red(3), blue(8), yellow(11), black(4)];
type Card = number | [card: number, as: Play["as"]];
type End = { /** The place of the winner in the order of play, or null when nobody takes the trick. */ winner: number | null; bonus?: WonTrick["bonus"] };

/**
 * One trick. The cards are played in this order, the first by the player opposite so that it is seen best, and the viewer last.
 * With `end` the trick is taken; without it the cards stay on the table.
 */
function trick(group: string, name: string, cards: Card[], end?: End): Effect {
  const players = Math.max(4, cards.length);
  return { group, name, players, shots(cast) {
    const seats = cast.players.map((_, i) => (i + (cards.length === 1 ? 2 : players - cards.length + 1)) % players);
    const plays = cards.map((card, i): Play => typeof card === "number" ? { seat: seats[i], card } : { seat: seats[i], card: card[0], as: card[1] });
    const own = plays.find(({ seat }) => !seat)?.card, hand = (played: number) => ({ cards: [...HAND, ...(own !== undefined && !plays.slice(0, played).some(({ seat }) => !seat) ? [own] : [])], bid: 1, playable: [] });
    const counts = (played: number) => cast.players.map((_, seat) => 5 - Number(plays.slice(0, played).some((play) => play.seat === seat)));
    const reel = tableReel("skullking", cast, {
      round: 5, rounds: 10, cards: 5, bids: cast.players.map((_, i) => (i + 1) % 3), won: cast.players.map(() => 0), bonus: cast.players.map(() => 0), counts: counts(0),
      trick: [] as Play[], lead: seats[0], taken: null as number | null, tricks: cast.players.map((): WonTrick[] => []), history: [],
    }, { hand: hand(0) as ReturnType<typeof hand> | null, turn: [seats[0]] });
    plays.forEach((play, i) => {
      const special = play.card >= FLAG, next = plays[i + 1];
      reel.then(special ? landing(play) + 1500 : 750, { view: { trick: plays.slice(0, i + 1), counts: counts(i + 1) }, hand: hand(i + 1), turn: next ? [next.seat] : [] });
    });
    if (!end) return reel.shots;
    const winner = end.winner === null ? null : plays[end.winner];
    return reel.then(0, { stage: "taken", view: {
      taken: winner?.seat ?? null, won: cast.players.map((_, seat) => Number(seat === winner?.seat)),
      tricks: cast.players.map((_, seat) => winner?.seat === seat ? [{ card: winner.card, as: winner.as, bonus: end.bonus ?? [] }] : []),
    } }).shots;
  } };
}

/** The points of a round: the viewer and one other player were right, the others were not. */
function score(name: string, hit: boolean, last = false): Effect {
  return { group: "점수", name, players: 4, shots(cast) {
    const tricks: WonTrick[][] = [[{ card: black(14), bonus: [{ card: black(14), points: 20 }] }, { card: PIRATE, bonus: [{ card: MERMAID, points: 20 }] }], [{ card: yellow(13), bonus: [] }], [{ card: KING, bonus: [] }, { card: black(9), bonus: [] }], []];
    const bids = [hit ? 2 : 1, 1, 0, 1], points = [hit ? 80 : -10, 20, -50, -10], won = tricks.map(({ length }) => length), before = [120, 90, 60, 40];
    const scored: Scored = { round: 5, cards: 5, seats: bids.map((bid, seat) => ({ bid, won: won[seat], points: points[seat], extra: seat || !hit ? 0 : 40, tricks: tricks[seat] })) };
    // How often each bid was right is told beside the final places.
    const history = Array.from({ length: last ? 10 : 5 }, (_, round) => [8, 6, 5, 4].map((right) => ({ bid: 1, won: Number(round < right), points: 0 })));
    const view = { round: last ? 10 : 5, rounds: 10, cards: 5, bids, won, bonus: [0, 0, 0, 0], counts: [0, 0, 0, 0], trick: [] as Play[], lead: 0, taken: null as number | null, tricks, scored: undefined as Scored | undefined, history };
    const reel = tableReel("skullking", cast, view, { scores: before, hand: { cards: [], bid: bids[0], playable: [] } as object | null });
    const scores = before.map((sum, seat) => sum + points[seat]);
    return last ? reel.end([0], "가장 많은 점수를 얻었어요.", { scores, view: { scored } }).shots : reel.then(0, { stage: "scored", scores, view: { scored } }).shots;
  } };
}

/** A new card or fight only needs a line here. How it looks is decided by the game itself. */
export const effects: Effect[] = [
  trick("등장", "해적", [PIRATE]),
  trick("등장", "인어", [MERMAID]),
  trick("등장", "스컬킹", [KING]),
  trick("등장", "티그리스 (해적)", [[TIGRESS, "pirate"]]),
  trick("등장", "티그리스 (백기)", [[TIGRESS, "escape"]]),
  trick("등장", "백기", [FLAG]),
  trick("등장", "보물", [LOOT]),
  trick("등장", "크라켄", [KRAKEN]),
  trick("등장", "흰 고래", [WHALE]),
  trick("대결", "해적이 인어를 잡음", [MERMAID, PIRATE], { winner: 1, bonus: [{ card: MERMAID, points: 20 }] }),
  trick("대결", "스컬킹이 해적을 잡음", [PIRATE, KING], { winner: 1, bonus: [{ card: PIRATE, points: 30 }] }),
  trick("대결", "스컬킹이 해적 둘을 잡음", [PIRATE, PIRATE_2, KING], { winner: 2, bonus: [{ card: PIRATE, points: 30 }, { card: PIRATE_2, points: 30 }] }),
  trick("대결", "인어가 스컬킹을 잡음", [KING, MERMAID], { winner: 1, bonus: [{ card: KING, points: 40 }] }),
  trick("대결", "해적, 스컬킹, 인어가 모두 나옴", [PIRATE, KING, MERMAID], { winner: 2, bonus: [{ card: KING, points: 40 }] }),
  trick("판", "숫자로 이김", [red(5), red(9), blue(13), red(12)], { winner: 3 }),
  trick("판", "검은 14로 이기고 보너스", [yellow(14), yellow(6), black(14), yellow(2)], { winner: 2, bonus: [{ card: yellow(14), points: 10 }, { card: black(14), points: 20 }] }),
  trick("판", "크라켄이 판을 삼킴", [red(5), PIRATE, KRAKEN, red(12)], { winner: null }),
  trick("판", "흰 고래가 캐릭터를 쓸어 감", [red(5), PIRATE, WHALE, red(12)], { winner: 3 }),
  score("예측 적중", true),
  score("예측 빗나감", false),
  score("마지막 라운드와 결과", true, true),
];
