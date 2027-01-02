import type { Result, Win } from "@/features/perabel/games/mahjong/mahjong-types";

/**
 * The one place that tells how long everything of a mahjong game is shown, in milliseconds.
 * The server waits by the same numbers (`src/mahjong/show.ts` of the mahjong server) and sends how long it does.
 */
export const TIMES = {
  /** On the table. None of it holds up what a player may do. */
  draw: 360, discard: 440, drawnDiscard: 380, meld: 520, chi: 1050, pon: 1200, kan: 1750, riichi: 2400, dora: 1100,
  /** At the end of a hand. */
  call: 2200, drawn: 2000, tenpai: 1600, hand: 2000, yaku: 1250, gains: 4500,
  /** The yaku of a great hand have been seen in its picture. */
  greatRow: 600,
  total: { "": 2300, 만관: 3100, 하네만: 3800, 배만: 4600, 삼배만: 5700, "헤아림 역만": 3000, 역만: 3000 },
  /** The picture of one great hand, and of two, three or more that were made at once. */
  great: [10_000, 15_000, 17_500, 20_000],
  /** What is left of it for somebody who wants to see only the height of it. */
  brief: 4200,
} as const;
/** When the tiles of a show on the table come down, in seconds. What is seen and what is heard both go by these. */
export const BEATS = { discard: 0.4, drawnDiscard: 0.34, draw: 0.3, chi: [0.36, 0.53, 0.7], pon: [0.38, 0.5, 0.62], kan: [0.4, 0.55, 0.7, 1.05], riichi: { land: 0.45, edge: 0.55, word: 0.85, hit: 1.25 }, stick: 0.5, dora: 0.62, ron: { focus: 0.1, hit: 0.5, trail: 0.7, word: 1.0 }, tsumo: { turn: 0.15, land: 0.75, word: 1.05 } } as const;
/** So many seconds after the cards have been dealt, or after a quad, an indicator is turned over. */
export const DEAL_DORA = 1.9, DORA_LATE = 0.9;
/** How everybody wants to see the shows on their own screen. */
export const PACES = ["normal", "fast", "brief"] as const;
export type Pace = (typeof PACES)[number];
const FASTER: Record<Pace, number> = { normal: 1, fast: 0.62, brief: 0.45 };
/** An older server does not say how long it waits, but it waits for 30 seconds. This much is left for the way there and back. */
const UNSAID = 30, SPARE = 4_000;

/** One moment of the show at the end of a hand. `win` tells which winner it is about and `index` which yaku or which open hand. */
export type Moment = {
  at: "call" | "yakuman" | "hand" | "yaku" | "total" | "tenpai" | "gains"; win: number; index: number; ms: number;
  /** Only for the picture of a great hand: how fast it runs, and how many milliseconds of it are left out at the beginning. */
  rate?: number; late?: number;
};
/** The great hands of one winner. All of them together get one picture. */
export const greatHands = ({ score }: Win) => score.yakuman ? score.yaku.map(({ name }) => name) : score.han >= 13 ? ["counted"] : [];
/** How long the picture of so many great hands is. */
export const greatTime = (count: number) => TIMES.great[Math.min(count, TIMES.great.length) - 1];

/** What is shown one after the other: who won and how, the picture of a great hand, the tiles, each yaku, the points, and at the end what everybody won or lost. */
export function winSteps(result: Result, pace: Pace = "normal"): Moment[] {
  const steps: Moment[] = [], faster = FASTER[pace];
  const add = (at: Moment["at"], ms: number, win = 0, index = 0) => steps.push({ at, win, index, ms: Math.round(ms * faster) });
  result.wins.forEach((one, win) => {
    const great = greatHands(one).length;
    add("call", TIMES.call, win);
    if (great) { const whole = greatTime(great), late = pace === "brief" ? whole - TIMES.brief : 0, rate = pace === "fast" ? 1 / faster : 1; steps.push({ at: "yakuman", win, index: 0, ms: Math.round((whole - late) / rate), rate, late }); }
    add("hand", TIMES.hand, win);
    one.score.yaku.forEach((_, index) => add("yaku", great ? TIMES.greatRow : TIMES.yaku, win, index));
    add("total", TIMES.total[limitName(one)], win);
  });
  if (!result.wins.length) {
    add("call", TIMES.drawn);
    result.tenpai.forEach((_, index) => add("tenpai", TIMES.tenpai, 0, index));
  }
  add("gains", TIMES.gains);
  // Everything is over before the server deals again, whatever it has to show.
  const whole = lengthOf(steps), room = (result.wait ?? UNSAID) * 1000 - SPARE, tighter = Math.min(1, room / whole);
  return tighter === 1 ? steps : steps.map((step) => ({ ...step, ms: Math.floor(step.ms * tighter), ...(step.rate && { rate: step.rate / tighter }) }));
}
export const lengthOf = (steps: Moment[]) => steps.reduce((sum, { ms }) => sum + ms, 0);
/** Where somebody begins who comes when so much of the show is over already: with the next moment that is still whole. Nothing that is over is shown again. */
export function stepAfter(steps: Moment[], passed: number) {
  let begin = 0;
  for (const [i, { ms }] of steps.entries()) { if (begin >= passed) return i; begin += ms; }
  return steps.length;
}
/** What a hand of this size is called. */
export function limitName({ score: { han, base, yakuman } }: Win): keyof typeof TIMES.total {
  if (yakuman) return "역만";
  if (han >= 13) return "헤아림 역만";
  if (han >= 11) return "삼배만";
  if (han >= 8) return "배만";
  if (han >= 6) return "하네만";
  return base >= 2000 ? "만관" : "";
}
