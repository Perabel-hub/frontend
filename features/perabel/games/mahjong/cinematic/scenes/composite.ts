import type { Film } from "@/features/perabel/games/mahjong/cinematic/core/film";
import { inOrder, OPEN, pacing } from "@/features/perabel/games/mahjong/cinematic/core/pacing";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { createTitle, type Name } from "@/features/perabel/games/mahjong/cinematic/core/title";
import { titles } from "@/features/perabel/games/mahjong/cinematic/scenes/common";
import { GUESTS } from "@/features/perabel/games/mahjong/cinematic/scenes/guests";
import { greatTime } from "@/features/perabel/games/mahjong/timeline";

const TIMES = ["", "", "二倍", "三倍", "四倍", "五倍", "六倍"];
/** One film for a hand that is great in several ways. The server has found them all; here they only come together. */
export function composite(films: Record<string, Film>, names: string[]): Film {
  const order = inOrder(names), main = films[order[0]], others = order.slice(1).filter((name) => GUESTS[name]), length = greatTime(names.length) / 1000;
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
