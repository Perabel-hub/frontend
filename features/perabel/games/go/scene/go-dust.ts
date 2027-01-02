import * as THREE from "three";
import { luck } from "@/features/perabel/shared/effects/clock";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { createParticles } from "@/features/perabel/games/yacht/effects/core/particle-system";

const WOOD = new THREE.Color(0xe8c891), WARM = new THREE.Color(0xf7dfae), { between } = luck;
/** The most specks for one thing that happens, on a computer. A phone gets half of them. */
export const budget = { place: 4, take: 7, great: 16, win: 22 };

/** A little dust of the wood. All of it comes from one pool that is made once, and a device that is slow gets less and less. */
export function createDust(parent: THREE.Object3D, cell: number, graphics: Graphics, compact: boolean, still: boolean) {
  const dots = createParticles(parent, 48, 0.005), share = compact ? 0.5 : graphics.colorGrade ? 1 : 0.7;
  let left = 1, slow = 0, each = 0, owed = 0;
  /** How many of them are sent. What is less than one is sent now and then. */
  const count = (most: number) => { if (still) return 0; const many = most * share * left; return Math.floor(many) + Number(luck.next() < many % 1); };
  function send(x: number, y: number, z: number, size: number, life: number, fast: number, rise: number, color: THREE.Color, opacity: number) {
    const way = between(0, Math.PI * 2), p = dots.send("mote", x, y, z);
    p.velocity.set(Math.cos(way) * fast * cell, rise * cell, Math.sin(way) * fast * cell);
    p.position.x += Math.cos(way) * cell * 0.45; p.position.z += Math.sin(way) * cell * 0.45;
    p.startScale = size * cell; p.endScale = size * cell * 0.5; p.lifetime = life; p.drag = 7; p.gravity = 0.9 * cell; p.opacity = opacity; p.solid = true; p.brightness = 1;
    p.color.copy(color); p.endColor.copy(color);
    return p;
  }
  return {
    /** What a stone that is put down drives out from under it: a few specks, not every time, and none further than a fifth of a cell. */
    place(x: number, z: number) {
      if (luck.next() > 0.72) return;
      for (let n = count(between(1, budget.place)); n > 0; n--) send(x, 0.02, z, between(0.022, 0.04), between(0.1, 0.22), between(0.7, 1.5), between(0.15, 0.5), WOOD, between(0.25, 0.45));
    },
    /** So many stones are about to be taken. Together they get no more than one capture may have. */
    expect(stones: number) { each = Math.min(1, (stones >= 20 ? budget.great : budget.take) / stones); owed = 0; },
    lift(x: number, z: number, stones: number) {
      owed += stones === 1 ? 3 : each;
      for (let n = count(Math.floor(owed)); n > 0; n--) send(x, 0.03, z, between(0.025, 0.045), between(0.16, 0.3), between(0.2, 0.6), between(0.4, 0.9), WOOD, between(0.25, 0.4));
      owed %= 1;
    },
    /** Motes that hang in the warm light over the board of a winner. */
    motes(across: number, deep: number) {
      for (let n = count(budget.win); n > 0; n--) {
        const p = send(between(-across, across), between(0.3, 0.9), between(-deep, deep), between(0.05, 0.09), between(0.8, 1.15), 0.3, between(0.3, 0.8), WARM, between(0.3, 0.55));
        p.gravity = 0; p.drag = 1; p.turbulence = 0.5; p.wait = between(0, 0.3);
      }
    },
    /** Hears how long each picture took. */
    pace(passed: number) {
      slow = passed > 34 && passed < 400 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 10) { slow = 0; left *= 0.5; }
    },
    step: (seconds: number) => dots.step(seconds),
    get live() { return dots.pool.live; },
    clear: () => dots.clear(),
    dispose: () => dots.dispose(),
  };
}
