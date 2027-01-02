import * as THREE from "three";
import { around, between, col, FLOOR, ring, shine, spill, tail, TRAY, v3, type Combination } from "@/features/perabel/games/yacht/effects/core/kit";
import { easeIn, easeOut, flash, held, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { PALETTES } from "@/features/perabel/games/yacht/effects/presets/colors";

/** One light leaves each die, as large as its number. They swing together and melt into a sphere of silver, which becomes the points. */
export const choice: Combination = (kit, { dice, points }) => {
  const { main, deep, pale } = PALETTES.choice, rich = points / 30, stores: THREE.Vector3[][] = dice.map(() => []), middle = v3();
  for (const { base } of kit.rig.dice) middle.add(base);
  middle.divideScalar(5).setY(1.75); middle.x = (middle.x + TRAY.x) / 2;
  const way = (i: number) => { const die = kit.rig.dice[i], side = i % 2 ? 1 : -1; return (t: number, to: THREE.Vector3) => { const u = smooth(part(t, 70 + i * 22, 340 + i * 14)), from = die.base, dx = middle.x - from.x, dz = middle.z - from.z; to.lerpVectors(from, middle, u); to.x += -dz * 0.45 * side * Math.sin(Math.PI * u); to.z += dx * 0.45 * side * Math.sin(Math.PI * u); to.y += Math.sin(Math.PI * u) * 0.9 + 0.5 * (1 - u); return to; }; };
  const ways = dice.map((_, i) => way(i));
  return {
    points: { at: v3(middle.x, middle.y + 0.3, middle.z + 0.5), high: 1.7, from: 400 },
    cues: [[70, () => {
      const count = kit.level.much(46, 24) * (0.5 + rich * 0.7);
      for (let i = 0; i < count; i++) { const die = kit.rig.dice[i % 5], p = kit.particles.send(i % 3 ? "mote" : "streak", die.at.x + between(-0.4, 0.4), die.at.y + 0.5, die.at.z + between(-0.4, 0.4)); p.wait = Math.random() * 0.14; p.velocity.set(between(-0.6, 0.6), between(0.6, 1.8), between(-0.6, 0.6)); p.centre.copy(middle); p.attraction = between(20, 34); p.vortex = between(3, 9); p.drag = 2.6; p.stretch = i % 3 ? 0 : 0.05; p.lifetime = 0.5; p.startScale = between(0.02, 0.05); p.color.set(i % 2 ? pale : main); p.brightness = 2; }
    }], [390, () => { const count = kit.level.much(44, 20) * (0.4 + rich); for (let i = 0; i < count; i++) { const a = around(i, count, 1), p = kit.particles.send(i % 4 ? "mote" : "star", middle.x, middle.y, middle.z), out = between(0.6, 3.2); p.velocity.set(Math.cos(a) * out, between(-0.6, 1.6), Math.sin(a) * out); p.drag = 3.4; p.turbulence = 1.5; p.lifetime = between(0.3, 0.7); p.startScale = i % 4 ? between(0.02, 0.045) : 0.13; p.color.set(pale); p.endColor.set(deep); p.twinkle = between(3, 7); p.brightness = 2.2; } }]],
    draw(t) {
      kit.rig.dice.forEach((die, i) => {
        die.tone.copy(col(pale)); die.pips = held(t, i * 18, 70 + i * 18, 160, 420) * 1.1; die.upto = part(t, i * 18, 90 + i * 18); die.rim = held(t, 20, 90, 140, 380) * 0.5;
        if (t > 60 && t < 400) { const size = 0.15 + die.n * 0.05, at = tail(kit, ways[i], t, 130, { color: col(main), width: 0.05 + die.n * 0.025, alpha: part(t, 60, 110), power: 1.3, steps: 12 }, stores[i]); shine(kit, "glow", at, size * 1.7, col(pale), 1 - part(t, 370, 400), [], 1.3); }
      });
      const grown = smooth(part(t, 230, 400)), gone = part(t, 400, 500);
      if (grown > 0 && gone < 1) { shine(kit, "sun", middle, 0.95 + rich * 0.55, col(main), grown * (1 - gone), [0.2 + 0.16 * grown], 1); shine(kit, "flare", middle, 2.4 + rich * 2, col(pale), grown * (1 - gone) * 0.5); }
      const u = part(t, 390, 600);
      if (u > 0) { ring(kit, v3(middle.x, FLOOR + 0.03, middle.z), 0.4 + easeOut(u) * 2.6, 0.09, col(main), (1 - u) * 0.9); ring(kit, middle, 0.3 + easeOut(u) * 1.5, 0.07, col(pale), (1 - easeIn(u, 1)) * 0.7, { turn: kit.facing }); }
      spill(kit, middle.x, middle.z, 2.8, col(main), grown * (1 - gone) * 0.7 + flash(t, 395, 160) * 0.5);
      kit.light.shine(0, middle, col(pale), (grown * (1 - gone) + flash(t, 395, 160)) * (8 + 14 * rich));
    },
  };
};
