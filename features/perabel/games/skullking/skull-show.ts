import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { useTableSound } from "@/features/perabel/games/table-game/table-sound";
import { pilePlace, type SkullSeat } from "@/features/perabel/games/skullking/skull-places";
import { beastOf, duels, kindOf, entryOf, landing } from "@/features/perabel/games/skullking/skull-duels";
import { useSkullVoice } from "@/features/perabel/games/skullking/skull-voice";
import { ENTRY_MS, STRIKE_HIT, STRIKE_MS, countPlace, namePlate, type Entry, pointPlate, type Burst, type PlateText, type Thing } from "@/features/perabel/games/table-game/things";
import { useSteps } from "@/features/perabel/games/table-game/use-steps";

export type Play = { seat: number; card: number; as?: "pirate" | "escape" };
/** A trick somebody took: the card that took it, and the cards that brought a bonus. */
export type WonTrick = { card: number; as?: Play["as"]; bonus: { card: number; points: number }[] };
export type Scored = { round: number; cards: number; seats: { bid: number; won: number; points: number; extra: number; tricks: WonTrick[] }[] };
type Table = {
  id: string; stage: string; finished: boolean; round: number; counts: number[]; won: number[]; trick: Play[]; taken?: number | null; tricks?: WonTrick[][]; scored?: Scored;
  scores: number[]; seats: { seat: number; place: SkullSeat; name: string; foot: (score: number) => PlateText["foot"] }[]; viewer: number;
  /** Where a seat plays its card. */
  lies: (seat: number) => [number, number];
};

/** How long everybody looks at the cards of a full trick, at least until what the last one set off is over, before its winner is shown, and at the winner before the bonuses. */
const LOOK = 1900, SETTLED = 100, WON = 900;
const PILE = 0.42, COUNTED = 0.58;
const faceOf = ({ card, as }: { card: number; as?: string }) => as ? `${card}/${as}` : String(card);
const sumOf = (bonus: WonTrick["bonus"]) => bonus.reduce((sum, { points }) => sum + points, 0);
/** When such a card is heard: a mermaid as she breaks through the surface, the others when they come down. */
const heard = (entry: Entry) => entry === "abyss" || entry === "kraken" || entry === "whale" ? 0 : entry === "splash" ? ENTRY_MS.splash * 0.2 : ENTRY_MS[entry];
export const signed = (points: number) => points > 0 ? `+${points}` : points < 0 ? `−${-points}` : "0";
/** What happens on the table after a trick and after a round: cards go to whoever took them, and points are counted one card at a time. */
export function useSkullShow({ id, stage, finished, round, counts, won, trick, taken, tricks, scored, scores, seats, viewer, lies }: Table) {
  const sound = useTableSound(), voice = useSkullVoice(sound), still = useReducedMotion();
  const winner = stage === "taken" && taken !== null && taken !== undefined ? taken : null, last = winner === null ? undefined : tricks?.[winner].at(-1), bonus = last?.bonus ?? [];
  // First the cards just lie there, then the winner is shown, then every card that brings a bonus, and last all of them go to the winner.
  const takenKey = stage === "taken" && trick.length ? `${id}/${round}/${counts.join()}` : null;
  const fight = duels(trick, round), step = useSteps(takenKey, [Math.max(LOOK, fight.settled + SETTLED), WON, ...bonus.slice(1).map(() => 260), ...(bonus.length ? [500] : [])], 0);
  const decided = step > 0, paid = Math.max(0, step - 1), gathered = winner !== null && step >= bonus.length + 2;
  const sunk = stage === "taken" && taken === null && trick.length > 0 && decided;

  // Only a kraken drags the cards down; those that the whale has emptied of numbers are just lost.
  const beast = sunk ? beastOf(trick) : undefined, drags = beast && kindOf(beast) === "kraken" ? beast : undefined;
  const counting = scored && (stage === "scored" || finished) ? scored : null, most = counting ? Math.max(0, ...counting.seats.map(({ tricks }) => tricks.length)) : 0;
  const scoreKey = counting && `${id}/${counting.round}/score`, waits = [600, ...Array<number>(most).fill(420), 1500, ...(finished ? [1800] : [])];
  const at = useSteps(scoreKey, waits), verdict = at > most, total = at > most + 1;

  const own = counting?.seats[viewer], hit = own ? own.bid === own.won : !!counting?.seats.some(({ bid, won }) => bid === won);
  const extraNow = !!counting && at > 0 && at <= most && counting.seats.some(({ tricks }) => !!tricks[at - 1]?.bonus.length);
  const played = trick.length ? `${round}/${trick.map(({ card }) => card).join()}` : "", newest = trick.at(-1), entry = newest && entryOf(newest), { struck } = fight, known = useRef(played);
  useEffect(() => {
    if (known.current === played) return;
    known.current = played;
    if (!newest) return;
    voice.say(newest);
    const timers: ReturnType<typeof setTimeout>[] = [], soon = (name: Parameters<typeof sound.play>[0], ms: number) => timers.push(setTimeout(() => sound.play(name), still ? 0 : ms));
    if (entry) soon(entry, entry === "flag" && newest.as ? landing(newest) : heard(entry));
    if (struck) soon(struck, landing(newest) + 80 + (struck === "siren" ? 0 : STRIKE_HIT * STRIKE_MS));
    return () => timers.forEach(clearTimeout);
  }, [played]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (winner === null || !decided) return;
    if (gathered) sound.play("gather"); else if (!paid) sound.play("stamp", 2); else sound.play("bonus", paid - 1);
  }, [takenKey, step]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sunk) sound.play(drags ? "swallow" : "failure"); }, [sunk, sound]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (at < 0) return;
    if (!at) sound.play("slide");
    else if (at <= most) { sound.play("count", at - 1); if (extraNow) sound.play("bonus", at - 1); }
    else if (at === most + 1) sound.play(hit ? "success" : "failure");
    else if (at === most + 2) sound.play("stamp", 4);
  }, [scoreKey, at]); // eslint-disable-line react-hooks/exhaustive-deps

  const things: Thing[] = [], bursts: Burst[] = [];
  /** Where a card of the running trick lies, once it belongs to the winner. */
  function carried(play: Play, index: number): Partial<Thing> {
    const fights: Partial<Thing> = { shy: fight.shy.get(play.card), strike: fight.strikes.get(play.card) };
    if (drags && drags.card === play.card) {
      const [x, z] = lies(play.seat);
      return { ...fights, strike: { id: `${takenKey}/swallow`, on: trick.flatMap(({ card }) => card === play.card ? [] : [`card-${card}`]), look: "swallow", wait: 0, to: { x, z } } };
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
    if (decided) bursts.push({ id: `${takenKey}/won`, x: lies(winner)[0], z: lies(winner)[1], look: "sparks", much: 1 });
    if (gathered) bursts.push({ id: `${takenKey}/home`, x: place.name[0], z: place.name[1], look: bonus.length ? "coins" : "sparks", much: bonus.length ? 0.8 + bonus.length * 0.3 : 0.4 });
  }
  if (sunk && !drags) bursts.push({ id: `${id}/${round}/${counts.join()}/sunk`, x: 0, z: 0, look: "smoke", much: 2.4 });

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
      if (open && one.bonus.length) bursts.push({ id: `${scoreKey}/${seat}/${i}`, x, z, look: "coins", much: 0.6 });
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
    if (verdict) bursts.push({ id: `${scoreKey}/${seat}`, x: place.name[0], z: place.name[1], look: exact ? "coins" : "smoke", much: exact ? 1.5 : 1 });
    if (verdict && !total && exact && extra) things.push(pointPlate(`extra-${seat}`, `+${extra}`, [place.name[0], place.name[1] - 0.85]));
  }
  return { sound, things, bursts, carried, counting: !!counting, hit, verdict, own, /** The last points are still being counted. */ finale: finished && at >= 0 && at < waits.length, /** The winner of the trick is known to everybody. */ decided, bonus: sumOf(bonus.slice(0, paid)), /** The trick has not reached its winner yet. */ pending: winner !== null && !gathered ? winner : null };
}
