"use client";
import { useState } from "react";
import { dixitArt } from "@/features/perabel/games/dixit/dixit-art";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { heldCards, namePlate, openCards, type Thing } from "@/features/perabel/games/table-game/things";
import { useTableGame, type TableGameProps } from "@/features/perabel/games/table-game/use-table-game";
import { seatColor } from "@/features/perabel/shared/game-catalog";

type DixitView = {
  round: number; target: number; storyteller: number; clue: string; done: number[]; table: { card: number; owner?: number; votes?: number[] }[]; gains: number[]; left: number;
};
type DixitHand = { cards: number[]; played: number[]; vote: number | null };
const DEEP = 9.6;
const RULES = [
  "차례마다 한 사람이 이야기꾼이 돼요. 이야기꾼은 카드 한 장을 고르고 그림에 어울리는 짧은 이야기를 적어요.",
  "다른 사람들은 손패에서 그 이야기와 가장 어울리는 카드를 내요. 세 명이면 두 장씩 내요.",
  "섞어서 펼친 카드 중 이야기꾼의 카드가 무엇인지 투표해요. 내 카드에는 투표할 수 없어요.",
  "모두 맞히거나 아무도 못 맞히면 이야기꾼을 뺀 모두가 2점을 받아요.",
  "일부만 맞히면 이야기꾼과 맞힌 사람이 3점씩 받아요.",
  "내 카드가 표를 받으면 한 표마다 1점을 받아요. 목표 점수에 먼저 도착하면 이겨요.",
];

export function DixitGame(props: TableGameProps<unknown, unknown>) {
  const match = useTableGame<DixitView, DixitHand>(props as TableGameProps<DixitView, DixitHand>);
  const { game: g, view: v, hand, t, active, mine, stage, picks, count, name, rel, seats } = match;
  const [text, setText] = useState("");
  const telling = stage === "clue" && mine, matching = stage === "match" && mine, voting = stage === "vote" && mine;
  const needed = matching && count === 3 ? 2 : 1, chosen = picks.filter((card) => telling || matching ? hand?.cards.includes(card) : false);
  const choice = voting && v.table[picks[0]] ? picks[0] : undefined, shown = v.table.some(({ owner }) => owner !== undefined);
  const things: Thing[] = [{
    id: "clue", kind: "plate", x: 0, z: -2.62, w: 9.3, d: 0.8, layer: 1,
    text: { title: v.clue ? `“${v.clue}”` : t("이야기를 기다리고 있어요."), sub: `${t("이야기꾼")} · ${name(v.storyteller)}`, tone: seatColor(v.storyteller), active: !!v.clue },
  }];
  // The others sit behind the pictures, each with what is left of their six cards.
  const others = seats.filter((seat) => rel(seat) || !hand).sort((a, b) => rel(a) - rel(b)), wide = Math.min(2.4, 9.6 / others.length - 0.12);
  others.forEach((seat, i) => {
    const x = (i - (others.length - 1) / 2) * (wide + 0.12), given = v.done.includes(seat) ? count === 3 && seat !== v.storyteller ? 2 : 1 : 0;
    const place = { at: [x, -DEEP / 2 + 0.45] as [number, number], turn: 180, name: [x, 0] as [number, number] };
    things.push(...match.hands
      ? openCards(match.hands[seat].cards.map((card, k) => ({ id: `card-${card}`, face: String(card), label: `${name(seat)}: ${t("그림")} ${k + 1}` })), place, { w: 0.6, d: 0.9, deep: DEEP })
      : heldCards(`back-${seat}`, 6 - given, place, { w: 0.6, d: 0.9 }));
    things.push(namePlate(seat, [x, -DEEP / 2 + 1.05], { title: name(seat), value: String(g.scores[seat]), active: match.turn(seat) }, wide));
  });
  const rows = v.table.length > 4 ? 2 : 1, perRow = Math.ceil(v.table.length / rows), w = 2.05, d = w * 1.5;
  v.table.forEach(({ card, owner, votes }, i) => {
    const row = Math.floor(i / perRow), inRow = row === rows - 1 ? v.table.length - row * perRow : perRow;
    const x = (i % perRow - (inRow - 1) / 2) * (w + 0.3), z = rows > 1 ? -0.6 + row * 3.32 : 0.75, own = hand?.played.includes(card);
    things.push({
      id: `card-${card}`, kind: "card", face: String(card), x, z, w, d, layer: 3, from: [0, 0.6], pick: voting && !own ? `v${i}` : undefined, selected: choice === i,
      dim: voting && own, glow: shown && owner === v.storyteller, label: `${t("그림")} ${i + 1}${own ? `, ${t("내 카드")}` : ""}`,
    });
    if (owner !== undefined) things.push({
      id: `owner-${i}`, kind: "plate", x, z: z + d / 2 - 0.1, w: w + 0.2, d: 0.62, layer: 9,
      text: { title: name(owner), sub: votes?.length ? `${t("표")}: ${votes.map(name).join(", ")}` : t("표 없음"), tone: seatColor(owner), active: owner === v.storyteller },
    });
    else if (hand?.vote === i) things.push({ id: "vote", kind: "plate", x, z: z + d / 2, w: 1.5, d: 0.42, layer: 9, text: { title: t("내 투표"), active: true } });
  });
  // While the middle is empty, the chosen card is shown there large enough to look at.
  const large = !v.table.length ? chosen.at(-1) ?? hand?.played.at(-1) : undefined;
  if (large !== undefined) things.push({ id: "large", kind: "card", face: String(large), x: 0, z: 1.2, w: 3.8, d: 5.7, layer: 2, label: t("고른 그림") });
  else if (!v.table.length && v.done.length) v.done.forEach((seat, i) => things.push({ id: `given-${seat}`, kind: "card", face: "back", down: true, x: (i - (v.done.length - 1) / 2) * 0.9, z: 0.9, w: 1.5, d: 2.25, layer: 2 + i, turn: (i * 37) % 14 - 7, from: [0, -4] }));
  const cards = match.front?.cards.map((card, i) => ({ id: `card-${card}`, face: String(card), label: `${t("그림")} ${i + 1}`, pick: telling || matching ? String(card) : undefined, selected: chosen.includes(card) })) ?? [];

  const vote = () => { if (choice !== undefined) void match.send({ type: "vote", choice }); };
  const status = telling ? t("카드를 고르고 어울리는 이야기를 적어 주세요.")
    : matching ? `${t("이야기와 어울리는 카드를 골라 주세요.")} (${chosen.length}/${needed})`
    : voting ? t("이야기꾼의 카드라고 생각하는 그림에 투표하세요.") : waiting(match);
  return <TableMatch match={match} shape={{ deep: DEEP, tilt: 0.5 }} art={dixitArt} ground="dream" things={things} status={status} rules={RULES}
    hand={{ cards, ratio: 1.5, onPick: (value) => match.toggle(Number(value), needed), onThrow: (value) => { if (!chosen.includes(Number(value))) match.toggle(Number(value), needed); } }}
    onPick={(value) => { if (Number(value.slice(1)) === choice) vote(); else match.choose([Number(value.slice(1))]); }}
    info={[["라운드", String(v.round)], ["목표 점수", String(v.target)]]}
    note={(seat) => stage === "roundEnd" || g.phase === "finished" ? `+${v.gains[seat]}` : seat === v.storyteller ? t("이야기꾼") : v.done.includes(seat) ? t("제출 완료") : ""}
    actions={mine && <>
      {telling && <form className="table-buttons" style={{ width: "100%" }} onSubmit={(event) => {
        event.preventDefault();
        void match.send({ type: "clue", text, cards: chosen }).then((done) => { if (done) setText(""); });
      }}>
        <input type="text" value={text} maxLength={60} placeholder={t("그림에 어울리는 이야기")} aria-label={t("그림에 어울리는 이야기")} onChange={(event) => setText(event.target.value)} />
        <button className="primary-button" disabled={!active || !text.trim() || chosen.length !== 1}>{t("이야기하기")}</button>
      </form>}
      {matching && <button type="button" className="primary-button" disabled={!active || chosen.length !== needed} onClick={() => void match.send({ type: "match", cards: chosen })}>{t("카드 내기")}</button>}
      {voting && <button type="button" className="primary-button" disabled={!active || choice === undefined} onClick={vote}>{t("투표하기")}</button>}
    </>} />;
}
