import * as THREE from "three";
import type { Guests } from "@/features/perabel/solo/blocks/arcade/den/guests";
import type { createOutside } from "@/features/perabel/solo/blocks/arcade/den/outside";
import type { Screens } from "@/features/perabel/solo/blocks/arcade/den/screens";
import { createDebris } from "@/features/perabel/solo/blocks/arcade/fx/debris";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createRares } from "@/features/perabel/solo/blocks/arcade/life/rare";
import type { Swings } from "@/features/perabel/solo/blocks/arcade/life/swings";
import type { Moment } from "@/features/perabel/solo/blocks/block-moments";

const TONES = ["#ff5a5f", "#ffc84a", "#7be06a", "#5ad8ff", "#8f6bff", "#ff7fc0", "#ffffff"], BEAT = 60 / 114;
/** How long the room is made of dots, and how long the change runs through it, in seconds. How far its furthest corner lies from the board. */
const WORLD = 6.2, RUN = 1.1, DEEP = 130;
type Parts = { scene: THREE.Object3D; life: Life; screens: Screens; outside: Pick<ReturnType<typeof createOutside>, "fireworks" | "meteors" | "step">; guests: Pick<Guests, "send" | "step" | "many" | "clear">; swings: Swings; cones: Swings; dots: { value: THREE.Vector4 }; desk: number; large: number };

/** The room of games answers in the language of its time: Nobi on the screens follows the blocks, things hop on the desk, and for a cleared board the whole room becomes a game for a few seconds. */
export function createDenShow({ scene, life, screens, outside, guests, swings, cones, dots, desk, large }: Parts) {
  const luck = createLuck(), rares = createRares([{ name: "gold", level: 2, heat: .2, chance: .35, rest: 120 }, { name: "hidden", level: 2, heat: .3, chance: .3, rest: 170 }, { name: "meteors", level: 3, heat: .3, chance: .4, rest: 150 }] as const);
  const bits = createDebris(scene, { voxel: 150 }, { from: [-.3, .85, .5], sun: 0xffe0b8, sky: 0x7a8fc8, ground: 0x6a4634 }, true);
  /** A place of the room in the scene */
  const spot = (x: number, y: number, z: number) => [x * large, desk + (y - desk) * large, z * large] as const, glasses = [[-21, -6, -14], [-20, 2, -16], [18, -5, -10]] as const;
  let world = Infinity, music = 0, beat = 0, next = 0, blaze = 0, wait = 0;
  const stars = (many: number, wide = 1) => { for (let i = life.count(many); i--;) { const side = luck.sign(), [x, y, z] = spot(side * luck.span(13, 24), luck.span(desk + 4, 3), luck.span(-17, -6)); life.motes.add({ look: luck.chance(.4) ? "star" : "pixelight", x, y, z, vx: side * luck.span(-2, 9) * wide, vy: luck.span(1, 13) * wide, vz: luck.bell() * 4, drag: 1.3, fall: luck.span(0, 7), size: luck.small(.5, 1.3), color: luck.pick(TONES), life: luck.span(.7, 1.7), wait: luck.any() * .25, blink: .4, much: .85 }); } };
  /** Cubes fly out of a screen. No two of them are alike in speed, spin, weight, size, life, colour or the way they bounce. */
  const spill = (many: number, late = 0) => {
    for (let i = life.count(many); i--;) {
      const from = glasses[i % 3], [x, y, z] = spot(from[0] + luck.bell() * 3, from[1] + luck.bell() * 2, from[2]), size = luck.small(.45, 1.5), heavy = luck.span(24, 62);
      bits.add({ shape: "voxel", stuff: "plastic", x, y, z, vx: luck.bell() * 9 + (from[0] < 0 ? -5 : 5), vy: luck.span(3, 27), vz: luck.span(2, 17), fall: heavy, drag: luck.span(.05, .8), size, spin: luck.bell() * 2.4, color: luck.pick(TONES), life: luck.span(1.5, 3.8), wait: late + luck.any() * .6, grown: luck.chance(.5) ? .2 : .8, floor: { y: desk + size * .5, bounce: luck.span(.18, .68), slide: luck.span(.45, .85), most: 1 + Math.floor(luck.any() * 4) } });
    }
  };
  const tour = (at: number, late: number, back = false, golden = false) => {
    const way = [[-20.5, -7, -13], [-15, desk, -6.5], [-9, desk, -9], [-1, desk, -11], [8, desk, -9.5], [13, desk, -4.5], [16.5, desk + 1.4, -5.4], [19.5, desk + 1.4, -5.4], [18.6, -6, -10]] as [number, number, number][];
    guests.send(at, back ? way.reverse() : way, late, golden);
  };
  return {
    feel({ kind, side, force, rows, level, combo }: Moment) {
      const { much, still } = life;
      if (kind === "move") screens.walk(side);
      if (kind === "turn") screens.spin(side);
      if (kind === "drop" && !still) { swings.hit(force * much); cones.hit(force * .5 * much); if (force > .5) screens.jump(); }
      if (kind === "start" || kind === "over") screens.grow(0);
      if (kind === "start") { world = Infinity; guests.clear(); }
      if (level < 2 || kind === "safe") return;
      screens.grow(Math.min(12, combo));
      if (level === 5) {
        // The change begins at the board and runs to the far wall; later the room comes back in the same way.
        world = still ? Infinity : 0; music = 4.4; blaze = 1;
        screens.fireworks(5); outside.fireworks(5.4);
        if (still) return;
        for (let i = 0; i < guests.many; i++) tour(i, .9 + i * .42, i === 1);
        life.later(.9, () => { stars(70, 1.6); spill(50); }); life.later(2.6, () => stars(50, 1.4));
        return;
      }
      stars(rows === 1 ? 16 : 26);
      if (rows === 2 || level > 2) screens.cheer();
      if (level > 2) music = Math.max(music, level > 3 ? 2.4 : 1.7);
      if (level === 4) { blaze = 1; screens.fireworks(2.4); outside.fireworks(2); if (!still) { spill(150); swings.hit(.7); } }
      const seldom = rares.pick(level, life.heat);
      if (seldom) life.later(.8, () => { if (seldom === "gold") { screens.gold(6); if (!still) tour(0, .2, luck.chance(.5), true); } if (seldom === "hidden") screens.hide(8); if (seldom === "meteors") outside.meteors(7); });
    },
    /** How strongly the lamps follow the music, and how bright the screens are. */
    room: () => ({ beat, blaze }),
    /** The screens are painted only a few times a second, like the ones of their time. */
    draw(seconds: number) { wait += seconds; if (wait < .07) return; screens.step(wait, life.heat + beat); screens.draw(); wait = 0; },
    step(seconds: number) {
      rares.step(seconds);
      if (music > 0) { music -= seconds; next -= seconds; if (next <= 0) { next = BEAT; beat = life.much; if (!life.still) cones.hit(.9 * life.much); } } else next = 0;
      beat = beat < .01 ? 0 : beat * Math.exp(-seconds * 5.5); blaze = blaze < .01 ? 0 : blaze * Math.exp(-seconds * .8);
      const on = world < WORLD;
      if (on) world += seconds;
      const { value } = dots, run = on ? Math.min(1, world / RUN, Math.max(0, (WORLD - world) / RUN)) : 0;
      value.w = run > 0 ? 1 : 0; value.y = value.x + run * DEEP;
      return [swings.step(seconds), cones.step(seconds), guests.step(seconds), bits.step(seconds), outside.step(seconds, life.still), on, beat > 0, blaze > 0].some(Boolean);
    },
  };
}
