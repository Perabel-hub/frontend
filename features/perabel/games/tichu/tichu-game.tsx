"use client";
import { useState } from "react";
import { ONE, rankName, rankOf, SPECIALS, SUITS, tichuArt } from "@/features/perabel/games/tichu/tichu-art";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { CARD_TABLE, heldCards, namePlate, openCards, ownHand, seatPlace, type Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";

type Call = null | "tichu" | "grand";
type TichuView = {
  round: number; target: number; counts: number[]; calls: Call[]; trick: { seat: number; cards: number[]; combo: { type: string } }[];
  passed: number[]; wish: number | null; out: number[]; piles: number[]; history: { teams: [number, number]; calls: Call[]; out: number[] }[];
};
type TichuHand = { cards: number[]; passed?: number[]; received?: { from: number; card: number }[]; hints: number[][]; canPass: boolean };

const COMBOS: Record<string, string> = { dog: "개", single: "싱글", pair: "페어", triple: "트리플", stairs: "연속 페어", fullHouse: "풀하우스", straight: "스트레이트", four: "포카드 폭탄", flush: "스트레이트 플러시 폭탄" };
const CALLS = { tichu: "티츄", grand: "라지 티츄" };
export function TichuGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<TichuView, TichuHand>(props as TableGameProps<TichuView, TichuHand>, { keep: true });
  const { game: g, view: v, hand, t, active, ready, mine, stage, picks, rel, seats, seat: own, name } = match;
  const [wish, setWish] = useState(0), [hint, setHint] = useState(0);
  const cards = match.front?.cards ?? [], chosen = picks.filter((card) => cards.includes(card)), sorted = cards.filter((card) => chosen.includes(card));
  const cardName = (card: number) => card < ONE ? `${t(SUITS[Math.floor(card / 13)].name)} ${rankName(rankOf(card))}` : t(SPECIALS[card - ONE].name);
  const passing = stage === "pass" && mine, playing = stage === "play" && mine, choosing = !!hand && ["play", "taken"].includes(stage) && cards.length > 0;
  const fresh = cards.length === 14 && !v.out.length ? match.front?.received?.map(({ card }) => card) ?? [] : [];
  const things: Thing[] = [];
  for (const seat of seats) {
    const at = rel(seat), place = seatPlace(4, at), out = v.out.indexOf(seat), call = v.calls[seat];
    if (match.hands) things.push(...openCards(match.hands[seat].cards.map((id) => ({ id: `card-${id}`, face: String(id), label: `${name(seat)}: ${cardName(id)}` })), place));
    else if (at || !hand) things.push(...heldCards(`back-${seat}`, v.counts[seat], place));
    things.push(namePlate(seat, place.name, {
      title: name(seat), value: out >= 0 ? `${out + 1}${t("등")}` : String(v.counts[seat]), tone: seatColor(seat % 2), active: match.turn(seat),
      sub: call ? t(CALLS[call]) : v.passed.includes(seat) ? t("패스") : seat % 2 ? t("B팀") : t("A팀"),
    }));
  }
  const tops = v.trick.slice(-2);
  tops.forEach(({ seat, cards: played, combo }, i) => {
    const top = i === tops.length - 1, w = top ? 1.3 : 0.95, step = Math.min(w * 0.72, 4.6 / played.length), z = top ? 0.1 : -1.35;
    played.forEach((card, k) => things.push({
      id: `card-${card}`, kind: "card", face: String(card), x: (k - (played.length - 1) / 2) * step, z, w, d: w * 1.4, layer: (top ? 20 : 2) + k,
      from: rel(seat) || !hand ? seatPlace(4, rel(seat)).at : ownHand(), dim: !top, label: `${name(seat)}: ${cardName(card)}`,
    }));
    if (top) things.push({ id: "combo", kind: "plate", x: 0, z: 1.3, w: 4.4, d: 0.5, layer: 40, text: { title: `${name(seat)} · ${t(COMBOS[combo.type] ?? "")}`, bare: true } });
  });
  if (v.wish !== null) things.push({ id: "wish", kind: "plate", x: 0, z: 1.9, w: 2.6, d: 0.5, layer: 41, text: { title: t("부른 숫자"), value: rankName(v.wish), active: true } });
  const held = cards.map((card) => ({
    id: `card-${card}`, face: String(card), label: cardName(card), pick: passing || choosing ? String(card) : undefined, selected: chosen.includes(card), fresh: fresh.includes(card) && stage === "play",
  }));

  const hasOne = chosen.includes(ONE), givesTo = [1, 2, 3].map((step) => (own + step) % 4);
  const play = (list = sorted) => match.send({ type: "play", cards: list, ...(list.includes(ONE) && wish ? { wish } : {}) });
  /** A card pulled onto the table takes the chosen ones along. */
  function toss(value: string) {
    const card = Number(value);
    if (playing) void play(cards.filter((other) => other === card || chosen.includes(other)));
    else if (!chosen.includes(card)) match.toggle(card, passing ? 3 : Infinity);
  }
  function suggest() {
    if (!hand?.hints.length) return;
    match.choose(hand.hints[hint % hand.hints.length]);
    setHint(hint + 1);
  }
  const last = v.history.at(-1);
  const status = stage === "grand" && mine ? t("여덟 장을 보고 라지 티츄를 부를 수 있어요.")
    : passing ? chosen.length < 3 ? `${name(givesTo[chosen.length])} · ${t("줄 카드를 골라 주세요.")}` : t("고른 카드를 건네 주세요.")
    : stage === "dragon" && mine ? t("용으로 얻은 카드를 받을 상대를 골라 주세요.")
    : stage === "taken" && v.trick.length ? `${name(v.trick.at(-1)!.seat)} · ${t("카드를 가져가요.")}`
    : playing ? t(hand?.hints.length ? hand.canPass ? "더 높은 조합을 내거나 패스하세요." : "낼 카드를 선택해 주세요." : "낼 수 있는 카드가 없어요. 패스해 주세요.") : waiting(match);
  const canCall = ready && !!hand && ["grand", "pass", "play", "taken", "dragon"].includes(stage) && (stage === "grand" || cards.length === 14) && !v.calls[own];
  return <TableMatch match={match} shape={CARD_TABLE} hand={{ cards: held, onPick: (value) => match.toggle(Number(value), passing ? 3 : Infinity), onThrow: toss }} art={tichuArt} ground="silk" things={things} status={status} open={choosing}
    info={[["라운드", String(v.round)], ["목표 점수", String(v.target)]]}
    note={(seat) => [t(seat % 2 ? "B팀" : "A팀"), v.calls[seat] && t(CALLS[v.calls[seat]!])].filter(Boolean).join(" · ")}
    round={last && { title: `${v.round}${t("라운드 결과")}`, body: <div className="tg-sheet"><table>
      <thead><tr><th>{t("팀")}</th><th>{t("점수")}</th><th>{t("총점")}</th></tr></thead>
      <tbody>{[0, 1].map((team) => <tr key={team} data-strong={last.teams[team] > last.teams[1 - team]}><th>{name(team)}, {name(team + 2)}</th><td>{last.teams[team] > 0 ? "+" : ""}{last.teams[team]}</td><td>{g.scores[team]}</td></tr>)}</tbody>
    </table></div> }}
    actions={<>
      {stage === "grand" && mine && <>
        <button type="button" className="primary-button" disabled={!active || !!v.calls[own]} onClick={() => void match.send({ type: "grand", call: true })}>{t("라지 티츄")}</button>
        <button type="button" className="secondary-button" disabled={!active} onClick={() => void match.send({ type: "grand", call: false })}>{t("부르지 않기")}</button></>}
      {passing && <button type="button" className="primary-button" disabled={!active || chosen.length !== 3} onClick={() => void match.send({ type: "pass", cards: chosen })}>{t("카드 건네기")} ({chosen.length}/3)</button>}
      {stage === "dragon" && mine && [1, 3].map((step) => <button key={step} type="button" className="primary-button" disabled={!active} onClick={() => void match.send({ type: "dragon", to: (own + step) % 4 })}>{name((own + step) % 4)}</button>)}
      {playing && <>
        {hasOne && <label>{t("부를 숫자")}<select value={wish} onChange={(event) => setWish(Number(event.target.value))}>
          <option value={0}>{t("없음")}</option>{Array.from({ length: 13 }, (_, i) => <option key={i} value={i + 2}>{rankName(i + 2)}</option>)}
        </select></label>}
        <button type="button" className="primary-button" disabled={!active || !chosen.length} onClick={() => void play()}>{t("카드 내기")}</button>
        <button type="button" className="secondary-button" disabled={!active || !hand?.hints.length} onClick={suggest}>{t("추천")}</button>
        <button type="button" className="secondary-button" disabled={!active || !hand?.canPass} onClick={() => void match.send({ type: "skip" })}>{t("패스")}</button></>}
      {choosing && !playing && chosen.length >= 4 && v.trick.length > 0 && <button type="button" className="primary-button" disabled={!ready} onClick={() => void match.send({ type: "bomb", cards: sorted })}>{t("폭탄 내기")}</button>}
      {canCall && <button type="button" className="secondary-button" onClick={() => void match.send({ type: "tichu" })}>{t("티츄 선언")}</button>}
    </>} />;
}
