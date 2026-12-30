"use client";
import { cardBack, felt, icon, numberCard, paper, write, type Art } from "@/features/perabel/games/table-game/paint";
import type { Icon } from "@/features/perabel/games/table-game/icons";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { fan, handPlaces, namePlate, seatPlace, trickPlace, type Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";

type Play = { seat: number; card: number; as?: "pirate" | "escape" };
type SkullView = {
  round: number; rounds: number; cards: number; bids: (number | null)[]; won: number[]; bonus: number[]; counts: number[];
  trick: Play[]; lead: number; taken?: number | null; history: { bid: number; won: number; points: number }[][];
};
type SkullHand = { cards: number[]; bid: number | null; playable: number[] };

const SUITS: { name: string; color: string; icon: Icon; paper?: string }[] = [
  { name: "앵무새", color: "#2c7d4f", icon: "bird" }, { name: "보물 지도", color: "#7a3f98", icon: "compass" },
  { name: "보물 상자", color: "#b57a08", icon: "gem" }, { name: "해골", color: "#20242b", icon: "skull", paper: "#dcdfe2" },
];
type Special = { name: string; color: string; icon: Icon };
const SPECIALS: (Special & { count: number })[] = [
  { name: "도망", color: "#5b87a8", icon: "flag", count: 5 }, { name: "해적", color: "#a8322d", icon: "swords", count: 5 },
  { name: "티그리스", color: "#c0641a", icon: "cat", count: 1 }, { name: "인어", color: "#1c8c93", icon: "waves", count: 2 },
  { name: "스컬킹", color: "#8a6410", icon: "crown", count: 1 }, { name: "보물", color: "#a77b13", icon: "gem", count: 2 },
  { name: "크라켄", color: "#6b2f6f", icon: "shell", count: 1 }, { name: "흰 고래", color: "#6d8593", icon: "fish", count: 1 },
];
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
function special(card: number): Special {
  let at = card - 56;
  for (const kind of SPECIALS) { if (at < kind.count) return kind; at -= kind.count; }
  return SPECIALS[0];
}
export const skullName = (card: number) => card < 56 ? `${SUITS[Math.floor(card / 14)].name} ${card % 14 + 1}` : special(card).name;

export const skullArt: Art = {
  ground: (c) => {
    felt(c, "#2b4f69", "#132838", "#e2c07a40");
    icon(c, "anchor", 500, 390, 250, { stroke: "#ffffff12", width: 1.4 });
  },
  face(c, face, height) {
    if (face === "back") return cardBack(c, height, "#1f2f3d", "#d9b466", "skull");
    const [id, as] = face.split("/"), card = Number(id);
    if (card < 56) {
      const suit = SUITS[Math.floor(card / 14)];
      return numberCard(c, height, String(card % 14 + 1), suit.color, (x, y, size) => icon(c, suit.icon, x, y, size, { stroke: suit.color, fill: `${suit.color}26` }), suit.paper);
    }
    const kind = special(card);
    paper(c, height, "#f8ecd0", kind.color);
    c.fillStyle = kind.color;
    c.beginPath();
    c.roundRect(6, 7, 88, 32, 6);
    c.fill();
    write(c, kind.name, 50, 24, 23, { color: "#fff8e6", max: 82 });
    icon(c, kind.icon, 50, height * 0.63, 58, { stroke: kind.color, fill: `${kind.color}30`, width: 1.5 });
    if (as) write(c, as === "pirate" ? "해적" : "도망", 50, height - 13, 17, { color: kind.color });
  },
};

export function SkullKingGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<SkullView, SkullHand>(props as TableGameProps<SkullView, SkullHand>);
  const { game: g, view: v, hand, t, active, mine, stage, picks, count, rel, seats, name } = match;
  const chosen = hand?.cards.includes(picks[0]) ? picks[0] : undefined;
  const bidding = stage === "bid";
  const things: Thing[] = [];
  for (const seat of seats) {
    const at = rel(seat), place = seatPlace(count, at), bid = v.bids[seat];
    if (at || !hand) things.push(...fan(`back-${seat}`, v.counts[seat], [place[0], place[1] - 0.5]));
    things.push(namePlate(seat, place, {
      title: name(seat), value: bid === null || bid === undefined ? bidding ? match.turn(seat) ? "?" : "✓" : "" : `${v.won[seat]} / ${bid}`, active: match.turn(seat),
    }));
  }
  v.trick.forEach(({ seat, card, as }, i) => {
    const [x, z] = trickPlace(count, rel(seat)), w = count > 6 ? 0.95 : 1.2;
    things.push({ id: `card-${card}`, kind: "card", face: as ? `${card}/${as}` : String(card), x, z, w, d: w * 1.4, layer: 2 + i, from: seatPlace(count, rel(seat)), glow: v.taken === seat, label: `${name(seat)}: ${t(skullName(card))}` });
  });
  hand?.cards.forEach((card, i) => {
    const may = hand.playable.includes(card);
    things.push({
      id: `card-${card}`, kind: "card", face: String(card), ...handPlaces(hand.cards.length, 1.3, 1.82)[i], w: 1.3, d: 1.82, from: [0, -1.6], lean: 12,
      pick: stage === "play" && mine && may ? String(card) : undefined, selected: chosen === card, dim: stage === "play" && mine && !may, label: t(skullName(card)),
    });
  });
  const play = (as?: "pirate" | "escape") => { if (chosen !== undefined) void match.send({ type: "play", card: chosen, ...(as ? { as } : {}) }); };
  function pick(value: string) {
    const card = Number(value);
    if (card === chosen && card !== TIGRESS) play();
    else match.choose([card]);
  }
  const last = v.history.at(-1);
  const status = bidding && mine ? t("이번 라운드에 몇 번 이길지 예상해 주세요.")
    : bidding && hand && hand.bid !== null ? `${t("내 예상")} ${hand.bid} · ${t("다른 참가자를 기다리고 있어요.")}`
    : stage === "taken" ? v.taken === null || v.taken === undefined ? t("이번 판은 아무도 가져가지 않아요.") : `${name(v.taken)} · ${t("이번 판을 가져가요.")}`
    : stage === "play" && mine ? t(chosen === TIGRESS ? "티그리스를 해적과 도망 중에서 골라 주세요." : "낼 카드를 선택해 주세요.") : waiting(match);
  return <TableMatch match={match} art={skullArt} ground="sea" things={things} status={status} onPick={pick} rules={RULES}
    info={[["라운드", `${v.round} / ${v.rounds}`]]}
    note={(seat) => v.bids[seat] === null || v.bids[seat] === undefined ? "" : `${t("예상")} ${v.bids[seat]} · ${t("승")} ${v.won[seat]}`}
    round={last && { title: `${v.round}${t("라운드 결과")}`, body: <div className="tg-sheet"><table>
      <thead><tr><th>{t("참가자")}</th><th>{t("예상")}</th><th>{t("승")}</th><th>{t("점수")}</th><th>{t("총점")}</th></tr></thead>
      <tbody>{seats.map((seat) => <tr key={seat} data-strong={last[seat].bid === last[seat].won}><th>{name(seat)}</th><td>{last[seat].bid}</td><td>{last[seat].won}</td><td>{last[seat].points > 0 ? "+" : ""}{last[seat].points}</td><td>{g.scores[seat]}</td></tr>)}</tbody>
    </table></div> }}
    actions={mine && (bidding
      ? Array.from({ length: v.cards + 1 }, (_, bid) => <button key={bid} type="button" className="secondary-button tg-number" disabled={!active} onClick={() => void match.send({ type: "bid", bid })}>{bid}</button>)
      : stage === "play" && (chosen === TIGRESS
        ? <><button type="button" className="primary-button" disabled={!active} onClick={() => play("pirate")}>{t("해적으로 내기")}</button>
          <button type="button" className="secondary-button" disabled={!active} onClick={() => play("escape")}>{t("도망으로 내기")}</button></>
        : <button type="button" className="primary-button" disabled={!active || chosen === undefined} onClick={() => play()}>{t("카드 내기")}</button>))} />;
}
