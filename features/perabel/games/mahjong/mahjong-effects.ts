import { tableReel, type Cast, type Effect, type EffectTools } from "@/features/perabel/effects/effect";
import { meter } from "@/features/perabel/games/mahjong/effects/engine/meter";
import { hearAlone, scoreNames, type MahjongScore } from "@/features/perabel/games/mahjong/mahjong-sound";
import type { Meld, Result } from "@/features/perabel/games/mahjong/mahjong-types";
import { YAKU } from "@/features/perabel/games/mahjong/yaku";

/** Kinds of tiles: characters, circles and sticks from 1 to 9, then the winds and the dragons. */
const man = (n: number) => n - 1, pin = (n: number) => n + 8, sou = (n: number) => n + 17;
const [EAST, SOUTH, WEST, NORTH, WHITE, GREEN, RED] = [27, 28, 29, 30, 31, 32, 33];
const three = (kind: number) => [kind, kind, kind], run = (kind: number) => [kind, kind + 1, kind + 2];
/** Gives every tile of a hand a number of its own. The red fives are the first ones, so the last copies are taken before them. */
function tilesOf(kinds: number[], used = new Map<number, number>()) {
  return kinds.map((kind) => { const copy = 3 - (used.get(kind) ?? 0); used.set(kind, 4 - copy); return kind * 4 + copy; });
}
type Discard = { tile: number; drawn: boolean; riichi?: boolean; called?: boolean };
type Seat = { discards: Discard[]; melds: Meld[]; riichi: boolean; count: number };
const thrown = (kinds: number[]) => kinds.map((kind): Discard => ({ tile: kind * 4, drawn: false }));
/** What was thrown before. These are the first copies, which no hand below uses. */
const RIVERS = [[NORTH, man(9), pin(1), sou(9)], [WEST, man(1), pin(9)], [NORTH + 1, pin(2), man(8)], [SOUTH, sou(1), man(2)]];
const HAND = [...run(man(3)), ...run(pin(4)), ...run(sou(5)), pin(7), pin(7), sou(2), sou(3)];
const handOf = (tiles: number[], drawn: number | null = null) => ({ tiles, drawn, waits: [] as number[], furiten: false, can: { discard: drawn === null ? tiles : [...tiles, drawn] } });
function table(cast: Cast, kinds = HAND) {
  const seats = RIVERS.map((river): Seat => ({ discards: thrown(river), melds: [], riichi: false, count: 13 }));
  const view = { wind: 0, dealer: 0, honba: 0, sticks: 0, left: 42, indicators: [pin(3) * 4 + 1], turn: 0, last: null as { seat: number; tile: number } | null, seats, result: null as Result | null };
  return tableReel("mahjong", cast, view, { stage: "turn", turn: [0], scores: [25000, 25000, 25000, 25000], hand: handOf(tilesOf(kinds)) as ReturnType<typeof handOf> | null });
}
const changed = (seats: Seat[], at: number, change: Partial<Seat>) => seats.map((seat, i) => i === at ? { ...seat, ...change } : seat);

type Won = { name: string; /** All fourteen tiles, the last one being the one that won. */ kinds: number[]; quads?: number[]; yaku: [name: string, han: number][]; fu?: number; points: number; yakuman?: number; ron?: boolean; /** The indicators on the table, and those below them. */ dora?: number[]; ura?: number[]; /** Not hidden kans but called sets. */ melds?: [Meld["type"], number[]][] };
/** The viewer wins a hand, with their own tile or with one that the next player throws. */
function win(group: string, { name, kinds, quads = [], yaku, fu = 30, points, yakuman = 0, ron = false, dora, ura = [], melds: called = [] }: Won): Effect {
  return { group, name, players: 4, shots(cast) {
    const used = new Map<number, number>(), melds = quads.map((kind): Meld => ({ type: "ankan", tiles: [0, 1, 2, 3].map((copy) => kind * 4 + copy), from: 0 }));
    for (const [type, kinds] of called) { const own = tilesOf(kinds, used); melds.push({ type, tiles: own, from: type === "ankan" ? 0 : 3, called: own[0] }); }
    const all = tilesOf(kinds, used).map((tile) => tile === 55 && yaku.some(([name]) => name === "red") ? 52 : tile), tiles = all.slice(0, -1), tile = all.at(-1)!, han = yaku.reduce((sum, [, each]) => sum + each, 0), from = ron ? 1 : 0;
    const reel = table(cast); if (dora) { reel.shots[0].game = { ...reel.shots[0].game, view: { ...(reel.shots[0].game as { view: object }).view, indicators: dora } } as typeof reel.shots[0]["game"]; reel.view.indicators = dora; } const seats = changed(reel.view.seats, 0, { melds, count: tiles.length, discards: [] }).map((seat, i) => i === 1 && ron ? { ...seat, discards: [...seat.discards, { tile, drawn: false }] } : seat);
    // The hand of this show lies there from the beginning.
    const first = reel.shots[0].game as { hand: unknown; view: object };
    reel.shots[0].game = { ...reel.shots[0].game, ...{ hand: handOf(tiles), view: { ...first.view, seats: changed(seats, 1, { discards: reel.view.seats[1].discards }) } } } as typeof reel.shots[0]["game"];
    reel.then(900, { hand: handOf(tiles, ron ? null : tile), view: { seats, last: ron ? { seat: 1, tile } : null } });
    const gains = ron ? [points, -points, 0, 0] : [points, -points / 3, -points / 3, -points / 3].map((gain) => Math.round(gain / 100) * 100);
    const result: Result = { type: "win", gains, ura, tenpai: [], wins: [{ seat: 0, from, tile, tiles, melds, points, score: { yaku: yaku.map(([name, han]) => ({ name, han })), han, fu, yakuman, base: yakuman ? 8000 * yakuman : 2000 } }] };
    return reel.then(0, { stage: "roundEnd", turn: [], scores: gains.map((gain) => 25000 + gain), view: { result } }).shots;
  } };
}
const great = (name: string, yaku: string, kinds: number[], quads?: number[]) => win("역만", { name, kinds, quads, yaku: [[yaku, 13]], yakuman: 1, points: 48000 });
const PLAIN = [...run(man(2)), ...run(pin(4)), ...run(sou(3)), ...run(sou(6)), pin(8), pin(8)];

/** Somebody throws a tile and the viewer calls it. */
function call(name: string, type: "chi" | "pon" | "kan", own: number[], kind: number): Effect {
  return { group: "진행", name, players: 4, shots(cast) {
    const rest = [...run(man(3)), ...run(pin(4)), ...run(sou(5)), WHITE, WHITE].slice(0, 13 - own.length), reel = table(cast, [...own, ...rest]), { seats } = reel.view;
    const tile = kind * 4, hand = tilesOf([...own, ...rest]), count = 13 - own.length, river = (called?: boolean): Partial<Seat> => ({ discards: [...seats[3].discards, { tile, drawn: false, called }] });
    return reel.then(1500, { stage: "call", turn: [], view: { seats: changed(seats, 3, river()), last: { seat: 3, tile } } })
      .then(0, { stage: "turn", turn: [0], hand: handOf(hand.slice(own.length)), view: { last: null, seats: changed(changed(seats, 3, river(true)), 0, { count, melds: [{ type, tiles: [...hand.slice(0, own.length), tile].sort((a, b) => a - b), from: 3, called: tile }] }) } }).shots;
  } };
}
/** A new hand is dealt after the last one. */
function start(name: string, before: object, after: object): Effect {
  return { group: "대국 시작", name, players: 4, shots(cast) {
    const reel = table(cast), fresh = reel.view.seats.map((seat) => ({ ...seat, discards: [] as Discard[] }));
    return reel.then(50, { stage: "roundEnd", turn: [], view: before }).then(0, { stage: "turn", turn: [0], hand: handOf(tilesOf([man(1), man(4), man(7), pin(2), pin(3), pin(6), pin(9), sou(1), sou(5), sou(8), EAST, SOUTH, WHITE])), view: { left: 69, seats: fresh, indicators: [sou(6) * 4 + 1], ...after } }).shots;
  } };
}
/** A kan that the viewer declares in the own turn. */
function quad(name: string, type: "ankan" | "kakan"): Effect {
  return { group: "진행", name, players: 4, shots(cast) {
    const quad = [0, 1, 2, 3].map((copy) => RED * 4 + copy), rest = tilesOf([...run(man(3)), ...run(pin(4)), ...run(sou(5)), WHITE]), added = type === "kakan", reel = table(cast), before = changed(reel.view.seats, 0, added ? { count: 10, melds: [{ type: "pon", tiles: quad.slice(0, 3), from: 2, called: quad[0] }] } : {});
    const first = reel.shots[0].game as { view: object };
    reel.shots[0].game = { ...reel.shots[0].game, hand: handOf(added ? rest : [...rest, ...quad.slice(0, 3)]), view: { ...first.view, seats: before } } as typeof reel.shots[0]["game"];
    reel.then(600, { hand: handOf(added ? rest : [...rest, ...quad.slice(0, 3)], quad[3]), view: { seats: before, left: 41 } });
    const seats = changed(before, 0, { count: 10, melds: [{ type, tiles: quad, from: added ? 2 : 0, called: quad[3] }] }), indicators = [...reel.view.indicators, sou(8) * 4 + 1];
    // Somebody could still take the fourth tile, so the server waits before it turns the next indicator.
    if (added) reel.then(700, { stage: "call", turn: [], hand: handOf(rest), view: { seats, last: { seat: 0, tile: quad[3] } } });
    return reel.then(0, { stage: "turn", turn: [0], hand: handOf(rest, man(9) * 4 + 1), view: { seats, indicators, last: null, left: 40 } }).shots;
  } };
}
/** One or more players declare riichi one after the other. */
function declare(name: string, who: number[], fresh = false): Effect {
  return { group: "진행", name, players: 4, shots(cast) {
    const reel = table(cast), scores = [25000, 25000, 25000, 25000];
    if (fresh) { const clean = reel.view.seats.map((seat) => ({ ...seat, discards: [] as Discard[] })), first = reel.shots[0].game as { view: object }; reel.view.seats = clean; reel.shots[0].game = { ...reel.shots[0].game, view: { ...first.view, seats: clean } } as typeof reel.shots[0]["game"]; }
    who.forEach((seat, i) => {
      const tile = [GREEN, sou(8), man(7), pin(8)][i] * 4, discards = [...reel.view.seats[seat].discards, { tile, drawn: false, riichi: true }];
      reel.then(i ? 1500 : 700, { stage: "riichi", turn: [], view: { turn: seat, seats: changed(reel.view.seats, seat, { discards }), last: { seat, tile } } });
      scores[seat] -= 1000;
      reel.then(700, { stage: "turn", scores: [...scores], turn: [(seat + 1) % 4], view: { turn: (seat + 1) % 4, sticks: i + 1, last: null, seats: changed(reel.view.seats, seat, { riichi: true }) } });
    });
    reel.shots.at(-1)!.wait = 0;
    return reel.shots;
  } };
}
/** The viewer's own hand, or the wall, comes to a point that is worth a look. */
function moment(name: string, before: { left?: number }, hand: Partial<ReturnType<typeof handOf>>, after: { left?: number } = {}): Effect {
  return { group: "진행", name, players: 4, shots(cast) {
    const reel = table(cast), tiles = tilesOf(HAND), first = reel.shots[0].game as { view: object };
    reel.shots[0].game = { ...reel.shots[0].game, view: { ...first.view, ...before } } as typeof reel.shots[0]["game"];
    return reel.then(0, { hand: { ...handOf(tiles), ...hand }, view: { ...before, ...after } }).shots;
  } };
}
/** One hand for every yaku, so that each of their shows can be seen by itself. */
const YAKU_HANDS: [name: string, yaku: string, han: number, kinds: number[], more?: Partial<Won>][] = [
  ["리치 역", "riichi", 1, PLAIN], ["더블 리치 역", "doubleRiichi", 2, PLAIN], ["일발", "ippatsu", 1, PLAIN, { ron: true }], ["멘젠쯔모", "tsumo", 1, PLAIN], ["탕야오", "tanyao", 1, PLAIN], ["핑후", "pinfu", 1, PLAIN],
  ["이페코", "iipeikou", 1, [...run(man(3)), ...run(man(3)), ...run(pin(5)), ...run(sou(6)), sou(2), sou(2)]], ["량페코", "ryanpeikou", 3, [...run(man(3)), ...run(man(3)), ...run(pin(5)), ...run(pin(5)), sou(2), sou(2)]],
  ["역패 백", "haku", 1, [...three(WHITE), ...run(man(2)), ...run(pin(4)), ...run(sou(6)), pin(8), pin(8)]], ["역패 발", "hatsu", 1, [...three(GREEN), ...run(man(2)), ...run(pin(4)), ...run(sou(6)), pin(8), pin(8)]], ["역패 중", "chun", 1, [...three(RED), ...run(man(2)), ...run(pin(4)), ...run(sou(6)), pin(8), pin(8)]],
  ["자풍", "seatWind", 1, [...three(EAST), ...run(man(2)), ...run(pin(4)), ...run(sou(6)), pin(8), pin(8)]], ["장풍", "roundWind", 1, [...three(EAST), ...run(man(2)), ...run(pin(4)), ...run(sou(6)), pin(8), pin(8)]],
  ["삼색동순", "sanshoku", 2, [...run(man(3)), ...run(pin(3)), ...run(sou(3)), ...run(sou(6)), pin(8), pin(8)]], ["삼색동각", "sanshokuDoukou", 2, [...three(man(5)), ...three(pin(5)), ...three(sou(5)), ...run(sou(7)), pin(8), pin(8)]], ["일기통관", "ittsu", 2, [...run(man(1)), ...run(man(4)), ...run(man(7)), ...run(sou(6)), pin(8), pin(8)]],
  ["치또이쯔", "chiitoitsu", 2, [man(2), man(5), pin(1), pin(7), sou(3), EAST, RED].flatMap((kind) => [kind, kind])], ["또이또이", "toitoi", 2, [...three(man(2)), ...three(pin(5)), ...three(sou(7)), ...three(sou(3)), pin(8), pin(8)]], ["산안커", "sanankou", 2, [...three(man(2)), ...three(pin(5)), ...three(sou(7)), ...run(sou(2)), pin(8), pin(8)]],
  ["산깡쯔", "sankantsu", 2, [...run(sou(2)), pin(8), pin(8)], { quads: [man(2), pin(5), sou(7)] }], ["찬타", "chanta", 2, [...run(man(1)), ...run(pin(7)), ...run(sou(1)), ...three(EAST), pin(9), pin(9)]], ["준찬타", "junchan", 3, [...run(man(1)), ...run(pin(7)), ...run(sou(1)), ...run(sou(7)), pin(9), pin(9)]],
  ["혼노두", "honroutou", 2, [...three(man(1)), ...three(pin(9)), ...three(sou(1)), ...three(EAST), RED, RED]], ["혼일색", "honitsu", 3, [...run(pin(1)), ...run(pin(4)), ...run(pin(6)), ...three(EAST), RED, RED]], ["청일색", "chinitsu", 6, [...run(pin(1)), ...run(pin(2)), ...run(pin(4)), ...run(pin(7)), pin(9), pin(9)]],
  ["소삼원", "shousangen", 2, [...three(WHITE), ...three(GREEN), ...run(man(2)), ...run(pin(4)), RED, RED]], ["영상개화", "rinshan", 1, [...run(pin(4)), ...run(sou(2)), ...run(sou(6)), pin(8), pin(8)], { quads: [man(3)] }], ["창깡", "chankan", 1, PLAIN, { ron: true }], ["해저로월", "haitei", 1, PLAIN], ["하저로어", "houtei", 1, PLAIN, { ron: true }],
  ["도라", "dora", 3, [...three(man(4)), ...run(pin(4)), ...run(sou(3)), ...run(sou(6)), pin(8), pin(8)], { dora: [man(3) * 4 + 1] }], ["적도라", "red", 1, PLAIN], ["뒷도라", "ura", 2, PLAIN, { ura: [pin(7) * 4 + 1, man(9) * 4 + 1] }],
];
const points = (han: number) => han >= 11 ? 24000 : han >= 8 ? 16000 : han >= 6 ? 12000 : han >= 5 ? 8000 : [1500, 2900, 5800, 7700][Math.max(0, han - 1)];
export const effects: Effect[] = [
  start("대국 시작", { dealer: 3 }, { dealer: 0 }), start("연장", {}, { honba: 1 }), start("친 교체", {}, { dealer: 1, turn: 1 }), start("남장 시작", { dealer: 3 }, { dealer: 0, wind: 1 }),
  { group: "진행", name: "패 가져오기", players: 4, shots(cast) { const reel = table(cast), hand = tilesOf(HAND); return reel.then(900, { view: { left: 41 }, hand: handOf(hand, sou(9) * 4 + 1) }).then(0, { turn: [1], hand: handOf(hand), view: { turn: 1, left: 40, last: { seat: 0, tile: sou(9) * 4 + 1 }, seats: changed(reel.view.seats, 0, { discards: [...reel.view.seats[0].discards, { tile: sou(9) * 4 + 1, drawn: true }] }) } }).shots; } },
  { group: "진행", name: "패 버리기", players: 4, shots(cast) {
    const reel = table(cast), { seats } = reel.view, next = (seat: number, tile: number) => ({ seats: changed(reel.view.seats, seat, { discards: [...seats[seat].discards, { tile, drawn: false }] }), last: { seat, tile }, turn: (seat + 1) % 4, left: reel.view.left - 1 });
    for (const [seat, kind] of [[1, sou(8)], [2, GREEN], [3, man(7)]]) reel.then(seat === 3 ? 0 : 900, { view: next(seat, kind * 4), turn: [(seat + 1) % 4] });
    return reel.shots;
  } },
  call("치", "chi", [sou(2), sou(3)], sou(4)),
  call("퐁", "pon", [RED, RED], RED),
  call("깡", "kan", [RED, RED, RED], RED),
  quad("안깡과 깡도라", "ankan"),
  quad("가깡과 깡도라", "kakan"),
  declare("리치", [2]), declare("내 리치", [0]), declare("연속 리치", [1, 3, 0]), declare("더블 리치", [2], true),
  moment("텐파이", {}, { waits: [sou(1), sou(4)] }),
  moment("후리텐", {}, { waits: [sou(1), sou(4)], furiten: true }),
  moment("남은 패 12장", { left: 13 }, {}, { left: 12 }),
  moment("남은 패 5장", { left: 6 }, {}, { left: 5 }),
  win("국의 끝", { name: "쯔모", kinds: PLAIN, yaku: [["riichi", 1], ["tsumo", 1], ["pinfu", 1], ["tanyao", 1]], fu: 20, points: 7800 }),
  win("국의 끝", { name: "론", kinds: PLAIN, yaku: [["riichi", 1], ["pinfu", 1], ["tanyao", 1]], points: 5800, ron: true }),
  win("점수 등급", { name: "만관", kinds: PLAIN, yaku: [["riichi", 1], ["tsumo", 1], ["pinfu", 1], ["tanyao", 1], ["red", 1]], points: 8000 }),
  win("점수 등급", { name: "하네만", kinds: [...run(man(3)), ...run(man(3)), ...run(pin(5)), ...run(pin(5)), sou(2), sou(2)], yaku: [["riichi", 1], ["ryanpeikou", 3], ["tanyao", 1], ["tsumo", 1]], points: 12000 }),
  win("점수 등급", { name: "배만", kinds: [...run(sou(1)), ...run(sou(2)), ...run(sou(4)), ...run(sou(7)), sou(9), sou(9)], yaku: [["riichi", 1], ["tsumo", 1], ["chinitsu", 6]], points: 24000 }),
  win("점수 등급", { name: "삼배만", kinds: [...run(sou(1)), ...run(sou(2)), ...run(sou(4)), ...run(sou(7)), sou(9), sou(9)], yaku: [["riichi", 1], ["tsumo", 1], ["chinitsu", 6], ["pinfu", 1], ["ura", 2]], ura: [sou(8) * 4 + 1], points: 36000 }),
  { group: "국의 끝", name: "유국", players: 4, shots(cast) {
    const other = tilesOf([...run(man(5)), ...run(pin(6)), ...three(WHITE), sou(7), sou(8), EAST, EAST]), reel = table(cast);
    const tenpai = [{ seat: 0, tiles: tilesOf(HAND), waits: [sou(1), sou(4)] }, { seat: 2, tiles: other, waits: [sou(6), sou(9)] }];
    return reel.then(0, { stage: "roundEnd", turn: [], scores: [26500, 23500, 26500, 23500], view: { left: 0, result: { type: "draw", wins: [], gains: [1500, -1500, 1500, -1500], ura: [], tenpai } } }).shots;
  } },
  great("국사무쌍", "kokushi", [man(1), man(9), pin(1), pin(9), sou(1), sou(9), EAST, SOUTH, WEST, NORTH, WHITE, GREEN, RED, RED]),
  great("대삼원", "daisangen", [...three(WHITE), ...three(GREEN), ...run(man(4)), pin(6), pin(6), RED, RED, RED]),
  great("스안커", "suuankou", [...three(man(3)), ...three(pin(6)), ...three(sou(2)), ...three(sou(8)), EAST, EAST]),
  great("스깡쯔", "suukantsu", [WEST, WEST], [man(4), pin(7), sou(3), GREEN]),
  great("소사희", "shousuushii", [...three(EAST), ...three(SOUTH), ...three(WEST), ...run(pin(3)), NORTH, NORTH]),
  great("대사희", "daisuushii", [...three(EAST), ...three(SOUTH), ...three(WEST), man(5), man(5), ...three(NORTH)]),
  great("자일색", "tsuuiisou", [...three(EAST), ...three(WEST), ...three(WHITE), ...three(RED), GREEN, GREEN]),
  great("청노두", "chinroutou", [...three(man(1)), ...three(man(9)), ...three(pin(1)), ...three(sou(9)), pin(9), pin(9)]),
  great("녹일색", "ryuuiisou", [...run(sou(2)), ...run(sou(2)), ...three(sou(6)), ...three(sou(8)), GREEN, GREEN]),
  great("구련보등", "chuuren", [...three(man(1)), ...[2, 3, 4, 5, 6, 7, 8].map(man), ...three(man(9)), man(5)]),
  great("천화", "tenhou", PLAIN),
  great("지화", "chiihou", PLAIN),
  win("역만", { name: "헤아림 역만", kinds: [...run(sou(1)), ...run(sou(2)), ...run(sou(4)), ...run(sou(7)), sou(9), sou(9)], yaku: [["riichi", 1], ["ippatsu", 1], ["tsumo", 1], ["chinitsu", 6], ["pinfu", 1], ["dora", 3]], points: 48000 }),
  { group: "국의 끝", name: "구종구패", players: 4, shots: (cast) => table(cast).then(0, { stage: "roundEnd", turn: [], view: { result: { type: "nine", wins: [], gains: [0, 0, 0, 0], ura: [], tenpai: [] } } }).shots },
  // Two players win from the same tile. Everybody is shown, one after the other.
  { group: "국의 끝", name: "더블 론", players: 4, shots(cast) {
    const reel = table(cast), used = new Map<number, number>(), one = tilesOf(PLAIN.slice(0, -1), used), other = tilesOf([...run(man(4)), ...run(pin(5)), ...run(sou(6)), ...three(WHITE), pin(8)], used), tile = pin(8) * 4, seats = changed(reel.view.seats, 1, { discards: [...reel.view.seats[1].discards, { tile, drawn: false }] });
    const won = (seat: number, tiles: number[], yaku: [string, number][], points: number) => ({ seat, from: 1, tile, tiles, melds: [], points, score: { yaku: yaku.map(([name, han]) => ({ name, han })), han: yaku.reduce((sum, [, han]) => sum + han, 0), fu: 30, yakuman: 0, base: 1000 } });
    return reel.then(800, { view: { seats, last: { seat: 1, tile } } }).then(0, { stage: "roundEnd", turn: [], scores: [30800, 17200, 27000, 25000], view: { result: { type: "win", gains: [5800, -7800, 2000, 0], ura: [], tenpai: [], wins: [won(0, one, [["pinfu", 1], ["tanyao", 1], ["riichi", 1]], 5800), won(2, other, [["haku", 1], ["red", 1]], 2000)] } } }).shots;
  } },
  { group: "국의 끝", name: "게임 끝", players: 4, shots: (cast) => table(cast).end([0], "점수가 가장 높아요.", { scores: [41200, 27300, 18600, 12900] }).shots },
  // Several great hands in one: one picture for all of them, and the points count every one.
  win("복합 역만", { name: "대삼원 + 자일색 + 스안커", kinds: [...three(EAST), ...three(WHITE), ...three(GREEN), ...three(RED), WEST, WEST], yaku: [["daisangen", 13], ["tsuuiisou", 13], ["suuankou", 13]], yakuman: 3, points: 144000 }),
  win("복합 역만", { name: "대삼원 + 자일색", kinds: [WEST, WEST, ...three(RED)], melds: [["pon", three(EAST)], ["pon", three(WHITE)], ["pon", three(GREEN)]], yaku: [["daisangen", 13], ["tsuuiisou", 13]], yakuman: 2, points: 96000 }),
  win("복합 역만", { name: "대삼원 + 스안커", kinds: [...three(WHITE), ...three(GREEN), ...three(man(5)), pin(6), pin(6), ...three(RED)], yaku: [["daisangen", 13], ["suuankou", 13]], yakuman: 2, points: 96000 }),
  win("복합 역만", { name: "대사희 + 자일색", kinds: [WHITE, WHITE, ...three(NORTH)], melds: [["pon", three(EAST)], ["pon", three(SOUTH)], ["pon", three(WEST)]], yaku: [["daisuushii", 13], ["tsuuiisou", 13]], yakuman: 2, points: 96000 }),
  win("복합 역만", { name: "천화 + 대삼원", kinds: [...three(WHITE), ...three(GREEN), ...run(man(4)), pin(6), pin(6), ...three(RED)], yaku: [["tenhou", 13], ["daisangen", 13]], yakuman: 2, points: 96000 }),
  win("복합 역만", { name: "천화 + 국사무쌍", kinds: [man(1), man(9), pin(1), pin(9), sou(1), sou(9), EAST, SOUTH, WEST, NORTH, WHITE, GREEN, RED, RED], yaku: [["tenhou", 13], ["kokushi", 13]], yakuman: 2, points: 96000 }),
  win("복합 역만", { name: "대사희 + 자일색 + 스안커 + 스깡쯔", kinds: [WHITE, WHITE], quads: [EAST, SOUTH, WEST, NORTH], yaku: [["daisuushii", 13], ["tsuuiisou", 13], ["suuankou", 13], ["suukantsu", 13]], yakuman: 4, points: 192000 }),
  ...YAKU_HANDS.map(([name, yaku, han, kinds, more]) => win("역", { name, kinds, yaku: [[yaku, han]], points: points(han), ...more })),
];

/** The sounds that are not named after a yaku, a great hand or the size of a hand. */
const SOUNDS: Partial<Record<MahjongScore, string>> = {
  start: "대국 시작", round: "국 시작", south: "남장 시작", shuffle: "패 섞기", deal: "배패", pickUp: "상대가 패를 가져감", ownPickUp: "내가 패를 가져옴", discard: "손에서 버리기", drawnDiscard: "쯔모기리", ownTurn: "내 차례", lastTile: "마지막 패", heart: "남은 패 6장 이하", ready: "텐파이", furiten: "후리텐", dora: "도라 표시패",
  chi: "치", pon: "퐁", kan: "깡", ankan: "안깡", kakan: "가깡", riichi: "리치", doubleRiichi: "더블 리치", stick: "리치봉", ron: "론", ronAgain: "두 번째 론", tsumo: "쯔모", drawn: "유국", nine: "구종구패", hand: "패 펼치기", tenpai: "텐파이 공개", total: "점수 도장", gains: "점수 이동", lampsOut: "조명 꺼짐", placed: "순위 공개", crowned: "1위 공개",
};
const soundName = (id: MahjongScore) => SOUNDS[id] ?? (id.startsWith("yaku_") ? `역: ${YAKU[id.slice(5)]}` : id.startsWith("tier_") ? `등급: ${id.slice(5)}` : id === "counted" ? "역만: 헤아림 역만" : `역만: ${YAKU[id]}`);
export const tools: EffectTools = {
  seeded: true, measure: meter.want, read: meter.read, force: (level) => meter.force(level),
  bench: () => import("@/features/perabel/games/mahjong/cinematic/film-bench").then(({ FilmBench }) => FilmBench),
  sounds: scoreNames.map((id) => ({ id, name: soundName(id) })), hear: (id) => hearAlone(id as MahjongScore),
};
