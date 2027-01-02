import * as THREE from "three";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import type { Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { GATHER, type createNova } from "@/features/perabel/solo/blocks/arcade/orbit/nova";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

type Nova = Pick<ReturnType<typeof createNova>, "at" | "light" | "burst" | "eclipse" | "step">;
/** Light of an event that falls on everything else: where it comes from, and how strong it is. */
export type Echo = { value: THREE.Vector4 };
type Parts = {
  life: Life; narrow: boolean; nova: Nova; distant: Nova; swings: Swings;
  crash: { begin(at: THREE.Vector3): void; shatter(at: THREE.Vector3, size: number, many: number): void; step(seconds: number): boolean };
  ruin: { call(rows: number, perfect: boolean): void }; traffic: { rush(): void; call(): void }; comet: { call(): void };
  /** Dust between the planets: its clock, and how far a blow pushes it aside. */
  dust: { clock: { value: number }; push: { value: number } };
  echo: Echo; lamp: THREE.DirectionalLight; day: THREE.DirectionalLight;
};

/** Space answers slowly and from far away: rocks break, a ship hurries on, two huge rocks meet, and for a cleared board a star bursts behind the planets. */
export function createSpaceShow({ life, narrow, nova, distant, swings, crash, ruin, traffic, comet, dust, echo, lamp, day }: Parts) {
  const luck = createLuck(), rares = createRares([{ name: "comet", level: 2, heat: .2, chance: .35, rest: 120 }, { name: "eclipse", level: 2, heat: .3, chance: .3, rest: 170 }, { name: "burst", level: 3, heat: .3, chance: .4, rest: 150 }] as const), at = new THREE.Vector3(), from = new THREE.Vector3(), usual = day.intensity;
  let hit = 0;
  const beside = (z: number) => narrow ? at.set(luck.bell() * 7, luck.span(19, 25), z) : at.set(luck.sign() * luck.span(.33, .46) * (50 - z), luck.span(.04, .2) * (50 - z), z);
  /** Dust around the machine, pushed to one side or away from it */
  const push = (side: number, force: number) => { for (let i = life.count(4 + force * 30); i--;) { const s = side || luck.sign(); life.motes.add({ look: "dot", x: luck.sign() * luck.span(12, 26), y: luck.span(-15, 14), z: luck.span(-14, -3), vx: s * luck.span(2, 6 + 16 * force), vy: luck.bell() * (1 + 5 * force), vz: -luck.any() * 6 * force, drag: .7, size: luck.small(.1, .28), color: luck.pick(["#bfe4ff", "#ffe3b8", "#ffffff"]), life: luck.span(.7, 1.8), grown: .4, much: .6 }); } };
  return {
    feel({ kind, side, force, rows, level, combo }: Moment) {
      const { much, still } = life;
      if (kind === "move") push(side, .05);
      if (kind === "drop") { push(0, force); if (!still) { swings.hit(force * much); dust.push.value = Math.max(dust.push.value, force * 1.6 * much); } }
      if (level < 2 || kind === "safe") return;
      if (level === 5) {
        nova.burst();
        life.later(GATHER, () => {
          if (!still) { dust.push.value = 5; swings.hit(.8); }
          // Dust of the star comes past the machine much later, and slowly.
          from.copy(nova.at).normalize();
          for (let i = life.count(260); i--;) life.motes.add({ look: luck.chance(.2) ? "star" : "dot", x: from.x * 46 + luck.bell() * 46, y: from.y * 30 + luck.bell() * 26, z: luck.span(-70, -12), vx: -from.x * luck.span(2, 9), vy: -from.y * luck.span(2, 9), vz: luck.span(0, 4), swirl: 1.4, size: luck.small(.14, .6), color: luck.pick(["#9fd8ff", "#d8c6ff", "#ffffff", "#ffb8e0"]), life: luck.span(3, 7), wait: luck.any() * 3, rise: .2, blink: luck.any() * .5, much: .9 });
        });
        return;
      }
      if (still) { if (level > 3) hit = .5; return; }
      if (rows < 4) ruin.call(Math.max(1, rows), false);
      if (rows === 2 || level > 2) { crash.shatter(beside(-42), 2.2, rows === 2 ? 30 : 18); if (rows === 2) crash.shatter(beside(-58), 3, 26); }
      if (rows === 3 || (level === 3 && rows < 3)) traffic.rush();
      if (level === 4) { crash.begin(beside(-74)); if (combo > 1 && rows > 3) life.later(1.2, () => ruin.call(4, false)); }
      const seldom = rares.pick(level, life.heat);
      if (seldom) life.later(1.3, () => { if (seldom === "comet") comet.call(); if (seldom === "eclipse") nova.eclipse(); if (seldom === "burst") distant.burst(); });
    },
    /** Two rocks have met at a place: their light falls on everything near. */
    hit(where: THREE.Vector3) { hit = 1; from.copy(where).normalize(); dust.push.value = Math.max(dust.push.value, 3); swings.hit(.5); },
    step(seconds: number) {
      rares.step(seconds);
      const { heat, still } = life, going = [nova.step(seconds), distant.step(seconds), crash.step(seconds), swings.step(seconds)].some(Boolean);
      hit = hit < .01 ? 0 : hit * Math.exp(-seconds * 3.4);
      // The longer a series lasts, the faster everything drifts past.
      dust.clock.value += seconds * (still ? .3 : 1 + 7 * heat);
      dust.push.value *= Math.exp(-seconds * 1.5); if (dust.push.value < .01) dust.push.value = 0;
      const star = Math.max(0, nova.light), strong = Math.max(star * 1.25, hit);
      if (star * 1.25 >= hit) at.copy(nova.at).normalize(); else at.copy(from);
      echo.value.set(at.x, at.y, at.z, strong * (life.much || 0)); lamp.position.copy(at).multiplyScalar(60); lamp.intensity = strong * 3.2 * life.much; lamp.color.setHex(star * 1.25 >= hit ? 0x9fcbff : 0xffc68a);
      day.intensity = usual * (1 + .55 * Math.min(0, nova.light));
      return going || hit > 0 || dust.push.value > 0;
    },
  };
}
