import { scoreOf } from "@/features/perabel/games/skullking/skull-sound";
import type { Play } from "@/features/perabel/games/skullking/skull-show";
import type { Score } from "@/features/perabel/games/skullking/sound/scores";

/** What happens, and when, in milliseconds. A card is laid down and called out, `say: false` keeps the announcer quiet. */
export type Moment = { at: number; play?: Score; step?: number; x?: number; card?: number; as?: Play["as"]; say?: boolean; volume?: number; calm?: boolean; mono?: boolean; stop?: boolean };
export type Scenario = { id: string; name: string; /** How long it takes until the last of it is over. */ ms: number; moments: Moment[] };

const KING = 69, KRAKEN = 72, WHALE = 73, MERMAID = 67, PIRATE = 61, TIGRESS = 66, FLAG = 56, LOOT = 70;
const many = (count: number, beat: number, one: (i: number) => Omit<Moment, "at">, from = 0): Moment[] => Array.from({ length: count }, (_, i) => ({ at: from + i * beat, ...one(i) }));
/** Any suit and number, always in the same order. */
const number = (i: number) => (i * 23 + 5) % 56, side = (i: number) => [-3, 0, 3, 0][i % 4];
const scene = (id: string, name: string, moments: Moment[], tail = 2500): Scenario => ({ id, name, moments, ms: Math.max(...moments.map(({ at }) => at)) + tail });

/** One trick as it is usually played: picked, laid down by four, won and taken. */
const trick = (from: number, cards: [card: number, as?: Play["as"]][], after: Score[] = ["won", "gather"]): Moment[] => [
  { at: from, play: "turn" }, { at: from + 500, play: "pick" }, ...cards.map(([card, as], i) => ({ at: from + 900 + i * 1100, card, as, x: side(i) })), ...after.map((play, i) => ({ at: from + 900 + cards.length * 1100 + 900 + i * 900, play })),
];

/** The situations in which the sounds have to hold together. The bench plays them, and they are what the whole mix is measured with. */
export const scenarios: Scenario[] = [
  scene("hundred", "숫자 카드 100장", many(100, 620, (i) => ({ card: number(i), x: side(i), say: false }))),
  scene("hover", "카드 위를 빠르게 50번", many(50, 60, () => ({ play: "hover" })), 600),
  scene("quick", "카드 연속 제출", many(12, 260, (i) => ({ card: number(i), x: side(i) }))),
  scene("specials", "특수 카드 전부", ([[PIRATE], [PIRATE + 1], [PIRATE + 2], [PIRATE + 3], [PIRATE + 4], [MERMAID], [KING], [FLAG], [LOOT], [TIGRESS, "pirate"], [TIGRESS, "escape"], [KRAKEN], [WHALE]] as [number, Play["as"]?][]).map(([card, as], i) => ({ at: i * 2900, card, as })), 3200),
  scene("fights", "연속 전투", [...many(3, 620, () => ({ play: "net" as const })), ...many(3, 620, () => ({ play: "claw" as const }), 2400), { at: 4260, play: "clawEnd" }, { at: 5600, play: "swirl" }, { at: 7200, play: "siren" }], 3000),
  scene("beasts", "크라켄과 흰 고래", [{ at: 0, card: KRAKEN }, { at: 1900, card: WHALE }, { at: 1950, play: "rivalWhale" }, { at: 5200, card: KRAKEN }, { at: 5250, play: "rivalKraken" }, { at: 7600, play: "swallow" }], 3000),
  scene("bonuses", "보너스 여러 개", [{ at: 0, play: "won" }, { at: 0, play: "wonKing" }, ...many(6, 260, (i) => ({ play: "bonus" as const, step: i }), 900), { at: 2900, play: "gather" }, { at: 3120, play: "purse" }]),
  scene("points", "8명 점수 계산", [{ at: 0, play: "slide" }, ...many(10, 420, (i) => ({ play: "count" as const, step: i }), 600), { at: 1860, play: "bonus" }, { at: 3120, play: "bonus" }, { at: 4800, play: "hit" }, { at: 4800, play: "pactPaid" }, { at: 6300, play: "total" }, { at: 7250, play: "climb" }]),
  scene("misses", "예측 실패 반복", many(6, 1500, () => ({ play: "miss" }))),
  scene("end", "최종 순위와 우승", [{ at: 0, play: "final" }, ...many(5, 260, (i) => ({ play: "rank" as const, step: i }), 4800), { at: 7300, play: "podium", step: 0 }, { at: 8400, play: "podium", step: 1 }, { at: 9900, play: "crown", step: 1 }], 3000),
  scene("voice", "음성과 효과음 겹침", [{ at: 0, card: KING }, { at: 500, card: 12 }, { at: 1900, card: PIRATE }, { at: 2300, card: MERMAID }, { at: 2380, play: "swirl" }, ...many(6, 380, (i) => ({ card: number(i) }), 4200)]),
  scene("volume", "재생 중 음량 변경과 음소거", [{ at: 0, card: WHALE }, { at: 700, volume: 0 }, { at: 1200, volume: 100 }, { at: 1800, volume: 20 }, { at: 2400, volume: 60 }, { at: 2600, card: KING }, { at: 3800, volume: 0 }, { at: 4300, volume: 60 }]),
  scene("calm", "편안한 사운드", [{ at: 0, calm: true }, ...trick(1200, [[3], [20], [PIRATE], [KING]], ["won", "wonKing", "gather"])]),
  scene("leave", "연출 중 나갔다 돌아오기", [{ at: 0, card: KING }, { at: 900, stop: true }, { at: 1900, card: KRAKEN }, { at: 2600, stop: true }, { at: 3400, card: 8 }]),
  scene("phone", "휴대폰 스피커처럼 모노로", [{ at: 0, mono: true }, ...trick(100, [[41 + 7], [5], [MERMAID], [KING]], ["won", "wonMermaid", "gather"]), { at: 8600, mono: false }], 600),
];
/** What is heard of a moment, by name. */
export const heardOf = ({ play, card, as }: Moment): Score | undefined => play ?? (card === undefined ? undefined : scoreOf({ card, as }));
