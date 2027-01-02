import type * as THREE from "three";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { createBlade } from "@/features/perabel/solo/blocks/arcade/garden/blade";
import type { Leaves } from "@/features/perabel/solo/blocks/arcade/garden/leaves";
import type { Pond } from "@/features/perabel/solo/blocks/arcade/garden/pond";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import type { createGusts } from "@/features/perabel/solo/blocks/arcade/life/gusts";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import type { Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import type { Wind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

/** How many seconds the golden light stays */
const SHINE = 5.5;
const PINK = ["#ffd3df", "#ffb7cb", "#fff0f3", "#ff9fbb"], DUST = ["#d9b98c", "#c9a273", "#f0d9b0"];
type Parts = { life: Life; wind: Wind; pond: Pond; leaves: Leaves; swings: Swings; gusts: ReturnType<typeof createGusts>; blade: ReturnType<typeof createBlade>; cranes: { call(): void }; shafts: { shine(strong: number): void }; flare: { value: number }; knock(much: number): void; tell: Tell; floor: number };

/** The hall and its garden answer with air: dust and petals for what is small, a cut of wind for four rows, and for a cleared board silence, a storm of blossoms and a far bell. */
export function createDojoShow({ life, wind, pond, leaves, swings, gusts, blade, cranes, shafts, flare, knock, tell, floor }: Parts) {
  const luck = createLuck(), rares = createRares([{ name: "cranes", level: 2, heat: .25, chance: .3, rest: 130 }, { name: "gold", level: 2, heat: .3, chance: .3, rest: 110 }, { name: "storm", level: 4, heat: .5, chance: .5, rest: 150 }] as const);
  let cut = Infinity, sun = 0, due = 0;
  /** Blossoms: they come in through the doors at both sides of the board or fall from above, and never pass in front of it. */
  function petals(many: number, strong: number, over = 0) {
    for (let i = life.count(many); i--;) { const side = luck.sign(), z = luck.span(-44, -7), falls = luck.chance(.45); life.motes.add({ look: "petal", x: side * luck.span(16, 50), y: floor + (falls ? luck.span(26, 37) : luck.span(6, 30)), z, vx: falls ? luck.bell() * 3 : 5 + strong * luck.span(4, 15), vy: falls ? -2 : luck.span(0, 4 + strong * 4), vz: luck.span(0, 4 + strong * 3), fall: 2.2, drag: .5, swirl: 4 + strong * 3, spin: luck.bell() * 3, size: luck.span(.5, .95), color: luck.pick(PINK), life: luck.span(3, 6), wait: luck.any() * (.3 + over), grown: 1, much: 1 }); }
  }
  /** Dust from the boards, pushed away to one side or to both */
  function dust(side: number, force: number) {
    for (let i = life.count(6 + force * 34); i--;) { const s = side || luck.sign(); life.motes.add({ look: luck.chance(.35) ? "smoke" : "dot", x: luck.sign() * luck.span(11, 20), y: floor + .2, z: luck.span(-8, 5), vx: s * luck.span(2, 6 + 9 * force), vy: luck.span(.5, 2 + 5 * force), vz: luck.bell() * 4, fall: 3, drag: 1.8, swirl: 1, size: luck.small(.1, .3 + .7 * force), color: luck.pick(DUST), life: luck.span(.5, 1.4), grown: 2.2, much: .35 }); }
    for (let i = life.count(2 + force * 5); i--;) life.motes.add({ look: "petal", x: luck.sign() * luck.span(13, 26), y: floor + .2, z: luck.span(-9, 3), vx: (side || luck.sign()) * luck.span(3, 7), vy: luck.span(1, 3 + 4 * force), vz: luck.bell() * 2, fall: 5, drag: 1.4, swirl: 1.4, spin: luck.bell() * 4, size: luck.span(.34, .6), color: luck.pick(PINK), life: luck.span(.9, 1.7) });
  }
  return {
    feel({ kind, side, force, rows, level }: Moment) {
      const { much, still } = life;
      if (kind === "move") dust(side, .05);
      if (kind === "turn") gusts.blow(side, much * .6);
      if (kind === "drop") { dust(0, force); if (!still) { swings.hit(force * .55 * much); knock(force * .5 * much); } }
      if (kind === "start") { petals(16, .4); if (!still) wind.blow(1, much); }
      if (level < 2 || kind === "safe") return;
      const great = level === 5, power = great ? 4 : Math.max(rows, level);
      petals([0, 10, 18, 40, 100][Math.min(4, power)], power * .25);
      if (great) {
        // It grows still; then the wind comes.
        wind.hush(.9);
        life.later(.9, () => { if (!still) { wind.blow(4, 1.25); leaves.gust(4); swings.hit(1); knock(1); } sun = SHINE; petals(300, 1.1, 2.4); pond.ruffle(4); gusts.blow(1, 1.6); });
        for (const [i, wait] of [1.7, 2.25, 2.7].entries()) life.later(wait, () => pond.leap(i));
        life.later(2.1, () => tell("bell", -.4));
        return;
      }
      if (power > 1 && !still) { wind.blow(Math.min(3, power), much); leaves.gust(Math.min(3, power)); swings.hit(.2 * power * much); knock(.3 * power); }
      if (power > 2) pond.ruffle(3);
      if (power > 3) { cut = 0; if (!still) leaves.gust(4); flare.value = 1; for (const wait of [.3, .45]) life.later(wait, () => pond.ruffle(4)); dust(1, .8); }
      const seldom = rares.pick(level, life.heat);
      if (seldom) life.later(1.1, () => { if (seldom === "cranes") cranes.call(); if (seldom === "gold") pond.leap(0, true); if (seldom === "storm") { petals(380, 1.3, 4); if (!still) wind.blow(4, 1.1); } });
    },
    step(seconds: number, glade: THREE.Object3D) {
      rares.step(seconds); gusts.step(seconds); swings.step(seconds);
      if (cut < 1.7) {
        cut += seconds; const far = cut * 125; blade.far.value = far; blade.much.value = Math.min(1, cut * 9) * Math.max(0, 1 - cut / 1.45) ** .7 * life.much; glade.visible = cut < 1.45;
        // Everything bends when it is reached, and only then.
        wind.slash(life.still ? 0 : 3.1 * Math.max(0, 1 - cut / 1.7) * life.much, far);
      } else if (glade.visible) { glade.visible = false; wind.slash(0, 0); }
      if (sun > 0) { sun -= seconds; flare.value += (Math.min(1, sun) * 2.4 - flare.value) * (1 - Math.exp(-seconds * 2.2)); }
      shafts.shine(sun > 0 ? Math.min(1, (SHINE - sun) * .8, sun * .7) * life.much : 0);
      // The longer a series lasts, the more blossoms the wind carries past.
      const { heat } = life;
      wind.calm(heat * .5);
      if (heat > .12 && !life.still) for (due += seconds * life.count(heat * 26); due >= 1; due--) petals(1, .5 + heat * .5);
    },
  };
}
