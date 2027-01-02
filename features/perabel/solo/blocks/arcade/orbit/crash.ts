import * as THREE from "three";
import { createDebris } from "@/features/perabel/solo/blocks/arcade/fx/debris";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import type { Life } from "@/features/perabel/solo/blocks/arcade/life/life";
import { meteor } from "@/features/perabel/solo/blocks/arcade/meteors";

const MEET = .62, SHAPES = ["rock0", "rock1", "rock2", "rock3", "splinter"] as const, STONE = ["#a39689", "#8b7f77", "#b6a48f", "#7d7470"];

/** Rocks that break. Nothing pulls their pieces down and no air holds them back: each keeps its way and its own turn until it is lost in the dark. */
export function createCrash(space: THREE.Object3D, stone: THREE.Material, life: Life, sun: THREE.Vector3, detailed: boolean, onHit: (at: THREE.Vector3) => void) {
  const luck = createLuck(), pieces = createDebris(space, { rock0: 34, rock1: 34, rock2: 34, rock3: 34, splinter: 60 }, { from: [sun.x, sun.y, sun.z], sun: 0xfff2dc, sky: 0x3a4f86, ground: 0x223a66 });
  const pair = [11, 29].map(seed => { const it = new THREE.Mesh(meteor(detailed ? 22 : 10, seed), stone); it.visible = false; it.userData.moves = true; space.add(it); return { it, from: new THREE.Vector3(), axis: new THREE.Vector3(.4, 1, .2).normalize(), size: 1 }; });
  const where = new THREE.Vector3(), v = new THREE.Vector3();
  let t = Infinity;
  function scatter(at: THREE.Vector3, many: number, size: number, fast: number, hot: number, much = 1) {
    for (let i = life.count(many); i--;) {
      const big = luck.any() ** 3, y = luck.span(-1, 1), a = luck.any() * 6.283, r = Math.sqrt(1 - y * y), own = fast * (1.25 - big) * luck.span(.35, 1.2);
      v.set(Math.cos(a) * r, y, Math.sin(a) * r * .7);
      pieces.add({ shape: luck.pick(SHAPES), stuff: "stone", x: at.x + v.x * size, y: at.y + v.y * size, z: at.z + v.z * size, vx: v.x * own, vy: v.y * own, vz: v.z * own, size: size * (.07 + .42 * big), spin: luck.bell() * (.16 + .7 * (1 - big)), color: luck.pick(STONE), heat: hot * luck.span(.4, 1), life: luck.span(3.5, 7), grown: .25 });
    }
    for (let i = life.count(many * .9); i--;) { const a = luck.any() * 6.283, own = fast * luck.span(.3, 1.3); life.motes.add({ look: luck.chance(.45) ? "smoke" : "dot", x: at.x + luck.bell() * size * .4, y: at.y + luck.bell() * size * .4, z: at.z + luck.bell() * size * .3, vx: Math.cos(a) * own, vy: Math.sin(a) * own, vz: luck.bell() * own * .4, drag: .5, swirl: .6, size: luck.small(size * .08, size * .5), color: luck.pick(["#c9a98a", "#9fb4dc", "#e8c9a0"]), life: luck.span(1.4, 3.4), grown: 2.6, much: .34 * much }); }
  }
  return {
    /** A small rock goes to pieces at a place. */
    shatter(at: THREE.Vector3, size: number, many: number) { scatter(at, many, size, 9, .7); life.motes.add({ look: "flare", x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, size: size * 2.4, color: "#ffc27a", life: .4, much: .8 }); },
    /** Two of them come out of the dark and meet. */
    begin(at: THREE.Vector3) {
      if (t <= MEET) return;
      where.copy(at); t = 0;
      const a = luck.any() * .9 - .45, side = luck.sign();
      pair.forEach((one, i) => { const s = i ? -1 : 1; one.size = luck.span(6.2, 8.6); one.from.set(Math.sin(a) * 34 * s * side, Math.cos(a) * 62 * s, -26 * s); one.axis.set(luck.bell(), luck.bell(), luck.bell() + .1).normalize(); one.it.scale.setScalar(one.size); });
    },
    step(seconds: number) {
      if (t <= MEET) {
        t += seconds;
        const left = Math.max(0, 1 - t / MEET);
        pair.forEach(({ it, from, axis, size }, i) => { it.visible = t < MEET; it.position.copy(where).addScaledVector(from, left).addScaledVector(v.copy(from).normalize(), size * .8); it.setRotationFromAxisAngle(axis, i + t * 1.7); });
        if (t >= MEET) {
          const { x, y, z } = where, still = { x, y, z, vx: 0, vy: 0, vz: 0 };
          scatter(where, 110, 9, 21, 1);
          life.motes.add({ look: "flare", ...still, size: 34, color: "#fff0d4", cold: "#ff8a3c", life: .7, grown: .5, much: 1 });
          life.motes.add({ look: "ring", ...still, size: 5, color: "#cfe6ff", life: 1.5, grown: 17, much: .6 });
          life.motes.add({ look: "ring", ...still, size: 4, color: "#ffb26b", life: 1.1, grown: 10, much: .55, wait: .08 });
          for (let i = life.count(60); i--;) { const a = luck.any() * 6.283, own = luck.span(18, 62); life.motes.add({ look: "streak", ...still, vx: Math.cos(a) * own, vy: Math.sin(a) * own, vz: luck.bell() * 20, drag: .6, long: .1, size: luck.small(.16, .5), color: "#ffdba0", cold: "#ff5a1c", life: luck.span(.6, 1.6) }); }
          onHit(where);
        }
      }
      return pieces.step(seconds) || t <= MEET;
    },
  };
}
