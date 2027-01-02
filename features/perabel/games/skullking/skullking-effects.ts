import dynamic from "next/dynamic";
import { tableReel, type Effect, type EffectTools } from "@/features/perabel/effects/effect";
import { ROUND_MS, START_MS } from "@/features/perabel/games/skullking/effects/timings";
import { forceTier } from "@/features/perabel/games/skullking/effects/core/level";
import { meter } from "@/features/perabel/games/skullking/effects/meter";
import { dealBeat } from "@/features/perabel/games/skullking/skull-show";
import type { Score } from "@/features/perabel/games/skullking/skull-sound";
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

/** The beginning of a round: the cards are dealt, everybody bids, and once all have done so the wax breaks. */
function begin(name: string, round: number, players = 4): Effect {
  return { group: "라운드", name, players, shots(cast) {
    const none = cast.players.map(() => 0), closed = cast.players.map(() => null as number | null), bids = cast.players.map((_, i) => (i * 2 + 1) % Math.min(4, round + 1)), own = [...HAND, KING, red(9), blue(2), MERMAID, FLAG, yellow(5)].slice(0, round);
    const reel = tableReel("skullking", cast, { round: 0, rounds: 10, cards: 0, bids: closed, won: none, bonus: none, counts: none, trick: [] as Play[], lead: 1, taken: null as number | null, tricks: cast.players.map((): WonTrick[] => []), history: [] }, { stage: "deal", hand: { cards: [] as number[], bid: null as number | null, playable: [] as number[] } });
    const lead = (round === 1 ? START_MS : ROUND_MS) + round * dealBeat(round) + 1500, seats = cast.players.map((_, i) => i);
    reel.then(lead, { stage: "bid", turn: seats, view: { round, cards: round, counts: cast.players.map(() => round) }, hand: { cards: own, bid: null, playable: [] } });
    // The viewer bids last, so that the wax of the others is seen closed.
    for (const seat of seats) reel.then(seat === players - 1 ? 1100 : 520, { turn: [...seats.slice(seat + 2), 0].filter((other) => seat < players - 1 || other !== 0), ...(seat === players - 1 ? { hand: { cards: own, bid: bids[0], playable: [] } } : {}) });
    return reel.then(0, { stage: "play", turn: [1], view: { bids } }).shots;
  } };
}

/** The points of a round: the viewer and one other player were right, the others were not. */
function score(name: string, hit: boolean, last = false, { zero, tie, players = 4 }: { /** The viewer bid that they would win nothing. */ zero?: boolean; /** Two players end with as many points. */ tie?: boolean; players?: number } = {}): Effect {
  return { group: last ? "게임 끝" : "라운드", name, players, rest: last ? 11_000 : 7500, shots(cast) {
    const full: WonTrick[][] = [[{ card: black(14), bonus: [{ card: black(14), points: 20 }] }, { card: PIRATE, bonus: [{ card: MERMAID, points: 20 }] }], [{ card: yellow(13), bonus: [] }], [{ card: KING, bonus: [] }, { card: black(9), bonus: [] }], []];
    const tricks = cast.players.map((_, seat) => zero && !seat ? [] : full[seat] ?? []), won = tricks.map(({ length }) => length), bids = won.map((count, seat) => seat ? [1, 0, 1, 0, 2, 0, 1][seat - 1] : hit ? count : count + 1);
    const points = bids.map((bid, seat) => bid !== won[seat] ? bid ? -10 * Math.abs(bid - won[seat]) : -50 : bid ? 20 * bid + (seat ? 0 : 40) : 50), scores = cast.players.map((_, seat) => seat ? tie && seat === 1 ? 200 : [130, 110, 90, 70, 60, 40, 20][seat - 1] : 200), before = scores.map((sum, seat) => sum - points[seat]);
    const scored: Scored = { round: last ? 10 : 5, cards: 5, seats: bids.map((bid, seat) => ({ bid, won: won[seat], points: points[seat], extra: 0, tricks: tricks[seat] })) };
    // How often each bid was right is told beside the final places.
    const history = Array.from({ length: last ? 10 : 5 }, (_, round) => cast.players.map((_, seat) => ({ bid: 1, won: Number(round < 8 - seat), points: 0 })));
    const none = cast.players.map(() => 0), view = { round: last ? 10 : 5, rounds: 10, cards: 5, bids, won, bonus: none, counts: none, trick: [] as Play[], lead: 0, taken: null as number | null, tricks, scored: undefined as Scored | undefined, history };
    const reel = tableReel("skullking", cast, view, { scores: before, hand: { cards: [], bid: bids[0], playable: [] } as object | null });
    return last ? reel.end(tie ? [0, 1] : [0], "가장 많은 점수를 얻었어요.", { scores, view: { scored } }).shots : reel.then(0, { stage: "scored", scores, view: { scored } }).shots;
  } };
}
/** A loot card that somebody else takes, and what becomes of the bond at the end of the round. */
function bond(name: string, kept: boolean): Effect {
  return { group: "동맹", name, players: 4, rest: 7500, shots(cast) {
    const plays: Play[] = [{ seat: 1, card: red(5) }, { seat: 2, card: LOOT }, { seat: 3, card: red(2) }, { seat: 0, card: PIRATE }], none = [0, 0, 0, 0], tricks: WonTrick[][] = [[{ card: PIRATE, bonus: [] }], [], [], []], bids = [1, 1, kept ? 0 : 1, 0], won = [1, 0, 0, 0], points = [20, -10, kept ? 10 : -10, 10].map((sum, seat) => sum + (kept && seat % 2 === 0 ? 20 : 0));
    const reel = tableReel("skullking", cast, { round: 1, rounds: 10, cards: 1, bids, won: none, bonus: none, counts: none, trick: plays.slice(0, 3), lead: 1, taken: null as number | null, tricks: none.map((): WonTrick[] => []), scored: undefined as Scored | undefined, history: [] as Scored["seats"][] }, { scores: [0, 0, 0, 0], hand: { cards: [PIRATE], bid: 1, playable: [PIRATE] } as object | null, turn: [0] });
    reel.then(1500, { view: { trick: plays }, hand: { cards: [], bid: 1, playable: [] }, turn: [] }).then(6200, { stage: "taken", view: { taken: 0, won, tricks } });
    return reel.then(0, { stage: "scored", scores: points, view: { trick: [], scored: { round: 1, cards: 1, seats: bids.map((bid, seat) => ({ bid, won: won[seat], points: points[seat], extra: kept && seat % 2 === 0 ? 20 : 0, tricks: tricks[seat] })) } } }).shots;
  } };
}

/** A new card or fight only needs a line here. How it looks is decided by the game itself. */
export const effects: Effect[] = [
  begin("게임 시작과 첫 입찰", 1),
  begin("라운드 시작, 셔플, 입찰", 5),
  begin("8장 라운드, 8명", 8, 8),
  ...([["빨강 7", red(7)], ["파랑 7", blue(7)], ["노랑 7", yellow(7)], ["검정 7", black(7)], ["빨강 14", red(14)], ["파랑 14", blue(14)], ["노랑 14", yellow(14)], ["검정 14", black(14)]] as const).map(([name, card]) => trick("숫자", name, [card])),
  trick("등장", "해적: 닻", [PIRATE]),
  trick("등장", "해적: 검", [PIRATE + 1]),
  trick("등장", "해적: 화약", [PIRATE + 2]),
  trick("등장", "해적: 저주", [PIRATE + 3]),
  trick("등장", "해적: 쌍검", [PIRATE + 4]),
  trick("등장", "인어 (산호빛)", [MERMAID]),
  trick("등장", "인어 (보랏빛)", [MERMAID + 1]),
  trick("등장", "스컬킹", [KING]),
  trick("등장", "티그리스 (해적)", [[TIGRESS, "pirate"]]),
  trick("등장", "티그리스 (백기)", [[TIGRESS, "escape"]]),
  trick("등장", "백기", [FLAG]),
  trick("등장", "보물", [LOOT]),
  trick("등장", "크라켄", [KRAKEN]),
  trick("등장", "흰 고래", [WHALE]),
  trick("대결", "해적이 인어를 잡음", [MERMAID, PIRATE], { winner: 1, bonus: [{ card: MERMAID, points: 20 }] }),
  trick("대결", "해적이 인어 둘을 잡음", [MERMAID, MERMAID + 1, PIRATE + 1], { winner: 2, bonus: [{ card: MERMAID, points: 20 }, { card: MERMAID + 1, points: 20 }] }),
  trick("대결", "스컬킹이 해적을 잡음", [PIRATE, KING], { winner: 1, bonus: [{ card: PIRATE, points: 30 }] }),
  trick("대결", "스컬킹이 해적 셋을 잡음", [PIRATE, PIRATE_2, PIRATE + 2, KING], { winner: 3, bonus: [{ card: PIRATE, points: 30 }, { card: PIRATE_2, points: 30 }, { card: PIRATE + 2, points: 30 }] }),
  trick("대결", "인어가 스컬킹을 잡음", [KING, MERMAID], { winner: 1, bonus: [{ card: KING, points: 40 }] }),
  ...([["해적 → 스컬킹 → 인어", [PIRATE, KING, MERMAID]], ["해적 → 인어 → 스컬킹", [PIRATE, MERMAID, KING]], ["스컬킹 → 해적 → 인어", [KING, PIRATE, MERMAID]], ["스컬킹 → 인어 → 해적", [KING, MERMAID, PIRATE]], ["인어 → 해적 → 스컬킹", [MERMAID, PIRATE, KING]], ["인어 → 스컬킹 → 해적", [MERMAID, KING, PIRATE]]] as const).map(([name, cards]) => trick("삼자 대결", name, [...cards], { winner: cards.findIndex((card) => card === MERMAID), bonus: [{ card: KING, points: 40 }] })),
  trick("바다 생물", "크라켄이 판을 삼킴", [red(5), PIRATE, KRAKEN, red(12)], { winner: null }),
  trick("바다 생물", "흰 고래가 캐릭터를 무효화", [PIRATE, MERMAID, KING, black(9), red(5), WHALE], { winner: 3 }),
  trick("바다 생물", "크라켄 다음 흰 고래", [red(5), KRAKEN, WHALE, red(12)], { winner: 3 }),
  trick("바다 생물", "흰 고래 다음 크라켄", [red(5), WHALE, KRAKEN, red(12)], { winner: null }),
  trick("트릭 승리", "숫자로 이김", [red(5), red(9), blue(13), red(12)], { winner: 3 }),
  trick("트릭 승리", "검정이 선두를 빼앗음", [red(9), red(12), black(3), red(2)], { winner: 2 }),
  trick("트릭 승리", "검정 14로 이기고 보너스", [yellow(14), yellow(6), black(14), yellow(2)], { winner: 2, bonus: [{ card: yellow(14), points: 10 }, { card: black(14), points: 20 }] }),
  trick("트릭 승리", "해적으로 이김", [red(5), PIRATE + 1, red(12), blue(3)], { winner: 1 }),
  trick("트릭 승리", "인어로 이김", [red(5), MERMAID, red(12), blue(3)], { winner: 1 }),
  trick("트릭 승리", "스컬킹으로 이김", [red(5), KING, red(12), blue(3)], { winner: 1 }),
  trick("트릭 승리", "백기만 나온 판", [FLAG, FLAG + 1, FLAG + 2, FLAG + 3], { winner: 0 }),
  trick("트릭 승리", "8명", [red(5), red(9), FLAG, PIRATE, MERMAID, blue(3), red(13), KING], { winner: 4, bonus: [{ card: KING, points: 40 }] }),
  bond("보물 동맹 성공", true),
  bond("보물 동맹 실패", false),
  score("예측 적중", true),
  score("0승 예측 적중", true, false, { zero: true }),
  score("예측 빗나감", false),
  score("최종 승리", true, true),
  score("공동 승리", true, true, { tie: true }),
  score("최종 승리, 8명", true, true, { players: 8 }),
];

/** What the sounds are called on the bench. */
export const SOUND_NAMES: Record<Score, string> = {
  hover: "카드 위에 올림", pick: "카드 고름", unpick: "카드 내려놓음", press: "버튼", bidPick: "예상 숫자 누름", bidSet: "예상 확정", turn: "내 차례", hurry: "시간이 얼마 안 남음", bonus: "보너스", purse: "보너스 모음", count: "점수 한 장", total: "점수 합계", slide: "점수 카드 펼침", rank: "순위 호명", podium: "3위와 2위", crown: "1위",
  red: "빨강 숫자", blue: "파랑 숫자", yellow: "노랑 숫자", black: "검정 숫자", fourteen: "숫자 14", anchor: "닻의 해적", sword: "칼의 해적", powder: "화약의 해적", twin: "쌍검의 해적", curse: "저주의 해적", mermaid: "인어", king: "스컬킹", flag: "백기", loot: "보물", kraken: "크라켄", whale: "흰 고래",
  tigressPirate: "티그리스, 해적", tigressFlag: "티그리스, 백기", net: "해적이 인어를 잡음", claw: "스컬킹의 손톱", clawEnd: "스컬킹의 마지막 일격", swirl: "인어의 소용돌이", siren: "인어의 노래", swallow: "크라켄이 삼킴", washed: "흰 고래가 무효화", rivalWhale: "흰 고래가 크라켄을 밀어냄", rivalKraken: "크라켄이 흰 고래를 잡음", cut: "검정이 선두를 빼앗음",
  start: "게임 시작", shuffle: "셔플", dealt: "카드 도착", round: "라운드 시작", seal: "입찰 봉인", unseal: "입찰 공개", won: "트릭 승리", wonPirate: "해적 승리", wonMermaid: "인어 승리", wonKing: "스컬킹 승리", wonFlag: "백기 승리", lost: "아무도 못 가져감", gather: "트릭 회수",
  miss: "예측 빗나감", hit: "예측 적중", zero: "0승 적중", pact: "동맹 체결", pactPaid: "동맹 성공", pactLost: "동맹 실패", climb: "순위 이동", final: "최종 승리",
};
export const tools: EffectTools = {
  seeded: true, measure: meter.want, read: meter.read, force: (level) => forceTier(level === "most" ? "ultra" : level),
  Bench: dynamic(() => import("@/features/perabel/games/skullking/sound/sound-bench").then(({ SoundBench }) => SoundBench)),
};
