import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { Current } from "@/features/perabel/solo/blocks/arcade/lagoon/current";
import type { Giants } from "@/features/perabel/solo/blocks/arcade/lagoon/giants";
import type { Jellies } from "@/features/perabel/solo/blocks/arcade/lagoon/jellies";
import type { Shoals } from "@/features/perabel/solo/blocks/arcade/lagoon/shoals";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** The night of the deep sea after a cleared board: how long it takes to come, when it goes, and how long it takes to go, in seconds */
export const NIGHT = { comes: 2, until: 12.5, goes: 3 } as const;
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); }, BUBBLES = ["#d8fbff", "#bff3ff", "#ffffff"] as const, SAND = ["#d9c39a", "#c4ab80", "#eadbb8"] as const;
type Parts = { life: Life; current: Current; shoals: Pick<Shoals, "dodge" | "wheel" | "part">; jellies: Pick<Jellies, "squeeze" | "swarm">; giants: Pick<Giants, "whale" | "ray" | "step">; floor: number; narrow: boolean };

/** The sea answers as water does: small things make room, bubbles turn upwards, and what is strong runs outwards as a front of pressure. Only a cleared board brings the night, in which everything alive glows and a whale passes. */
export function createDeepShow({ life, current: { surge, push, bloom, dim, plankton }, shoals, jellies, giants, floor, narrow }: Parts) {
  const luck = createLuck(), rares = createRares([{ name: "jellies", level: 2, heat: .25, chance: .3, rest: 110 }, { name: "ray", level: 2, heat: .35, chance: .3, rest: 140 }, { name: "family", level: 4, heat: .4, chance: .5, rest: 200 }] as const), edge = narrow ? 11 : 20;
  let run = Infinity, strong = 0, night = Infinity, series = 0, waking = 0;
  const surgeNow = (much: number) => { if (much < strong * Math.exp(-run * .9)) return; run = 0; strong = much; };
  function bubbles(many: number, most: number) {
    for (let i = life.count(many); i--;) { const s = luck.sign(), r = luck.small(.1, most); life.motes.add({ look: "bubble", x: s * luck.span(edge - 3, edge + 14), y: floor + luck.span(0, 5), z: luck.span(-14, 2), vx: luck.bell() * 1.6, vy: luck.span(4, 7) + r * 5, vz: 0, fall: -3, drag: .5, swirl: .9 + r, size: r, color: luck.pick(BUBBLES), life: luck.span(2.2, 4), wait: luck.any() * .5, grown: 1.35, much: .9 }); }
  }
  /** Bubbles that climb in a screw at both sides of the board */
  function screw(side: number) { const way = side || 1, many = life.count(13); for (const s of [-1, 1]) for (let i = 0; i < many; i++) { const a = way * i * .62, r = 1.5; life.motes.add({ look: "bubble", x: s * (edge + 2) + Math.cos(a) * r, y: floor + 7 + i * .35, z: -3 + Math.sin(a) * r, vx: -Math.sin(a) * way * 2.4, vy: 7, vz: Math.cos(a) * way * 2.4, drag: .6, fall: -2.5, size: .14 + .03 * (i % 4), color: BUBBLES[i % 3], life: 1.7, wait: i * .045, much: .85 }); } }
  function sand(force: number) { for (let i = life.count(14 + 26 * force); i--;) { const s = luck.sign(); life.motes.add({ look: "smoke", x: s * luck.span(6, edge), y: floor + .4, z: luck.span(-6, 3), vx: s * luck.span(1, 7) * (.4 + force), vy: luck.span(.6, 2.6) * (.5 + force), vz: luck.span(-3, 2), fall: .9, drag: 1.5, swirl: .7, size: luck.span(.5, 1.5), grown: 2.2, color: luck.pick(SAND), life: luck.span(1.1, 2.4), much: .3 }); } }
  return {
    feel({ kind, level, rows, side, force, combo }: Moment) {
      const { much, still } = life;
      if (kind === "move" && !still) { shoals.dodge(side, much); push.value = Math.max(-1, Math.min(1, push.value + side * .22 * much)); }
      if (kind === "turn") screw(side);
      if (kind === "drop") { sand(force); if (!still) surgeNow((.1 + .22 * force) * much); }
      if (kind === "start") { series = 0; if (night < NIGHT.until) night = NIGHT.until; }
      if (level < 2 || kind === "safe") return;
      bubbles(10 + rows * 9, .34 + rows * .1);
      if (level === 5) {
        if (night > NIGHT.until) night = 0; else night = Math.min(night, NIGHT.comes); waking = 0; jellies.squeeze(still ? .3 : .8 * much); if (!still) { surgeNow(.7 * much); life.later(.8, () => giants.whale(false)); } for (const wait of [2.4, 5]) life.later(wait, () => bubbles(22, .5)); return;
      }
      // Each clear of a series wakes some more corals; the light of a broken one fades by itself.
      series = combo > 1 ? Math.min(1, Math.max(series, (combo - 1) * .18)) : series;
      if (rows === 2 && !still) surgeNow(.45 * much);
      if (rows > 2 && !still) { shoals.wheel(much); surgeNow((rows > 3 ? 1.25 : .55) * much); }
      if (rows > 3) { waking = 1; sand(1); life.later(.45, () => jellies.squeeze(still ? .3 : much)); }
      const seldom = rares.pick(level, life.heat);
      if (seldom) life.later(1, () => { if (seldom === "jellies") jellies.swarm(); if (still) return; if (seldom === "ray") giants.ray(); if (seldom === "family") giants.whale(true); });
    },
    step(seconds: number) {
      rares.step(seconds); let any = giants.step(seconds);
      push.value *= Math.exp(-seconds * 2.6); if (Math.abs(push.value) < .002) push.value = 0;
      if (run < 4.5) { run += seconds; any = true; const reach = 6 + run * 46 - run * run * 3; surge.value.z = reach; surge.value.w = run < 4.5 ? strong * Math.exp(-run * .75) * Math.min(1, run / .08) * smooth((4.5 - run) / .8) : 0; if (surge.value.w > .3) shoals.part(reach, surge.value.w, seconds); }
      if (waking > 0) { waking = Math.max(0, waking - seconds * .24); any = true; }
      const whole = NIGHT.until + NIGHT.goes; let late = 0;
      if (night < whole) { night = Math.min(whole, night + seconds); any = true; late = smooth(night / NIGHT.comes) * (1 - smooth((night - NIGHT.until) / NIGHT.goes)); }
      dim.value = late;
      // The light wakes near the board first and runs out to the ruins.
      const front = night < whole ? Math.max(0, night - .9) * 27 : waking > 0 ? (1 - waking) * 4.2 * 60 : 0; series *= Math.exp(-seconds / 22); if (series < .004) series = 0;
      bloom.value.set(front, Math.max(late, smooth(waking * 2.4) * .8), bloom.value.z + (Math.max(series, late * .9) - bloom.value.z) * (1 - Math.exp(-seconds * 1.6))); if (bloom.value.z < .002) bloom.value.z = 0;
      const shines = Math.min(1, series * 1.1 + late + waking * .5); plankton.value += (shines - plankton.value) * (1 - Math.exp(-seconds * 1.8)); if (plankton.value < .002) plankton.value = 0;
      return any || push.value !== 0 || series > 0 || plankton.value > 0;
    },
  };
}
