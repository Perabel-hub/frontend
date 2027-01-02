"use client";
import { useEffect, useState } from "react";
import { useLanguage, useTranslation } from "@/features/i18n/language-provider";
import { holdPictures, loadPictures, picturesReady } from "@/features/perabel/games/skullking/skull-pictures";
import { SKULL_TABLE, START, TURN, dialAt, leadSuit, rank, skullHold, skullSeat, skullTrick } from "@/features/perabel/games/skullking/skull-places";
import { skullArt, skullName } from "@/features/perabel/games/skullking/skull-art";
import { signed, useSkullShow, type Play, type Scored, type WonTrick } from "@/features/perabel/games/skullking/skull-show";
import { SkullRanking, skullScenery } from "@/features/perabel/games/skullking/skull-ranking";
import { useTurnSound } from "@/features/perabel/games/skullking/use-turn-sound";
import { SkullStanding } from "@/features/perabel/games/skullking/skull-standing";
import { entryOf, landing } from "@/features/perabel/games/skullking/skull-duels";
import { BURN } from "@/features/perabel/games/skullking/effects/timings";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import "@/features/perabel/games/skullking/skullking.css";
import { TableMatch, waiting } from "@/features/perabel/games/table-game/table-match";
import { heldCards, namePlate, openCards, ownHand, type Cloth, type Thing } from "@/features/perabel/games/table-game/things";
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
/** Every card is painted once, so the figures on them have to be there before the game. */
export function SkullKingGame(props: TableGameProps<unknown, unknown>) {
  const t = useTranslation(), [ready, setReady] = useState(picturesReady);
  useEffect(() => {
    let open = true;
    const release = holdPictures();
    void loadPictures().then(() => { if (open) setReady(true); });
    return () => { open = false; release(); };
  }, []);
  return ready ? <SkullKing {...props} /> : <p role="status" aria-live="polite">{t("게임 화면을 불러오는 중이에요.")}</p>;
}
function SkullKing(props: TableGameProps<unknown, unknown>) {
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
    ...v, id: g.id, stage, finished: g.phase === "finished", title: `${v.round} / ${v.rounds}`, w: skullTrick(count, 0).w,
    sealed: seats.map((seat) => { const bid = v.bids[seat]; return bid === null || bid === undefined ? !bidding || match.turn(seat) ? null : (match.hands?.[seat].bid ?? (rel(seat) ? null : hand?.bid) ?? null) === null ? "hidden" : "known" : "known"; }), scores: g.scores, viewer: match.seat, lies: (seat) => skullTrick(count, rel(seat)).at,
    seats: seats.map((seat) => ({ seat, place: skullSeat(count, rel(seat)), name: name(seat), foot: (score: number) => foot(seat, score) })),
  });
  const things: Thing[] = [...show.things];
  for (const seat of seats) {
    const at = rel(seat), place = skullSeat(count, at), bid = v.bids[seat], secret = match.hands?.[seat].bid;
    if (match.hands) things.push(...openCards(match.hands[seat].cards.slice(0, show.dealt).map((id) => ({ id: `card-${id}`, face: String(id), label: `${name(seat)}: ${t(skullName(id))}` })), place));
    else if (at || !hand) things.push(...heldCards(`back-${seat}`, Math.min(show.dealt, v.counts[seat]), place, skullHold(count, at)));
    // While the points are counted the plates belong to the show.
    if (!show.counting) things.push(namePlate(seat, place.name, {
      title: name(seat), foot: foot(seat), flag: bidding && seat === v.lead ? "START" : undefined, value: bid === null || bid === undefined ? bidding ? match.turn(seat) ? "?" : secret === null || secret === undefined ? "✓" : `✓ ${secret}` : "" : `${v.won[seat] - Number(show.pending === seat)} / ${bid}`, active: match.turn(seat) || (show.decided && v.taken === seat),
    }));
  }
  v.trick.forEach(({ seat, card, as }, i) => {
    const { at: [x, z], w } = skullTrick(count, rel(seat));
    things.push({ id: `card-${card}`, kind: "card", face: as ? `${card}/${as}` : String(card), x, z, w, d: w * 1.4, layer: 2 + i, from: rel(seat) || !hand ? skullSeat(count, rel(seat)).at : ownHand(), label: `${name(seat)}: ${t(skullName(card))}`, was: as && { face: String(card), tone: BURNS[as], ...BURN }, entry: entryOf({ card, as }), ...show.carried({ seat, card, as }, i) });
  });
  const cards = match.front?.cards.map((card, i) => {
    const may = !!hand?.playable.includes(card), playing = stage === "play" && mine;
    return { id: `card-${card}`, face: String(card), label: t(skullName(card)), pick: playing && may ? String(card) : undefined, selected: chosen === card, dim: playing && !may, away: i >= show.dealt };
  }) ?? [];
  const play = (as: "pirate" | "escape" | undefined, card: number) => void match.send({ type: "play", card, ...(as ? { as } : {}) });
  const { sound } = show;
  function pick(value: string) {
    const card = Number(value);
    if (card === chosen) { put(card); return; }
    sound.play("pick");
    if (chosen !== undefined) sound.play("unpick", { wait: 45, loud: 0.7 });
    match.choose([card]);
  }
  /** The Tigress first asks what she should be. */
  function put(card: number) { sound.play(card === TIGRESS ? "press" : "pick"); if (card === TIGRESS) setAsking(turn); else play(undefined, card); }
  const turning = asking === turn && stage === "play" && mine && active && !!hand?.playable.includes(TIGRESS);
  useTurnSound({ sound, game: g, lands: v.trick.length ? landing(v.trick[v.trick.length - 1]) : 0, due: mine && !show.dealing && (stage === "play" || bidding) ? `${g.id}/${v.round}/${stage}/${v.counts.join()}` : null, ticking: mine && !match.paused });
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
  return <TableMatch match={match} shape={SKULL_TABLE} hand={{ cards, lively: true, onPick: pick, onThrow: (value) => put(Number(value)), onHover: () => sound.play("hover") }} art={art} ground="none" cloth={cloth} things={things} cue={show.cue} finale={show.finale} dial={dial} resign={false} silent status={status} onPick={pick}
    info={[["라운드", `${v.round} / ${v.rounds}`, true]]}
    ranking={{ title: "최종 순위", scenery: skullScenery, body: <SkullRanking id={g.id} standings={rank(g.scores)} rounds={v.history.length} viewerId={match.viewerId} sound={sound}
      rows={seats.map((seat) => ({ id: g.players[seat], name: name(seat), score: g.scores[seat], exact: v.history.filter((round) => round[seat].bid === round[seat].won).length }))} /> }}
    note={(seat) => v.bids[seat] === null || v.bids[seat] === undefined ? "" : `${t("예상")} ${v.bids[seat]} · ${t("승")} ${v.won[seat]}`}
    show={<>
      {bidding && mine && !show.dealing && <section className="skull-bid" aria-label={t("이번 라운드에 몇 번 이길지 예상해 주세요.")}>
        <strong>{t("이번 라운드에 몇 번 이길지 예상해 주세요.")}</strong>
        <div>{bidRows.map((row) => <div key={row[0]}>{row.map((bid) => <button key={bid} type="button" disabled={!active} onPointerDown={() => sound.play("bidPick")} onClick={() => { sound.play("bidSet"); void match.send({ type: "bid", bid }); }}>{bid}</button>)}</div>)}</div>
      </section>}
      {show.resting && <SkullStanding id={`${g.id}/${v.round}/standing`} viewerId={match.viewerId} rows={seats.map((seat) => ({ id: g.players[seat], name: name(seat), score: g.scores[seat], points: v.scored?.seats[seat].points ?? 0 }))} />}
      {turning && <GameDialog title={t("티그리스를 무엇으로 낼까요?")} className="skull-roles" photo="skullking" onClose={() => setAsking(null)}>
        <div className="skull-choices">{roles.map(([as, label, effect]) => <button key={as} type="button" data-as={as} onClick={() => { sound.play("press"); setAsking(null); play(as, TIGRESS); }}>
          <span className="skull-role-card" style={{ backgroundImage: pictureUrl(art, `role/${as}`, () => paintFace(art, { id: as, kind: "card", face: `${TIGRESS}/${as}`, x: 0, z: 0, w: 2.2, d: 3.08 })) }} />
          <strong>{t(label)}</strong><small>{t(effect)}</small>
        </button>)}</div>
      </GameDialog>}
    </>} />;
}
