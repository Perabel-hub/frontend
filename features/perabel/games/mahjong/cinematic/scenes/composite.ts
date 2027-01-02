import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { createTitle, type Name } from "@/features/perabel/games/mahjong/cinematic/core/title";
import { titles } from "@/features/perabel/games/mahjong/cinematic/scenes/common";
import { GUESTS } from "@/features/perabel/games/mahjong/cinematic/scenes/guests";
import { greatTime } from "@/features/perabel/games/mahjong/timeline";

/** The world of which great hand takes in the others: first those with living things of their own. */
const WORLDS = ["daisuushii", "daisangen", "shousuushii", "chuuren", "chinroutou", "ryuuiisou", "kokushi", "tsuuiisou", "suukantsu", "suuankou", "tenhou", "chiihou"];
const rank = (name: string) => (WORLDS.indexOf(name) + 99) % 99;
const TIMES = ["", "", "二倍", "三倍", "四倍", "五倍", "六倍"];
// Parts of every film: its world opens, its models are there, its height, its name
const OPEN = 2.35, THERE = 4.6, HEIGHT = 6.45, AFTER = 8.1, LAST = 9.5;
/** How the time of a film runs while guests come: nearly whole at first, slower while the others join, whole again for its height. */
function pacing(long: number, first: boolean) {
  const gate = first ? 1.5 : 0, room = long - 10 - gate, slow = room * 0.58, rest = room - slow, keys: [real: number, film: number][] = [[0, 0], [OPEN, OPEN]];
  if (first) keys.push([OPEN + 0.9 + gate, OPEN + 0.9]); const shift = gate; keys.push([THERE + shift, THERE], [HEIGHT + shift + slow, HEIGHT], [AFTER + shift + slow, AFTER], [LAST + shift + slow + rest, LAST], [long, 10]);
  const at = (t: number) => { const i = Math.max(1, keys.findIndex(([real]) => real >= t)), [r0, f0] = keys[i - 1], [r1, f1] = keys[i]; return f0 + (f1 - f0) * Math.min(1, (t - r0) / (r1 - r0)); };
  // No step in its speed: each moment is the middle of those around it. Near a cut it stays exact.
  return { film(t: number) { const soft = Math.min(0.4, Math.max(0, t - OPEN - 0.05), Math.max(0, long - t)); let sum = 0; for (let i = -3; i <= 3; i++) sum += at(t + i / 3 * soft); return sum / 7; }, join: THERE - 0.5 + shift, height: HEIGHT + 0.25 + shift + slow, name: HEIGHT + 1.45 + shift + slow };
}
/** One film for a hand that is great in several ways. The server has found them all; here they only come together. */
export function composite(films: Record<string, Film>, names: string[]): Film {
  const order = [...names].sort((a, b) => rank(a) - rank(b)), main = films[order[0]], others = order.slice(1).filter((name) => GUESTS[name]), length = greatTime(names.length) / 1000;
  return {
    shapes: [...new Set([...main.shapes, ...others.flatMap((name) => GUESTS[name].shapes)])], length,
    make(cine, hand, stock) {
      const narrow = cine.camera.aspect < 0.8, labels = order.map((name) => hand.labels[hand.names.indexOf(name)]), act = main.make(cine, { ...hand, names: [], labels: [] }, stock), stage = act.stage as Stage, first = others.some((name) => GUESTS[name].first), pace = pacing(length, first), later = others.filter((name) => !GUESTS[name].first);
      const guests = others.map((name) => ({ name, draw: GUESTS[name].make(stage, stock, hand.tiles, narrow) })), named: Name[] = titles({ ...hand, names: order, labels }, "gold"); if (hand.times) named.push({ signs: TIMES[hand.times.much] ? `${TIMES[hand.times.much]}役滿` : `${hand.times.much}×`, label: hand.times.label, ink: "orange", sum: true });
      const title = createTitle(cine, named, { from: pace.name, until: length, every: Math.min(0.5, 1.6 / named.length) });
      return { ...act, length, draw(t) { act.draw(Math.min(10, pace.film(t))); for (const { name, draw } of guests) draw(t, GUESTS[name].first ? OPEN + 0.02 : pace.join + later.indexOf(name) * 1.5, pace.height, length); title(t); } };
    },
  };
}
