import type { Result, Win } from "@/features/perabel/games/mahjong/mahjong-types";

/** One moment of the show at the end of a hand. `win` tells which winner it is about and `index` which yaku or which open hand. */
export type Moment = { at: "call" | "yakuman" | "hand" | "yaku" | "total" | "tenpai" | "gains"; win: number; index: number; ms: number };

/** The server deals the next hand by itself after 30 seconds, so everything has to be over before that. */
export const LONGEST = 25_000;
const YAKUMAN_MS = 3900, MOST_YAKUMAN = 4;
/** The great hands of one winner that get a show of their own. */
export const greatHands = ({ score }: Win) => score.yakuman ? score.yaku.map(({ name }) => name) : score.han >= 13 ? ["counted"] : [];

/** What is shown one after the other: who won and how, every yakuman, the tiles, each yaku, the points, and at the end what everybody won or lost. */
export function winSteps(result: Result): Moment[] {
  const steps: Moment[] = [];
  const add = (at: Moment["at"], ms: number, win = 0, index = 0) => steps.push({ at, win, index, ms });
  let shows = 0;
  result.wins.forEach((one, win) => {
    add("call", 1200, win);
    greatHands(one).forEach((_, index) => { if (shows++ < MOST_YAKUMAN) add("yakuman", YAKUMAN_MS, win, index); });
    add("hand", 750, win);
    one.score.yaku.forEach((_, index) => add("yaku", 700, win, index));
    add("total", 2300, win);
  });
  if (!result.wins.length) {
    add("call", 1300);
    result.tenpai.forEach((_, index) => add("tenpai", 900, 0, index));
  }
  add("gains", 3600);
  const fixed = steps.reduce((sum, { at, ms }) => sum + (at === "yakuman" ? ms : 0), 0), rest = steps.reduce((sum, { ms }) => sum + ms, 0) - fixed;
  const faster = Math.min(1, (LONGEST - fixed) / rest);
  return faster === 1 ? steps : steps.map((step) => step.at === "yakuman" ? step : { ...step, ms: Math.floor(step.ms * faster) });
}
/** What a hand of this size is called. */
export function limitName({ score: { han, base, yakuman } }: Win) {
  if (yakuman) return "역만";
  if (han >= 13) return "헤아림 역만";
  if (han >= 11) return "삼배만";
  if (han >= 8) return "배만";
  if (han >= 6) return "하네만";
  return base >= 2000 ? "만관" : "";
}
