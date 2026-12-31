"use client";
import { useEffect } from "react";
import { skullArt, skullName } from "@/features/perabel/games/skullking/skull-art";
import { signed, useSkullShow, type Play, type Scored, type WonTrick } from "@/features/perabel/games/skullking/skull-show";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { CARD_TABLE, heldCards, namePlate, openCards, ownHand, seatPlace, trickPlace, type Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";

type SkullView = {
  round: number; rounds: number; cards: number; bids: (number | null)[]; won: number[]; bonus: number[]; counts: number[];
  trick: Play[]; lead: number; taken?: number | null; tricks?: WonTrick[][]; scored?: Scored; history: { bid: number; won: number; points: number }[][];
};
type SkullHand = { cards: number[]; bid: number | null; playable: number[] };

const TIGRESS = 66;
const RULES = [
  "라운드마다 받는 카드가 한 장씩 늘어요. 먼저 이번 라운드에 몇 번 이길지 모두 동시에 정해요.",
  "처음 낸 무늬를 가지고 있으면 같은 무늬를 내야 해요. 특수 카드는 언제든지 낼 수 있어요.",
  "검은 해골 무늬는 다른 세 무늬를 이겨요. 도망은 항상 져요.",
  "해적은 숫자를 이기고, 스컬킹은 해적을 이기고, 인어는 스컬킹을 이겨요. 해적은 인어를 이겨요.",
  "티그리스는 낼 때 해적이나 도망 중 하나로 정해요.",
  "예상한 횟수를 정확히 맞히면 점수를 얻고, 빗나가면 잃어요. 0번 예상은 라운드 카드 수의 10배를 걸어요.",
  "추가 카드의 크라켄은 그 판을 무효로 만들고, 흰 고래는 무늬를 없애 가장 높은 숫자가 이기게 해요.",
];
export function SkullKingGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<SkullView, SkullHand>(props as TableGameProps<SkullView, SkullHand>);
  const { game: g, view: v, hand, t, active, mine, stage, picks, count, rel, seats, name } = match;
  const chosen = hand?.cards.includes(picks[0]) ? picks[0] : undefined;
  const bidding = stage === "bid";
  // A server that still stops between two rounds is told to go on at once.
  const { send } = match, between = stage === "roundEnd" && active;
  useEffect(() => { if (between) void send({ type: "ready" }); }, [between, g.step]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = useSkullShow({
    ...v, id: g.id, stage, finished: g.phase === "finished", scores: g.scores, classic: g.options.scoring !== "rascal", viewer: match.seat, lies: (seat) => trickPlace(count, rel(seat)),
    seats: seats.map((seat) => ({ seat, place: seatPlace(count, rel(seat)), name: name(seat) })),
  });
  const things: Thing[] = [...show.things];
  for (const seat of seats) {
    const at = rel(seat), place = seatPlace(count, at), bid = v.bids[seat], secret = match.hands?.[seat].bid;
    if (match.hands) things.push(...openCards(match.hands[seat].cards.map((id) => ({ id: `card-${id}`, face: String(id), label: `${name(seat)}: ${t(skullName(id))}` })), place));
    else if (at || !hand) things.push(...heldCards(`back-${seat}`, v.counts[seat], place));
    // While the points are counted the plates belong to the show.
    if (!show.counting) things.push(namePlate(seat, place.name, {
      title: name(seat), value: bid === null || bid === undefined ? bidding ? match.turn(seat) ? "?" : secret === null || secret === undefined ? "✓" : `✓ ${secret}` : "" : `${v.won[seat] - Number(show.pending === seat)} / ${bid}`, active: match.turn(seat),
    }));
  }
  v.trick.forEach(({ seat, card, as }, i) => {
    const [x, z] = trickPlace(count, rel(seat)), w = count > 6 ? 1 : count > 4 ? 1.3 : 1.5;
    things.push({ id: `card-${card}`, kind: "card", face: as ? `${card}/${as}` : String(card), x, z, w, d: w * 1.4, layer: 2 + i, from: rel(seat) || !hand ? seatPlace(count, rel(seat)).at : ownHand(), glow: v.taken === seat, label: `${name(seat)}: ${t(skullName(card))}`, ...show.carried({ seat, card, as }, i) });
  });
  const cards = match.front?.cards.map((card) => {
    const may = !!hand?.playable.includes(card), playing = stage === "play" && mine;
    return { id: `card-${card}`, face: String(card), label: t(skullName(card)), pick: playing && may ? String(card) : undefined, selected: chosen === card, dim: playing && !may };
  }) ?? [];
  const play = (as?: "pirate" | "escape", card = chosen) => { if (card !== undefined) void match.send({ type: "play", card, ...(as ? { as } : {}) }); };
  function pick(value: string) {
    const card = Number(value);
    if (card === chosen && card !== TIGRESS) play();
    else match.choose([card]);
  }
  const status = show.counting ? show.verdict && show.own ? `${t(show.hit ? "예상 적중!" : "예상이 빗나갔어요.")} ${signed(show.own.points)}${t("점")}` : t("이번 라운드의 점수를 세고 있어요.")
    : bidding && mine ? `${v.round}${t("라운드")} · ${t("이번 라운드에 몇 번 이길지 예상해 주세요.")}`
    : bidding && hand && hand.bid !== null ? `${t("내 예상")} ${hand.bid} · ${t("다른 참가자를 기다리고 있어요.")}`
    : stage === "taken" ? v.taken === null || v.taken === undefined ? t("이번 판은 아무도 가져가지 않아요.") : `${name(v.taken)} · ${t("이번 판을 가져가요.")}`
    : stage === "play" && mine ? t(chosen === TIGRESS ? "티그리스를 해적과 도망 중에서 골라 주세요." : "낼 카드를 선택해 주세요.") : waiting(match);
  return <TableMatch match={match} shape={CARD_TABLE} hand={{ cards, onPick: pick, onThrow: (value) => { if (Number(value) === TIGRESS) match.choose([TIGRESS]); else play(undefined, Number(value)); } }} art={skullArt} ground="sea" things={things} bursts={show.bursts} finale={show.finale} status={status} onPick={pick} rules={RULES}
    info={[["라운드", `${v.round} / ${v.rounds}`]]}
    note={(seat) => v.bids[seat] === null || v.bids[seat] === undefined ? "" : `${t("예상")} ${v.bids[seat]} · ${t("승")} ${v.won[seat]}`}
    actions={mine && (bidding
      ? Array.from({ length: v.cards + 1 }, (_, bid) => <button key={bid} type="button" className="secondary-button tg-number" disabled={!active} onClick={() => void match.send({ type: "bid", bid })}>{bid}</button>)
      : stage === "play" && (chosen === TIGRESS
        ? <><button type="button" className="primary-button" disabled={!active} onClick={() => play("pirate")}>{t("해적으로 내기")}</button>
          <button type="button" className="secondary-button" disabled={!active} onClick={() => play("escape")}>{t("도망으로 내기")}</button></>
        : <button type="button" className="primary-button" disabled={!active || chosen === undefined} onClick={() => play()}>{t("카드 내기")}</button>))} />;
}
