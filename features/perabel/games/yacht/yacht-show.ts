import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { HURL_MS, useLanded } from "@/features/perabel/games/table-game/use-landed";
import type { TableSound } from "@/features/perabel/games/table-game/table-sound";
import type { YachtCue } from "@/features/perabel/games/yacht/effects/core/cue";
import { arrival, bonusArrival, COUNTS, COUNT_STEP, FLIGHT, LENGTH, REST, ZERO_FALL } from "@/features/perabel/games/yacht/effects/presets/timings";
import type { YachtView } from "@/features/perabel/games/yacht/yacht-board";
import { soundsOf } from "@/features/perabel/games/yacht/yacht-sounds";
import type { TableEvent, TableGameView } from "@/features/perabel/shared/types";

/** The dice as they lie on the table: whose they are and which of them are kept. */
export type Throw = { dice: number[]; held: number[]; /** The number of the throw. Without one nobody has seen it. */ roll?: number; seat: number };
export type Scored = { id: string; category: string; points: number; seat: number; dice: number[]; /** The points of the bonus that came with this line. */ bonus: number };
const UPPER = ["ones", "twos", "threes", "fours", "fives", "sixes"], BONUS_FROM = 63;

/** The last line that was confirmed, as long as nobody has thrown the dice since. */
export function lastScore(id: string, log: TableEvent[], { cards, bonus }: Pick<YachtView, "cards" | "bonus">): Scored | null {
  const at = log.findLastIndex(({ kind }) => kind === "score"), event = log[at] as (TableEvent & Partial<Scored>) | undefined;
  if (!event || log.slice(at).some(({ kind }) => kind === "roll")) return null;
  const { seat = 0, category = "", points = 0, dice = [] } = event, sum = UPPER.reduce((all, one) => all + (cards[seat]?.[one] ?? 0), 0);
  return { id: `${id}/${event.n}`, category, points, seat, dice, bonus: UPPER.includes(category) && sum >= BONUS_FROM && sum - points < BONUS_FROM ? bonus[seat] : 0 };
}
/** When each beat of a show begins, in milliseconds from its start. The last one is its end. */
export function beatsOf({ category, points, bonus }: Pick<Scored, "category" | "points" | "bonus">, still = false) {
  if (still) return bonus ? [300, 1000, 1300, 2000] : [300, 1000];
  const count = (from: number) => [...Array.from({ length: COUNTS }, (_, i) => from + i * COUNT_STEP), from + COUNTS * COUNT_STEP + REST];
  if (!points) return [ZERO_FALL, LENGTH.zero];
  const own = count(arrival(category, points));
  return bonus ? [...own, ...count(own.at(-1)! + bonusArrival)] : own;
}
/** What has been written at this beat: a part of the points and of the bonus, and null before they have arrived. */
export function written({ points, bonus }: Pick<Scored, "points" | "bonus">, beat: number, beats: number) {
  const each = bonus ? beats / 2 : beats, steps = each - 1, part = (from: number, all: number) => beat <= from ? null : Math.round(all * Math.min(1, (beat - from) / steps));
  return { points: part(0, points), bonus: bonus ? part(each, bonus) : null, /** The category is over and the bonus follows. */ second: !!bonus && beat >= each };
}

/** How long the finished table is seen after the last show, before the result appears. */
const RESULT_MS = 3000;
type Props = { game: TableGameView<YachtView>; /** The dice on the table now, or null before they have been thrown. */ now: Throw | null; connected: boolean; sound: TableSound };
/**
 * The show of a line begins when the server has confirmed it, and never because of a throw. While it goes on the dice and points are
 * seen as they were before, although the game has already gone on. The next throw puts an end to it at once.
 */
export function useYachtShow({ game: g, now, connected, sound }: Props) {
  const still = !!useReducedMotion(), v = g.view, score = lastScore(g.id, g.log, v), thrown = g.phase === "playing" && now, id = score?.id ?? "";
  const [seen, setSeen] = useState<{ game: string; id: string; away: boolean; last: Throw | null; run: (Scored & { from: Throw }) | null; /** The dice of the line that was written last. They stay on the table until the next throw. */ left: Throw | null }>({ game: g.id, id, away: !connected, last: now, run: null, left: null });
  const [step, setStep] = useState({ id: "", beat: 0 });
  let here = seen;
  // What happened while nobody was looking is not shown afterwards.
  if (!connected || here.away || here.game !== g.id) here = here.away === !connected && here.game === g.id && here.id === id ? here : { game: g.id, id, away: !connected, last: now ?? here.last, run: null, left: null };
  else {
    if (id !== here.id) {
      const hidden = typeof document !== "undefined" && document.hidden, from = here.last && here.last.seat === score?.seat ? { ...here.last, dice: score.dice, roll: here.last.dice.join() === score.dice.join() ? here.last.roll : undefined } : { dice: score?.dice ?? [], held: [], seat: score?.seat ?? 0 };
      here = { ...here, id, left: score && from, run: score && !hidden && !thrown ? { ...score, from } : null };
    }
    if (thrown && here.run) here = { ...here, run: null };
    if (now && JSON.stringify(now) !== JSON.stringify(here.last)) here = { ...here, last: now };
  }
  if (here !== seen) setSeen(here);

  const run = here.run, beats = run ? beatsOf(run, still) : [], beat = run && step.id === run.id ? step.beat : 0, on = !!run && beat < beats.length;
  const table = on ? run.from : now ?? here.left ?? (score && { dice: score.dice, held: [], seat: score.seat }), roll = table?.roll ?? -1, fallen = useLanded(roll, HURL_MS), landed = roll < 0 || fallen, live = on && landed;
  const start = useRef(0), key = live ? run.id : "", second = on && written(run, beat, beats.length).second;
  useEffect(() => { if (key) start.current = performance.now(); }, [key]);
  const until = beats[beat];
  useEffect(() => {
    if (!key) return;
    const timer = setTimeout(() => setStep({ id: key, beat: beat + 1 }), Math.max(0, until - (performance.now() - start.current)));
    return () => clearTimeout(timer);
  }, [key, beat, until]);
  const category = run?.category ?? "", points = run?.points ?? 0, heard = !key ? "" : second ? `${key}/bonus` : key;
  useEffect(() => {
    if (!heard || still) return;
    const timers = soundsOf(sound, heard.endsWith("/bonus") ? "bonus" : category, points).map(([at, play]) => setTimeout(() => { if (sound.ready()) play(); }, at));
    return () => timers.forEach(clearTimeout);
  }, [heard, category, points, sound, still]);

  // The last line stays to be looked at before the result covers it. Somebody who comes back to a finished game does not wait.
  const finished = g.phase === "finished", [closed, setClosed] = useState(finished ? g.id : ""), finale = finished && closed !== g.id;
  useEffect(() => {
    if (!finale || on) return;
    const timer = setTimeout(() => setClosed(g.id), RESULT_MS);
    return () => clearTimeout(timer);
  }, [finale, on, g.id]);

  const done = on ? written(run, beat, beats.length) : null;
  let cards = v.cards, bonus = v.bonus, scores = g.scores;
  if (on && done) {
    const change = <T,>(all: T[], next: (old: T) => T) => all.map((one, seat) => seat === run.seat ? next(one) : one);
    cards = change(cards, (card) => { const made = { ...card }; if (done.points === null) delete made[category]; else made[category] = done.points; return made; });
    if (run.bonus) bonus = change(bonus, () => done.bonus ?? 0);
    scores = change(scores, (all) => all - run.points - run.bonus + (done.points ?? 0) + (done.bonus ?? 0));
  }
  const part = second ? "bonus" : category, show: YachtCue["show"] = live ? { id: heard, category: part, points: second ? run.bonus : run.points, dice: run.dice, column: run.seat } : null;
  return {
    /** A show is going on, or waits for the dice to come to rest. */
    on, /** The game is over, but its last line is still being shown or looked at. */ finale, table, landed, cards, bonus, scores, show,
    /** The cell that is written at this moment, and the time until the points leave for it. */
    cell: live ? { id: part, seat: run.seat, points: second ? run.bonus : run.points, hit: (second ? done?.bonus : done?.points) != null, leave: (second ? beats[beats.length / 2] : beats[0]) - (second ? beats[beats.length / 2 - 1] : 0) - FLIGHT } : null,
  };
}
