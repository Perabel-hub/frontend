"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/features/i18n/language-provider";
import { loadPictures } from "@/features/perabel/games/skullking/skull-pictures";
import { START, TURN, dialAt, leadSuit, skullHold, skullSeat, skullTrick } from "@/features/perabel/games/skullking/skull-places";
import { skullArt, skullName } from "@/features/perabel/games/skullking/skull-art";
import { signed, useSkullShow, type Play, type Scored, type WonTrick } from "@/features/perabel/games/skullking/skull-show";
import { entryOf, landing } from "@/features/perabel/games/skullking/skull-duels";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import "@/features/perabel/games/skullking/skullking.css";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { CARD_TABLE, ENTRY_MS, heldCards, namePlate, openCards, ownHand, type Cloth, type Thing } from "@/features/perabel/games/table-game/things";
import { paintFace, pictureUrl } from "@/features/perabel/games/table-game/paint";
import { usePhotos } from "@/features/perabel/games/table-game/use-photos";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";

type SkullView = {
  round: number; rounds: number; cards: number; bids: (number | null)[]; won: number[]; bonus: number[]; counts: number[];
  trick: Play[]; lead: number; taken?: number | null; tricks?: WonTrick[][]; scored?: Scored; history: { bid: number; won: number; points: number }[][];
};
type SkullHand = { cards: number[]; bid: number | null; playable: number[] };

const TIGRESS = 66;
/** The glow in which she turns into a pirate or a white flag. */
const BURNS = { pirate: "#ff5a14", escape: "#58b8ff" };
/** What the colour of the table is called, by suit. */
const LED = ["빨간 판", "파란 판", "노란 판", "검은 판"];
const RULES = [
  "라운드마다 받는 카드가 한 장씩 늘어요. 먼저 이번 라운드에 몇 번 이길지 모두 동시에 정해요.",
  "처음 낸 색을 가지고 있으면 같은 색을 내야 해요. 게임판이 그 색으로 바뀌어요. 특수 카드는 언제든지 낼 수 있어요.",
  "카드를 누르면 올라와요. 한 번 더 누르거나 위로 끌어 올리면 내요.",
  "검정은 빨강, 파랑, 노랑을 이겨요. 백기는 항상 져요.",
  "해적은 숫자를 이기고, 스컬킹은 해적을 이기고, 인어는 스컬킹을 이겨요. 해적은 인어를 이겨요.",
  "티그리스는 낼 때 해적이나 백기 중 하나로 정해요.",
  "예상한 횟수를 정확히 맞히면 점수를 얻고, 빗나가면 잃어요. 0번 예상은 라운드 카드 수의 10배를 걸어요.",
  "클래식 점수에서 보너스는 예상한 횟수를 정확히 맞혔을 때만 받아요.",
  "14 카드 보너스: 빨강, 파랑, 노랑은 10점씩, 검정은 20점이에요.",
  "잡기 보너스: 해적으로 인어를 잡으면 인어마다 20점, 스컬킹으로 해적을 잡으면 해적마다 30점, 인어로 스컬킹을 잡으면 40점이에요.",
  "추가 카드의 보물은 낸 사람과 그 판을 가져간 사람이 둘 다 예상을 맞히면 각각 20점을 줘요.",
  "먼저 시작하는 사람은 라운드마다 바뀌어요. 승수를 예상할 때 빨간 화살표와 START 표시가 알려 줘요.",
  "추가 카드의 크라켄은 그 판을 무효로 만들고, 흰 고래는 무늬를 없애 가장 높은 숫자가 이기게 해요.",
  "카드 문양은 game-icons.net(CC BY 3.0)의 그림을 바탕으로 만들었어요.",
];
/** Every card is painted once, so the figures on them have to be there before the game. */
export const prepareSkullKing = loadPictures;
export function SkullKingGame(props: TableGameProps<unknown, unknown>) {
  const art = skullArt(useLanguage().locale);
  const [asking, setAsking] = useState<string | null>(null);
  const match = useTableGame<SkullView, SkullHand>(props as TableGameProps<SkullView, SkullHand>);
  const { game: g, view: v, hand, t, active, mine, stage, picks, count, rel, seats, name } = match;
  const chosen = hand?.cards.includes(picks[0]) ? picks[0] : undefined;
  const bidding = stage === "bid", photos = usePhotos(seats.map(match.photo));
  const turn = `${g.id}/${g.step}`;
  const foot = (seat: number, score = g.scores[seat]) => ({ seat, photo: photos[seat], label: t("점수"), value: score.toLocaleString() });
  // A server that still stops between two rounds is told to go on at once.
  const { send } = match, between = stage === "roundEnd" && active;
  useEffect(() => { if (between) void send({ type: "ready" }); }, [between, g.step]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = useSkullShow({
    ...v, id: g.id, stage, finished: g.phase === "finished", scores: g.scores, classic: g.options.scoring !== "rascal", viewer: match.seat, lies: (seat) => skullTrick(count, rel(seat)).at,
    seats: seats.map((seat) => ({ seat, place: skullSeat(count, rel(seat)), name: name(seat), foot: (score: number) => foot(seat, score) })),
  });
  const things: Thing[] = [...show.things];
  for (const seat of seats) {
    const at = rel(seat), place = skullSeat(count, at), bid = v.bids[seat], secret = match.hands?.[seat].bid;
    if (match.hands) things.push(...openCards(match.hands[seat].cards.map((id) => ({ id: `card-${id}`, face: String(id), label: `${name(seat)}: ${t(skullName(id))}` })), place));
    else if (at || !hand) things.push(...heldCards(`back-${seat}`, v.counts[seat], place, skullHold(count)));
    // While the points are counted the plates belong to the show.
    if (!show.counting) things.push(namePlate(seat, place.name, {
      title: name(seat), foot: foot(seat), flag: bidding && seat === v.lead ? "START" : undefined, value: bid === null || bid === undefined ? bidding ? match.turn(seat) ? "?" : secret === null || secret === undefined ? "✓" : `✓ ${secret}` : "" : `${v.won[seat] - Number(show.pending === seat)} / ${bid}`, active: match.turn(seat) || (show.decided && v.taken === seat),
    }));
  }
  v.trick.forEach(({ seat, card, as }, i) => {
    const { at: [x, z], w } = skullTrick(count, rel(seat));
    things.push({ id: `card-${card}`, kind: "card", face: as ? `${card}/${as}` : String(card), x, z, w, d: w * 1.4, layer: 2 + i, from: rel(seat) || !hand ? skullSeat(count, rel(seat)).at : ownHand(), label: `${name(seat)}: ${t(skullName(card))}`, was: as && { face: String(card), tone: BURNS[as] }, entry: entryOf({ card, as }), late: as && landing({ card, as }) - ENTRY_MS.flag, ...show.carried({ seat, card, as }, i) });
  });
  const cards = match.front?.cards.map((card) => {
    const may = !!hand?.playable.includes(card), playing = stage === "play" && mine;
    return { id: `card-${card}`, face: String(card), label: t(skullName(card)), pick: playing && may ? String(card) : undefined, selected: chosen === card, dim: playing && !may };
  }) ?? [];
  const play = (as: "pirate" | "escape" | undefined, card: number) => void match.send({ type: "play", card, ...(as ? { as } : {}) });
  function pick(value: string) {
    const card = Number(value);
    if (card === chosen) put(card);
    else match.choose([card]);
  }
  /** The Tigress first asks what she should be. */
  function put(card: number) { if (card === TIGRESS) setAsking(turn); else play(undefined, card); }
  const turning = asking === turn && stage === "play" && mine && active && !!hand?.playable.includes(TIGRESS);
  // While everybody bids the arrow shows who will play the first card, afterwards whose turn it is.
  const asked = seats.filter(match.turn), pointed = bidding ? v.lead : stage === "play" && asked.length === 1 ? asked[0] : null;
  const dial = { ...dialAt, to: pointed === null ? null : skullSeat(count, rel(pointed)).at, tone: bidding ? START : TURN };
  const starter = `${t("첫 카드를 내는 사람")}: ${name(v.lead)}`;
  const led = leadSuit(v.trick), followed = led === null ? "" : `${t(LED[led])} · `;
  // The colour stays until another suit is led, also below a character that leads, and is taken away when the next round begins.
  const first = v.trick.find(({ card, as }) => leadSuit([{ card, as }]) !== null), spread = (name: string, seat?: number): Cloth => ({ name, from: seat === undefined ? [0, 0] : skullTrick(count, rel(seat)).at });
  const due = led !== null ? spread(`suit-${led}`, first?.seat) : bidding ? spread("none") : null;
  const [cloth, setCloth] = useState(due ?? spread("none"));
  if (due && due.name !== cloth.name) setCloth(due);
  const status = show.counting ? show.verdict && show.own ? `${t(show.hit ? "예상 적중!" : "예상이 빗나갔어요.")} ${signed(show.own.points)}${t("점")}` : t("이번 라운드의 점수를 세고 있어요.")
    : bidding && mine ? `${v.round}${t("라운드")} · ${t("이번 라운드에 몇 번 이길지 예상해 주세요.")} · ${starter}`
    : bidding && hand && hand.bid !== null ? `${t("내 예상")} ${hand.bid} · ${t("다른 참가자를 기다리고 있어요.")} · ${starter}`
    : stage === "taken" && !show.decided ? t("모두 카드를 냈어요. 누가 이겼을까요?")
    : stage === "taken" ? v.taken === null || v.taken === undefined ? t("이번 판은 아무도 가져가지 않아요.") : `${name(v.taken)} · ${t("이번 판을 가져가요.")}${show.bonus ? ` ${t("보너스")} +${show.bonus}` : ""}`
    : stage === "play" && mine ? followed + t(turning ? "티그리스를 무엇으로 낼까요?" : "낼 카드를 선택해 주세요.")
    : stage === "play" && g.turnIds.length ? followed + waiting(match) : waiting(match);
  // Where they do not fit into one row, both rows are as long as each other.
  const choices = Array.from({ length: v.cards + 1 }, (_, bid) => bid), half = Math.ceil(choices.length / 2), bidRows = choices.length > 5 ? [choices.slice(0, half), choices.slice(half)] : [choices];
  const roles = [["pirate", "해적으로 내기", "숫자 카드를 모두 이겨요."], ["escape", "백기로 내기", "이 카드로는 이기지 않아요."]] as const;
  return <TableMatch match={match} shape={CARD_TABLE} hand={{ cards, onPick: pick, onThrow: (value) => put(Number(value)) }} art={art} ground="none" cloth={cloth} things={things} bursts={show.bursts} finale={show.finale} dial={dial} resign={false} silent status={status} onPick={pick} rules={RULES}
    info={[["라운드", `${v.round} / ${v.rounds}`, true]]}
    note={(seat) => v.bids[seat] === null || v.bids[seat] === undefined ? "" : `${t("예상")} ${v.bids[seat]} · ${t("승")} ${v.won[seat]}`}
    show={<>
      {bidding && mine && <section className="skull-bid" aria-label={t("이번 라운드에 몇 번 이길지 예상해 주세요.")}>
        <strong>{t("이번 라운드에 몇 번 이길지 예상해 주세요.")}</strong>
        <div>{bidRows.map((row) => <div key={row[0]}>{row.map((bid) => <button key={bid} type="button" disabled={!active} onClick={() => void match.send({ type: "bid", bid })}>{bid}</button>)}</div>)}</div>
      </section>}
      {turning && <GameDialog title={t("티그리스를 무엇으로 낼까요?")} className="skull-roles" photo="skullking" onClose={() => setAsking(null)}>
        <div className="skull-choices">{roles.map(([as, label, effect]) => <button key={as} type="button" data-as={as} onClick={() => { setAsking(null); play(as, TIGRESS); }}>
          <span className="skull-role-card" style={{ backgroundImage: pictureUrl(art, `role/${as}`, () => paintFace(art, { id: as, kind: "card", face: `${TIGRESS}/${as}`, x: 0, z: 0, w: 2.2, d: 3.08 })) }} />
          <strong>{t(label)}</strong><small>{t(effect)}</small>
        </button>)}</div>
      </GameDialog>}
    </>} />;
}
