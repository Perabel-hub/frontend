"use client";
import { useEffect, useState } from "react";
import { isPoint, JOKER, mightyArt, rankOf, suitOf, SUITS } from "@/features/perabel/games/mighty/mighty-art";
import { RANKS } from "@/features/perabel/games/table-game/paint";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { CARD_TABLE, heldCards, namePlate, openCards, ownHand, pointPlate, seatPlace, takenPlace, trickPlace, type Burst, type Thing } from "@/features/perabel/games/table-game/things";
import { useTableSound } from "@/features/perabel/games/table-game/table-sound";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";

type Bid = { trump: number; points: number };
type Friend = { kind: "card"; card: number } | { kind: "first" } | { kind: "none" };
type MightyView = {
  round: number; rounds: number; minBid: number; bids: (Bid | "pass" | null)[]; best: (Bid & { seat: number }) | null; declarer: number | null;
  friend: Friend | null; friendSeat: number | null; trick: { plays: { seat: number; card: number }[]; suit: number | null; called: boolean; number: number };
  taken?: number; counts: number[]; points: number[][]; history: { declarer: number; friend: number | null; bid: Bid; points: number; gains: number[] }[];
};
type MightyHand = { cards: number[]; playable: number[]; kitty?: number[]; misdeal: boolean; isFriend: boolean };

const MAX = 20;
const RULES = [
  "카드 53장을 다섯 명이 열 장씩 받고 세 장은 바닥에 남겨요. A, K, Q, J, 10이 점수 카드이고 모두 스무 장이에요.",
  "차례대로 기루다와 따낼 점수 카드 수를 부르고, 가장 높게 부른 사람이 주공이 돼요. 같은 수라면 노기루다가 더 높아요.",
  "주공은 바닥 카드를 받아 세 장을 버리고 프렌드를 정해요. 기루다를 바꾸려면 공약을 2 올려야 해요.",
  "처음 낸 무늬를 가지고 있으면 같은 무늬를 내야 해요. 기루다는 다른 무늬를 이겨요.",
  "마이티는 스페이드 A이고 언제든지 낼 수 있는 가장 강한 카드예요. 스페이드가 기루다이면 다이아몬드 A가 마이티예요.",
  "조커는 마이티 다음으로 강하지만 첫 판과 마지막 판에는 힘이 없어요. 클로버 3으로 시작하며 조커를 부르면 조커가 힘을 잃어요.",
  "주공과 프렌드가 공약만큼 점수 카드를 모으면 이기고, 나머지 세 사람은 막으면 이겨요.",
];
const sign = (trump: number) => trump < 0 ? "NT" : SUITS[trump].sign;
const short = (card: number) => card === JOKER ? "Joker" : `${SUITS[suitOf(card)].sign}${RANKS[rankOf(card)] ?? rankOf(card)}`;

export function MightyGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<MightyView, MightyHand>(props as TableGameProps<MightyView, MightyHand>);
  const { game: g, view: v, hand, t, active, mine, stage, picks, rel, seats, name } = match;
  const [saved, setPlan] = useState({ round: 0, trump: 0, points: 0, friend: "" }), [suit, setSuit] = useState(0), [callJoker, setCallJoker] = useState(false);
  // Choices belong to one round only.
  const plan = saved.round === v.round ? saved : { round: v.round, trump: 0, points: 0, friend: "" };
  const cards = match.front?.cards ?? [], chosen = picks.filter((card) => cards.includes(card)), card = chosen[0];
  const trump = v.best?.trump ?? -1, leads = !v.trick.plays.length, caller = trump === 3 ? 1 : 40;
  const cardName = (id: number) => id === JOKER ? t("조커") : `${t(SUITS[suitOf(id)].name)} ${RANKS[rankOf(id)] ?? rankOf(id)}`;
  const trumpName = (at: number) => at < 0 ? t("노기루다") : `${SUITS[at].sign} ${t(SUITS[at].name)}`;
  const role = (seat: number) => seat === v.declarer ? t("주공") : seat === v.friendSeat ? t("프렌드") : "";

  // A finished trick: its point cards rise one after the other, then everything goes to the winner.
  const winner = stage === "taken" ? v.taken ?? null : null, caught = winner === null ? [] : v.trick.plays.filter((play) => isPoint(play.card)).map((play) => play.card);
  const trickKey = winner === null ? null : `${g.id}/${v.round}/${v.trick.number}`, step = useSteps(trickKey, caught.length ? [450, ...caught.slice(1).map(() => 130), 170] : [750]), gathered = step > caught.length;
  const sound = useTableSound();
  useEffect(() => { if (step > 0) { if (step <= caught.length) sound.play("bonus", step - 1); else sound.play("gather"); } }, [trickKey, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const things: Thing[] = [], bursts: Burst[] = [], PILE = 0.42, pileAt = (seat: number, index: number) => takenPlace(seatPlace(5, rel(seat)), index, 0.07);
  if (winner !== null && gathered) { const [x, z] = seatPlace(5, rel(winner)).name; bursts.push({ id: `${trickKey}/home`, x, z, look: caught.length ? "coins" : "sparks", much: caught.length ? 0.6 + caught.length * 0.2 : 0.4 }); }
  for (const seat of seats) {
    const at = rel(seat), place = seatPlace(5, at), bid = v.bids[seat];
    if (match.hands) things.push(...openCards(match.hands[seat].cards.map((id) => ({ id: `card-${id}`, face: String(id), label: `${name(seat)}: ${cardName(id)}` })), place));
    else if (at || !hand) things.push(...heldCards(`back-${seat}`, v.counts[seat], place));
    v.points[seat]?.forEach((card, i) => {
      if (seat === winner && caught.includes(card)) return;
      const [x, z] = pileAt(seat, i);
      things.push({ id: `card-${card}`, kind: "card", face: String(card), down: true, x, z, w: PILE, d: PILE * 1.4, layer: 6 + i });
    });
    things.push(namePlate(seat, place.name, {
      title: name(seat), active: match.turn(seat), value: v.declarer === null ? "" : `${v.points[seat].length - (seat === winner && !gathered ? caught.length : 0)}${t("점")}`,
      sub: role(seat) || (bid === "pass" ? t("패스") : bid ? `${sign(bid.trump)} ${bid.points}` : "–"),
    }));
  }
  function carried(card: number, i: number): Partial<Thing> {
    if (winner === null) return {};
    const worth = caught.indexOf(card);
    if (!gathered) return worth >= 0 && worth < step ? { lift: 0.32, glow: true, layer: 20 + i } : {};
    const [x, z] = pileAt(winner, Math.max(0, worth < 0 ? v.points[winner].length - caught.length : v.points[winner].indexOf(card)));
    return { x, z, w: PILE, d: PILE * 1.4, down: true, glow: false, wait: i * 30, layer: worth < 0 ? 2 : 6 + v.points[winner].indexOf(card) };
  }
  v.trick.plays.forEach((play, i) => {
    const [x, z] = trickPlace(5, rel(play.seat));
    things.push({ id: `card-${play.card}`, kind: "card", face: String(play.card), x, z, w: 1.3, d: 1.82, layer: 2 + i, from: rel(play.seat) || !hand ? seatPlace(5, rel(play.seat)).at : ownHand(), glow: v.taken === play.seat, label: `${name(play.seat)}: ${cardName(play.card)}`, ...carried(play.card, i) });
    const worth = caught.indexOf(play.card);
    if (winner !== null && worth >= 0 && worth < step) things.push(pointPlate(`plus-${play.card}`, "+1", gathered ? seatPlace(5, rel(winner)).name : [x, z], { w: 0.7, d: 0.4, ...(gathered ? { lift: 0.5, wait: 120 + i * 30 } : {}) }));
  });
  if (v.best) things.push({ id: "bid", kind: "plate", x: 0, z: -3.75, w: 1.5, d: 0.62, layer: 1, text: { title: `${sign(v.best.trump)} ${v.best.points}`, tone: v.best.trump < 0 ? "#6d6a5f" : SUITS[v.best.trump].color } });
  const preparing = stage === "prepare" && mine;
  const held = cards.map((id) => {
    const may = !!hand?.playable.includes(id), playing = stage === "play" && mine;
    return { id: `card-${id}`, face: String(id), label: cardName(id), pick: preparing || (playing && may) ? String(id) : undefined, selected: chosen.includes(id), fresh: match.front?.kitty?.includes(id), dim: playing && !may };
  });

  // The lowest promise that is still allowed with this trump.
  const least = (at: number) => preparing ? v.best!.points + (at === v.best!.trump ? 0 : 2) : !v.best ? v.minBid : v.best.points + (at < 0 && v.best.trump >= 0 ? 0 : 1);
  const picked = preparing && !plan.points ? v.best!.trump : plan.trump, points = Math.max(least(picked), plan.points);
  const possible = Array.from({ length: Math.max(0, MAX - least(picked) + 1) }, (_, i) => least(picked) + i);
  const trumps = <>
    <select aria-label={t("기루다")} value={picked} onChange={(event) => setPlan({ ...plan, trump: Number(event.target.value), points })}>
      {[0, 1, 2, 3, -1].map((at) => <option key={at} value={at} disabled={preparing && least(at) > MAX}>{trumpName(at)}</option>)}
    </select>
    <select aria-label={t("공약")} value={points} onChange={(event) => setPlan({ ...plan, trump: picked, points: Number(event.target.value) })}>
      {possible.map((value) => <option key={value} value={value}>{value}</option>)}
    </select>
  </>;
  const others = Array.from({ length: 53 }, (_, id) => id).filter((id) => !cards.includes(id)).sort((a, b) => (b === JOKER ? 99 : rankOf(b)) - (a === JOKER ? 99 : rankOf(a)));
  const mighty = picked === 0 ? 25 : 12, named = [mighty, JOKER].find((id) => others.includes(id));
  // Only what the list offers: the declarer may hold both the mighty and the joker.
  const friend = plan.friend && (!Number.isInteger(Number(plan.friend)) || others.includes(Number(plan.friend))) ? plan.friend : named === undefined ? "first" : String(named);
  const play = (card = chosen[0]) => { if (card !== undefined) void match.send({ type: "play", card, ...(leads && card === JOKER ? { suit } : {}), ...(leads && card === caller && callJoker ? { callJoker: true } : {}) }); };
  function pick(value: string) {
    const id = Number(value);
    if (preparing) match.toggle(id, 3);
    else if (id === card && !(leads && (id === JOKER || id === caller))) play();
    else match.choose([id]);
  }
  function toss(value: string) {
    const id = Number(value);
    // These two cards ask for one more choice when they lead.
    if (preparing || (leads && id !== card && (id === JOKER || id === caller))) pick(value);
    else play(id);
  }
  const friendText = !v.friend ? "–" : v.friend.kind === "card" ? short(v.friend.card) : t(v.friend.kind === "first" ? "초구 프렌드" : "노프렌드");
  const last = v.history.at(-1);
  const status = stage === "bid" && mine ? t("공약을 부르거나 패스해 주세요.")
    : preparing ? `${t("버릴 카드 세 장을 고르고 프렌드를 정해 주세요.")} (${chosen.length}/3)`
    : stage === "taken" && v.taken !== undefined ? `${name(v.taken)} · ${t("이번 판을 가져가요.")}`
    : stage === "play" && mine ? t(hand?.isFriend ? "당신이 프렌드예요. 낼 카드를 선택해 주세요." : "낼 카드를 선택해 주세요.")
    : waiting(match);
  return <TableMatch match={match} shape={CARD_TABLE} hand={{ cards: held, onPick: pick, onThrow: toss }} art={mightyArt} ground="club" things={things} bursts={bursts} status={status} onPick={pick} rules={RULES}
    info={[["판", `${v.round} / ${v.rounds}`], ["프렌드", friendText]]}
    note={(seat) => role(seat) || (v.bids[seat] === "pass" ? t("패스") : "")}
    round={last && { title: `${v.round}${t("번째 판 결과")}`, body: <>
      <p>{name(last.declarer)}{last.friend === null ? "" : `, ${name(last.friend)}`} · {sign(last.bid.trump)} {last.bid.points} · {t("모은 점수")} {last.points} · <strong>{t(last.points >= last.bid.points ? "공약 성공" : "공약 실패")}</strong></p>
      <div className="tg-sheet"><table><thead><tr><th>{t("참가자")}</th><th>{t("점수")}</th><th>{t("총점")}</th></tr></thead>
        <tbody>{seats.map((seat) => <tr key={seat} data-strong={last.gains[seat] > 0}><th>{name(seat)}</th><td>{last.gains[seat] > 0 ? "+" : ""}{last.gains[seat]}</td><td>{g.scores[seat]}</td></tr>)}</tbody></table></div>
    </> }}
    actions={mine && <>
      {stage === "bid" && <>
        {possible.length > 0 ? trumps : <button type="button" className="secondary-button" onClick={() => setPlan({ ...plan, trump: -1 })}>{t("노기루다")}</button>}
        <button type="button" className="primary-button" disabled={!active || !possible.length} onClick={() => void match.send({ type: "bid", trump: picked, points })}>{t("공약하기")}</button>
        <button type="button" className="secondary-button" disabled={!active} onClick={() => void match.send({ type: "pass" })}>{t("패스")}</button>
        {hand?.misdeal && !v.bids[match.seat] && <button type="button" className="secondary-button" disabled={!active} onClick={() => void match.send({ type: "misdeal" })}>{t("딜미스")}</button>}
      </>}
      {preparing && <>
        {trumps}
        <select aria-label={t("프렌드")} value={friend} onChange={(event) => setPlan({ ...plan, trump: picked, points, friend: event.target.value })}>
          <option value="first">{t("초구 프렌드")}</option><option value="none">{t("노프렌드")}</option>
          {others.map((id) => <option key={id} value={id}>{id === mighty ? `${t("마이티")} ` : ""}{short(id)}</option>)}
        </select>
        <button type="button" className="primary-button" disabled={!active || chosen.length !== 3}
          onClick={() => void match.send({ type: "prepare", bury: chosen, trump: picked, points, friend: friend === "first" || friend === "none" ? { kind: friend } : { kind: "card", card: Number(friend) } })}>{t("시작하기")}</button>
      </>}
      {stage === "play" && <>
        {leads && card === JOKER && SUITS.map((kind, at) => <button key={at} type="button" className="secondary-button tg-number" aria-label={t(kind.name)} aria-pressed={suit === at} onClick={() => setSuit(at)}>{kind.sign}</button>)}
        {leads && card === caller && v.trick.number !== 1 && <button type="button" className="secondary-button" aria-pressed={callJoker} onClick={() => setCallJoker(!callJoker)}>{t("조커 콜")}</button>}
        <button type="button" className="primary-button" disabled={!active || card === undefined} onClick={() => play()}>{t("카드 내기")}</button>
      </>}
    </>} />;
}
