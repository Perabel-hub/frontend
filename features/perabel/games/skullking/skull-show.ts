import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { aftermath, pactsOf, prizeOf, rimsOf } from "@/features/perabel/games/skullking/skull-cue";
import { scoreOf, useSkullSound, type Score } from "@/features/perabel/games/skullking/skull-sound";
import { useEntrance } from "@/features/perabel/room/room-entrance";
import { clock } from "@/features/perabel/shared/effects/clock";
import { pilePlace, rank, type SkullSeat } from "@/features/perabel/games/skullking/skull-places";
import { beastOf, duels, kindOf, landing } from "@/features/perabel/games/skullking/skull-duels";
import { useSkullVoice } from "@/features/perabel/games/skullking/skull-voice";
import type { Seal, SkullCue } from "@/features/perabel/games/skullking/effects/scenes";
import { DEAL_FLY, DEAL_SQUARE, FINAL_MS, ROUND_MS, START_MS, STRIKE_MS } from "@/features/perabel/games/skullking/effects/timings";
import { countPlace, namePlate, pointPlate, type PlateText, type Thing } from "@/features/perabel/games/table-game/things";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";

export type Play = { seat: number; card: number; as?: "pirate" | "escape" };
/** A trick somebody took: the card that took it, and the cards that brought a bonus. */
export type WonTrick = { card: number; as?: Play["as"]; bonus: { card: number; points: number }[] };
export type Scored = { round: number; cards: number; seats: { bid: number; won: number; points: number; extra: number; tricks: WonTrick[] }[] };
type Table = {
  id: string; stage: string; finished: boolean; round: number; /** How many cards everybody gets in this round. */ cards: number; /** Who plays the first card. */ lead: number; /** Written on the map at the beginning of the round. */ title: string; counts: number[]; won: number[]; trick: Play[]; taken?: number | null; tricks?: WonTrick[][]; scored?: Scored;
  scores: number[]; /** Who has bid, and whether the viewer may see what. */ sealed: ("hidden" | "known" | null)[]; seats: { seat: number; place: SkullSeat; name: string; foot: (score: number) => PlateText["foot"] }[]; viewer: number;
  /** Where a seat plays its card, and how wide it is there. */
  lies: (seat: number) => [number, number]; w: number;
};

/** How long everybody looks at the cards of a full trick, at least until what the last one set off is over, before its winner is shown, and at the winner before the bonuses. */
const LOOK = 1900, SETTLED = 100, WON = 900;
/** Where wax lies on a plate: on what has been bid, or beside it for somebody who may read it. */
const VALUE = [0.98, -0.27] as const, CORNER = [1.2, -0.56] as const;
const PILE = 0.42, COUNTED = 0.58;
const faceOf = ({ card, as }: { card: number; as?: string }) => as ? `${card}/${as}` : String(card);
const sumOf = (bonus: WonTrick["bonus"]) => bonus.reduce((sum, { points }) => sum + points, 0);
export const signed = (points: number) => points > 0 ? `+${points}` : points < 0 ? `−${-points}` : "0";
/** How long it takes from one card of a player to the next, so that a deal of any round takes about as long. */
export const dealBeat = (cards: number) => Math.round(Math.min(110, 560 / Math.max(1, cards)));
/** What happens on the table after a trick and after a round: cards go to whoever took them, and points are counted one card at a time. */
export function useSkullShow({ id, stage, finished, round, cards, lead, title, sealed, w, counts, won, trick, taken, tricks, scored, scores, seats, viewer, lies }: Table) {
  const skull = useSkullSound(), voice = useSkullVoice(skull), still = !!useReducedMotion();
  // The doors only open when a game begins, never for somebody who comes back to it.
  const { phase: doors } = useEntrance(), [begins] = useState(doors !== null && round === 1), shut = begins && (doors === "closing" || doors === "closed");
  const dealKey = stage === "bid" && round > 0 && !shut ? `${id}/${round}/deal` : null, lead0 = round === 1 ? START_MS - 250 : ROUND_MS - 250, beat = dealBeat(cards);
  const waitsDeal = [lead0 + DEAL_SQUARE + DEAL_FLY, ...Array<number>(Math.max(0, cards - 1)).fill(beat), 260], dealStep = useSteps(dealKey, waitsDeal, begins && !still ? 0 : waitsDeal.length);
  const dealing = shut || (dealKey !== null && dealStep < waitsDeal.length), dealt = shut ? 0 : dealing ? Math.min(cards, dealStep) : Infinity;
  const winner = stage === "taken" && taken !== null && taken !== undefined ? taken : null, last = winner === null ? undefined : tricks?.[winner].at(-1), bonus = last?.bonus ?? [];
  // First the cards just lie there, then the winner is shown, then every card that brings a bonus, and last all of them go to the winner.
  const takenKey = stage === "taken" && trick.length ? `${id}/${round}/${counts.join()}` : null;
  const fight = duels(trick, round), step = useSteps(takenKey, [Math.max(LOOK, fight.settled + SETTLED), WON, ...bonus.slice(1).map(() => 260), ...(bonus.length ? [500] : [])], 0);
  const decided = step > 0, paid = Math.max(0, step - 1), gathered = winner !== null && step >= bonus.length + 2;
  const sunk = stage === "taken" && taken === null && trick.length > 0 && decided;

  // Only a kraken drags the cards down; those that the whale has emptied of numbers are just lost.
  const beast = sunk ? beastOf(trick) : undefined, drags = beast && kindOf(beast) === "kraken" ? beast : undefined;
  const counting = scored && (stage === "scored" || finished) ? scored : null, most = counting ? Math.max(0, ...counting.seats.map(({ tricks }) => tricks.length)) : 0;
  const scoreKey = counting && `${id}/${counting.round}/score`, waits = [600, ...Array<number>(most).fill(420), 1500, ...(finished ? [1700, FINAL_MS] : [])];
  const at = useSteps(scoreKey, waits), verdict = at > most, total = at > most + 1, [skipped, setSkipped] = useState<string | null>(null), crowning = finished && at === most + 3 && skipped !== scoreKey;
  // Loot that was taken by somebody else ties two players together until the bids are decided.
  const roundKey = `${id}/${round}`, [pacts, setPacts] = useState<{ key: string; of: Record<string, [number, number][]> }>({ key: roundKey, of: {} });
  if (pacts.key !== roundKey) setPacts({ key: roundKey, of: {} });
  else if (winner !== null && takenKey && !pacts.of[takenKey] && pactsOf(trick, winner).length) setPacts({ key: roundKey, of: { ...pacts.of, [takenKey]: pactsOf(trick, winner) } });
  useEffect(() => {
    if (!crowning) return;
    const skip = () => setSkipped(scoreKey);
    addEventListener("pointerdown", skip); addEventListener("keydown", skip);
    return () => { removeEventListener("pointerdown", skip); removeEventListener("keydown", skip); };
  }, [crowning, scoreKey]);

  const own = counting?.seats[viewer], hit = own ? own.bid === own.won : !!counting?.seats.some(({ bid, won }) => bid === won);
  const extraNow = !!counting && at > 0 && at <= most && counting.seats.some(({ tricks }) => !!tricks[at - 1]?.bonus.length);
  const ties = counting ? Object.values(pacts.key === roundKey ? pacts.of : {}).flat().map(([a, b]) => ({ a, b, end: [a, b].every((seat) => counting.seats[seat].bid === counting.seats[seat].won) ? "paid" as const : "lost" as const })) : [];
  const plate = (seat: number) => seats[seat].place.name, across = (seat: number) => lies(seat)[0];
  const played = trick.length ? `${round}/${trick.map(({ card }) => card).join()}` : "", newest = trick.at(-1), { struck } = fight, known = useRef(played), heard = useRef<(() => void)[]>([]);
  const aside = aftermath(trick, lies, w, `${roundKey}/${trick.length}`), hush = () => { for (const stop of heard.current) stop(); heard.current = []; };
  const say = (name: Score, x = 0, wait = 0) => { if (!still || !wait) heard.current.push(skull.play(name, { x, wait })); };
  useEffect(() => {
    if (known.current === played) return;
    known.current = played;
    if (!newest) return;
    hush();
    const x = across(newest.seat), lands = landing(newest);
    voice.say(newest);
    // A number still lands when the next card is on its way already. Only the long shows make room.
    if (newest.card < 56) skull.play(scoreOf(newest), { x }); else say(scoreOf(newest), x);
    if (newest.card < 56 && newest.card % 14 === 13) say("fourteen", x);
    for (const scene of aside) say(scene.kind === "rival" ? scene.last === "whale" ? "rivalWhale" : "rivalKraken" : scene.kind === "cut" ? "cut" : "washed", x, scene.kind === "washed" ? scene.wait : 0);
    if (struck) {
      const prey = [...fight.strikes.values()].at(-1)?.on.length ?? 1, name = struck as "net" | "claw" | "swirl" | "siren";
      for (let i = 0; i < (name === "siren" ? 1 : prey); i++) say(name, x, lands + 80 + i * STRIKE_MS);
      if (name === "claw" && prey > 1) say("clawEnd", x, lands + 80 + prey * STRIKE_MS);
    }
  }, [played]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (winner === null || !decided) return;
    const x = across(winner), kind = last && kindOf(last);
    if (gathered) { skull.play("gather", { x: plate(winner)[0] }); if (bonus.length) skull.play("purse", { x: plate(winner)[0], wait: 220 }); if (pactsOf(trick, winner).length) skull.play("pact", { wait: 250 }); }
    else if (!paid) { skull.play("won", { x }); if (kind === "pirate") skull.play("wonPirate", { x }); else if (kind === "mermaid") skull.play("wonMermaid", { x }); else if (kind === "king") skull.play("wonKing", { x }); else if (kind) skull.play("wonFlag", { x }); }
    else skull.play("bonus", { step: paid - 1, x });
  }, [takenKey, step]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sunk) skull.play(drags ? "swallow" : "lost"); }, [sunk, skull]); // eslint-disable-line react-hooks/exhaustive-deps
  const wax = sealed.filter(Boolean).length, before = useRef({ key: roundKey, wax, stage });
  useEffect(() => {
    const old = before.current;
    before.current = { key: roundKey, wax, stage };
    if (old.key !== roundKey) return;
    if (stage === "bid" && wax > old.wax) skull.play("seal");
    else if (stage === "play" && old.stage === "bid") skull.play("unseal");
  }, [roundKey, wax, stage, skull]);
  useEffect(() => {
    if (!dealKey || dealStep || still) return;
    const stops = [skull.play(round === 1 ? "start" : "round"), skull.play("shuffle", { wait: lead0 }), ...Array.from({ length: cards }, (_, i) => clock.after(lead0 + DEAL_SQUARE + i * beat + 130, () => skull.play("dealt", { x: Math.sin(i * 2) * 3, loud: i === cards - 1 ? 1.4 : 0.9 })))];
    return () => { if (stops.length) for (const stop of stops) stop(); };
  }, [dealKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (at < 0) return;
    if (!at) skull.play("slide");
    else if (at <= most) { skull.play("count", { step: at - 1 }); if (extraNow) skull.play("bonus", { step: 0, wait: 60, loud: 0.8 }); }
    else if (at === most + 1) { const mine = own ?? counting?.seats.find(({ bid, won }) => bid === won); skull.play(hit ? mine?.bid === 0 ? "zero" : "hit" : "miss"); for (const end of new Set(ties.map(({ end }) => end))) skull.play(end === "paid" ? "pactPaid" : "pactLost"); }
    else if (at === most + 2) { skull.play("total"); if (!finished) skull.play("climb", { wait: 950 }); }
    else if (crowning) heard.current.push(skull.play("final"));
  }, [scoreKey, at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (skipped) hush(); }, [skipped]);

  const cue: SkullCue = { id: roundKey, scenes: [...aside], rims: gathered || sunk ? [] : rimsOf(trick, w, decided && winner !== null && last && trick.some((play) => kindOf(play) === "whale") ? last.card : undefined), skip: skipped !== null && skipped === scoreKey,
    seals: counting || shut ? [] : sealed.flatMap((how, seat): Seal[] => { const [x, z] = plate(seat), spot = how === "known" ? CORNER : VALUE; return how ? [{ seat, at: [x + spot[0], z + spot[1]], open: stage !== "bid" }] : []; }) };
  if (dealKey) {
    if (round === 1) cue.scenes.push({ kind: "start", id: "start", fresh: begins }); else cue.scenes.push({ kind: "round", id: "round", text: title, first: seats[lead].place.at, wait: 0 });
    cue.scenes.push({ kind: "deal", id: "deal", fresh: begins, to: seats.map(({ place }) => place.at), from: lead, cards, beat, wait: lead0 });
  }
  if (winner !== null && decided) {
    const key = `${takenKey}`, goal = pilePlace(seats[winner].place, won[winner] - 1);
    cue.scenes.push({ kind: "won", id: `${key}/won`, at: lies(winner), w, who: last ? kindOf(last) : null, from: trick.filter(({ seat }) => seat !== winner).map(({ seat }) => lies(seat)), to: goal, silver: trick.some((play) => kindOf(play) === "whale") });
    bonus.slice(0, paid).forEach((one, nth) => cue.scenes.push({ kind: "prize", id: `${key}/prize-${one.card}`, prize: prizeOf(one, lies(trick.find(({ card }) => card === one.card)?.seat ?? winner)), to: plate(winner), nth }));
    if (gathered) { cue.scenes.push({ kind: "home", id: `${key}/home`, to: goal, rich: bonus.length }); pactsOf(trick, winner).forEach(([a, b]) => cue.scenes.push({ kind: "pact", id: `${key}/pact-${a}`, from: plate(a), to: plate(b), end: "made" })); }
  }
  if (counting && verdict) {
    for (const { seat } of seats) { const { bid, won } = counting.seats[seat]; cue.scenes.push({ kind: "bid", id: `bid-${seat}`, at: plate(seat), result: bid !== won ? "miss" : bid ? "hit" : "zero" }); }
    ties.forEach(({ a, b, end }, i) => cue.scenes.push({ kind: "pact", id: `tie-${i}`, from: plate(a), to: plate(b), end }));
    if (crowning) { const places = rank(scores); cue.scenes.push({ kind: "final", id: "final", winners: places.filter(({ place }) => place === 1).map(({ seat }) => plate(seat)), others: places.filter(({ place }) => place > 1).map(({ seat, place }) => ({ at: plate(seat), place })) }); }
  }

  const things: Thing[] = [];
  /** Where a card of the running trick lies, once it belongs to the winner. */
  function carried(play: Play, index: number): Partial<Thing> {
    const fights: Partial<Thing> = { shy: fight.shy.get(play.card), strike: fight.strikes.get(play.card) };
    if (drags && drags.card === play.card) {
      return { ...fights, strike: { id: `${takenKey}/swallow`, on: trick.flatMap(({ card }) => card === play.card ? [] : [`card-${card}`]), look: "swallow", wait: 0, gone: true } };
    }
    if (winner === null) return sunk && !drags ? { ...fights, dim: true } : fights;
    const shown = bonus.findIndex(({ card }) => card === play.card), best = play.card === last?.card;
    if (!decided) return fights;
    if (!gathered) return best || (shown >= 0 && shown < paid) ? { strike: fights.strike, lift: 0.32, glow: true, layer: 20 + index } : { ...fights, dim: true };
    const [x, z] = pilePlace(seats[winner].place, won[winner] - 1);
    return { x, z, w: PILE, d: PILE * 1.4, layer: 6 + (best ? trick.length : index), wait: index * 45, glow: false };
  }
  if (winner !== null) {
    const { place } = seats[winner];
    // On the way home they become one sum.
    if (gathered && bonus.length) things.push(pointPlate(`plus-${bonus[0].card}`, `+${sumOf(bonus)}`, place.name, { wait: 160, lift: 0.5 }));
    else bonus.slice(0, paid).forEach(({ card, points }) => things.push(pointPlate(`plus-${card}`, `+${points}`, lies(trick.find((one) => one.card === card)?.seat ?? winner))));
  }

  for (const { seat, place, name, foot } of seats) {
    const result = counting?.seats[seat];
    if (!result) {
      // The last trick is still on the table while it is being taken.
      const pile = (tricks?.[seat] ?? []).slice(0, seat === winner ? -1 : undefined);
      pile.forEach((one, i) => { const [x, z] = pilePlace(place, i); things.push({ id: `card-${one.card}`, kind: "card", face: faceOf(one), x, z, w: PILE, d: PILE * 1.4, layer: 6 + i }); });
      continue;
    }
    const { bid, won: count, tricks: all, extra } = result, exact = bid === count, seen = Math.min(Math.max(0, at), all.length);
    let sum = 0;
    all.forEach((one, i) => {
      const [x, z] = countPlace(place, i, all.length), open = i < seen, over = i >= bid;
      const worth = (over ? 0 : 20) + sumOf(one.bonus);
      if (open) sum += worth;
      things.push({ id: `card-${one.card}`, kind: "card", face: faceOf(one), x, z, w: COUNTED, d: COUNTED * 1.4, layer: 6 + i, down: !open, lift: verdict ? exact ? 0.18 : 0 : i === seen - 1 && i === at - 1 ? 0.3 : 0.04, turn: verdict && !exact ? (i * 37 + seat * 13) % 23 - 11 : 0, dim: verdict && !exact, wait: at ? 0 : i * 40 });
      if (open && !verdict) things.push(pointPlate(`worth-${seat}-${i}`, over ? "✕" : worth ? `+${worth}` : `${i + 1}`, [x, z + (z > place.name[1] ? 0.5 : -0.5)], { w: 0.6, d: 0.3, lift: 0.34, bad: over, from: [x, z] }));
      if (open && one.bonus.length) cue.scenes.push({ kind: "home", id: `count-${seat}-${i}`, to: [x, z], rich: 1 });
    });
    const mood = !verdict ? undefined : exact ? "good" : "bad";
    things.push({
      // The points move from the upper row to those of the player below it.
      ...namePlate(seat, place.name, {
        title: name, value: total ? `${count} / ${bid}` : verdict ? signed(result.points) : at > 0 ? signed(sum) : `${count} / ${bid}`, mood,
        active: verdict && !total && exact, foot: foot(total ? scores[seat] : scores[seat] - result.points),
      }),
      // The more points lie on it the higher it rises. A wrong bid lets it fall again.
      lift: verdict ? exact ? 0.55 : 0 : seen * 0.13, lean: verdict && exact ? 16 : 0, turn: verdict && !exact && !total ? (seat % 2 ? -5 : 5) : 0,
    });
    if (verdict && !total && exact && extra) things.push(pointPlate(`extra-${seat}`, `+${extra}`, [place.name[0], place.name[1] - 0.85]));
  }
  return { sound: skull, things, cue, carried, /** How many cards everybody holds already, and whether more are on their way. */ dealt, dealing, counting: !!counting, hit, verdict, own, /** The last points are still being counted. */ finale: finished && at >= 0 && at < waits.length && skipped !== scoreKey, /** The new points are known and nothing else happens until the next round. */ resting: total && !finished && at >= waits.length, /** The winner of the trick is known to everybody. */ decided, bonus: sumOf(bonus.slice(0, paid)), /** The trick has not reached its winner yet. */ pending: winner !== null && !gathered ? winner : null };
}
