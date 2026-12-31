"use client";
import { useState } from "react";
import { cardBack, felt, heroCard, icon, numberCard, RANKS, SERIF, write, type Art } from "@/features/perabel/games/table-game/paint";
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

const ONE = 52;
const SUITS = [{ name: "옥", sign: "玉", color: "#1f7a4d" }, { name: "검", sign: "劍", color: "#23272e" }, { name: "탑", sign: "塔", color: "#2459a6" }, { name: "별", sign: "星", color: "#bd2f2a" }];
const SPECIALS = [{ name: "참새", sign: "雀", color: "#9a6b12", value: "1" }, { name: "개", sign: "狗", color: "#3d5f8c" }, { name: "봉황", sign: "鳳", color: "#b3421f" }, { name: "용", sign: "龍", color: "#1e6b4b" }];
const COMBOS: Record<string, string> = { dog: "개", single: "싱글", pair: "페어", triple: "트리플", stairs: "연속 페어", fullHouse: "풀하우스", straight: "스트레이트", four: "포카드 폭탄", flush: "스트레이트 플러시 폭탄" };
const CALLS = { tichu: "티츄", grand: "라지 티츄" };
const RULES = [
  "마주 앉은 두 사람이 한 팀이에요. 카드를 먼저 모두 내는 것이 목표예요.",
  "카드를 받은 뒤 다른 세 사람에게 한 장씩 건네요.",
  "싱글, 페어, 트리플, 연속 페어, 풀하우스, 다섯 장 이상의 스트레이트를 낼 수 있고, 같은 종류의 더 높은 조합만 이길 수 있어요.",
  "같은 숫자 네 장이나 같은 무늬의 스트레이트는 폭탄이에요. 차례가 아니어도 낼 수 있고 모든 조합을 이겨요.",
  "참새를 가진 사람이 먼저 시작해요. 참새를 내며 숫자를 부르면 그 숫자를 낼 수 있는 사람은 꼭 내야 해요.",
  "개는 차례를 우리 편에게 넘겨요. 봉황은 아무 카드나 대신하고, 용은 가장 높은 싱글이지만 얻은 카드를 상대에게 줘야 해요.",
  "5는 5점, 10과 K는 10점, 용은 25점, 봉황은 -25점이에요. 한 팀이 1등과 2등을 모두 하면 200점을 받아요.",
  "첫 카드를 내기 전에 티츄를 부르면 100점, 여덟 장만 보고 라지 티츄를 부르면 200점을 걸어요. 1등으로 나가면 얻고 아니면 잃어요.",
];
const rankOf = (card: number) => card % 13 + 2;
const rankName = (rank: number) => RANKS[rank] ?? String(rank);

export const tichuArt: Art = {
  ground: (c, _, height) => {
    felt(c, "#7c3430", "#3a1312", "#e9c27a4d", height);
    write(c, "龍", 380, height / 2, 190, { color: "#ffe6b012", font: SERIF });
    write(c, "鳳", 620, height / 2, 190, { color: "#ffe6b012", font: SERIF });
  },
  face(c, face, height) {
    if (face === "back") return cardBack(c, height, "#8a2e27", "#e8c178", "flame");
    const card = Number(face);
    if (card < ONE) {
      const suit = SUITS[Math.floor(card / 13)];
      return numberCard(c, height, rankName(rankOf(card)), suit.color, (x, y, size) => write(c, suit.sign, x, y + size * 0.05, size, { color: suit.color, font: SERIF, weight: 900 }));
    }
    const kind = SPECIALS[card - ONE];
    const animal = card === ONE ? "bird" : card === ONE + 1 ? "dog" : null;
    heroCard(c, height, {
      name: kind.name, color: kind.color,
      picture: (x, y, size, ink) => animal ? icon(c, animal, x, y, size, { stroke: ink, fill: `${ink}30`, width: 1.4 }) : write(c, kind.sign, x, y, size, { color: ink, font: SERIF, weight: 900 }),
      corner: (x, y, size, ink) => write(c, kind.value ?? kind.sign, x, y + 1, size, { color: ink, font: SERIF, weight: 900 }),
    });
  },
};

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
  return <TableMatch match={match} shape={CARD_TABLE} hand={{ cards: held, onPick: (value) => match.toggle(Number(value), passing ? 3 : Infinity), onThrow: toss }} art={tichuArt} ground="silk" things={things} status={status} open={choosing} rules={RULES}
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
