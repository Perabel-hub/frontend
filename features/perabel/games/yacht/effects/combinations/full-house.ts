import * as THREE from "three";
import { around, between, bring, col, FLOOR, gloom, pickOf, ring, shine, spill, tail, TRAY, v3, wobble, type Combination } from "@/features/perabel/games/yacht/effects/core/kit";
import { easeIn, easeOut, flash, held, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { PAIR_PINK, PALETTES, THREE_BLUE } from "@/features/perabel/games/yacht/effects/presets/colors";

/** Which dice are the three and which the pair. Five alike are parted as well. */
export function parted(dice: number[]) {
  const many = (n: number) => dice.filter((one) => one === n).length, most = [...dice].sort((a, b) => many(b) - many(a))[0], three = dice.flatMap((n, i) => n === most ? [i] : []).slice(0, 3);
  return { three, pair: dice.flatMap((_, i) => three.includes(i) ? [] : [i]) };
}
const MEET = 680;
/** Two lights, blue and pink, dance round each other ever closer until they become one. */
export const fullHouse: Combination = (kit, { dice }) => {
  const { main, pale } = PALETTES.fullHouse, { three, pair } = parted(dice), blue = col(THREE_BLUE), pink = col(PAIR_PINK), middle = v3(TRAY.x, 1.9, TRAY.z - 0.1), ground = v3(middle.x, FLOOR + 0.03, middle.z), stores: THREE.Vector3[][] = Array.from({ length: 4 }, () => []);
  const ends = new Map([...three.map((i, n) => [i, v3(TRAY.x - 2.5 + Math.cos(n * 2.094 - 0.5) * 0.85, 0.53, TRAY.z + Math.sin(n * 2.094 - 0.5) * 1.0)] as const), ...pair.map((i, n) => [i, v3(TRAY.x + 2.4 + (n ? 0.5 : -0.5), 0.53, TRAY.z + (n ? 0.75 : -0.75))] as const)]);
  /** Faster and closer towards the middle. */
  const orb = (side: number, late = 0) => (t: number, to: THREE.Vector3) => { const u = part(t - late, 90, MEET), a = (side ? 0 : Math.PI) + (u * 1.2 + u * u * u * 2.3) * Math.PI * 2, r = 2.5 * (1 - easeIn(u, 2.2)); return to.set(middle.x + Math.cos(a) * r, 0.7 + 1.2 * smooth(part(t - late, 60, 420)) + Math.sin(a * 1.5 + side * 3) * 0.3 * (1 - u), middle.z + Math.sin(a) * r * 0.72); };
  const ways = [orb(0), orb(1), orb(0, 50), orb(1, 50)], here = v3();
  return {
    points: { at: v3(TRAY.x, 2.3, TRAY.z + 1.5), high: 1.15, from: 980 },
    cues: [
      ...Array.from({ length: 7 }, (_, n): [number, () => void] => [230 + n * 62, () => { const count = kit.level.much(12, 6); for (let i = 0; i < count; i++) { const side = i % 2; ways[side](230 + n * 62, here); const p = kit.particles.send(i % 3 ? "mote" : "star", here.x, here.y, here.z); p.velocity.randomDirection().multiplyScalar(between(0.2, 1.1)); p.turbulence = 2.2; p.drag = 1.6; p.lifetime = between(0.4, 0.9); p.startScale = i % 3 ? between(0.025, 0.05) : 0.12; p.color.copy(n % 3 === 2 ? col(main) : side ? pink : blue); p.endColor.set(main); p.twinkle = between(2, 6); p.brightness = 2; } }]),
      [MEET, () => {
        kit.camera.hit(); kit.camera.stop();
        for (let i = 0, count = kit.level.much(44, 20); i < count; i++) { const a = around(i, count, 1), one = kit.debris.send(i % 3 ? "crystal" : "splinter", i % 4 ? "crystal" : "glass", middle.x, middle.y, middle.z), out = between(1.6, 5.2); one.speed.set(Math.cos(a) * out, between(-0.5, 4.4), Math.sin(a) * out * 0.8); one.size = between(0.1, 0.32); one.spin = between(2, 9); one.life = between(0.8, 1.5); one.gravity = 6.5; one.drag = 0.9; one.color.set(Math.cos(a) < 0 ? i % 3 ? THREE_BLUE : "#bcd8ff" : i % 3 ? PAIR_PINK : "#ffd0e6"); }
        for (let i = 0, count = kit.level.much(130, 62); i < count; i++) { const a = Math.random() * 6.3, up = between(-0.7, 1), p = kit.particles.send(pickOf(["mote", "mote", "sparkle", "bubble"] as const), middle.x, middle.y, middle.z), out = between(0.6, 5); p.velocity.set(Math.cos(a) * out, up * out * 0.6, Math.sin(a) * out * 0.8); p.drag = 2.6; p.turbulence = 2.6; p.gravity = 0.5; p.lifetime = between(0.5, 1.3); const star = p.textureIndex === 11; p.startScale = star ? between(0.1, 0.24) : between(0.025, 0.06); p.color.copy(Math.cos(a) < 0 ? blue : pink); p.endColor.set(main); p.twinkle = between(2, 7); p.brightness = 2.2; }
      }],
    ],
    draw(t) {
      const near = part(t, 90, MEET), before = t < MEET, on = flash(t, MEET, 260), u = part(t, MEET, MEET + 460), v = part(t, MEET + 20, MEET + 800), calm = 1 - smooth(part(t, 1120, 1440));
      gloom(kit, 0.68 * held(t, 0, 320, MEET + 60, 1350), "#070512"); kit.camera.zoom(held(t, 100, MEET, MEET + 200, 1250));
      kit.rig.dice.forEach((die, i) => {
        const side = three.includes(i) ? 0 : 1, group = side ? pair : three, n = group.indexOf(i), go = smooth(part(t, 0, 330)), afloat = go * calm;
        bring(die, ends.get(i)!, go, 0.4); die.off.y += 0.12 * afloat * (1 + Math.sin(kit.time * 5 + i)) * 0.5; wobble(die, 0.06 * afloat, kit.time * 2, i);
        die.tone.copy(side ? pink : blue); die.rim = held(t, 0, 140, 1000, 1350) * 1.1; die.pips = held(t, 20, 160, 900, 1300);
        spill(kit, die.at.x, die.at.z, 1.5, side ? pink : blue, held(t, 0, 200, 1000, 1350) * 0.95);
        const next = kit.rig.dice[group[(n + 1) % group.length]];
        if (n < group.length - 1 || group.length > 2) kit.strips.draw([die.at.clone(), next.at.clone()], { look: "line", color: side ? pink : blue, width: 0.05, alpha: held(t, 120, 260, MEET - 80, MEET) * 0.8, power: 1.3 });
      });
      if (before) {
        [0, 1].forEach((side) => {
          const color = side ? pink : blue, at = tail(kit, ways[side], t, 330, { color, width: 0.3, look: "ribbon", alpha: part(t, 90, 200) * 0.85, power: 1.4, steps: 30, seed: side * 0.4 }, stores[side]).clone();
          tail(kit, ways[side], t, 190, { color, width: 0.12, alpha: part(t, 90, 180), power: 1.7, steps: 18 }, stores[side + 2]);
          shine(kit, "glow", at, 0.75 + near * 0.3, color, part(t, 60, 160), [], 1.7); spill(kit, at.x, at.z, 1.5, color, 0.5 * part(t, 90, 200));
        });
        kit.warp.pull(middle, 2.2, 0.2 * easeIn(near));
      } else {
        shine(kit, "glow", middle, 1.6 + 3 * easeOut(u), col(pale), on * 0.6, [], 1.2); shine(kit, "flare", middle, 6.5, col("#d9b8ff"), on);
        // The two colours run out at different speeds.
        ring(kit, middle, 0.3 + easeOut(u, 2.4) * 4.8, 0.12, blue, (1 - u) * 1.2, { power: 1.5, turn: kit.facing }); ring(kit, ground, 0.3 + easeOut(v) * 4.4, 0.16, pink, (1 - v) * 1.2, { power: 1.4, luck: 0.4 });
        const veil = held(t, MEET, MEET + 160, 1020, 1400); for (const [x, size, color, luck] of [[-1.5, 2.4, blue, 0.1], [1.5, 2.4, pink, 0.5], [0, 3, col(main), 0.8]] as const) kit.sheets.draw("aurora", { x: middle.x + x, y: 1.5, z: TRAY.z - 1.2 }, { size, tall: 1.8 * (0.4 + 0.6 * easeOut(v)), turn: kit.facing, color, alpha: veil * 0.5, more: [0.25, 0, luck] });
        kit.warp.wave(middle, 0.3 + easeOut(u, 2) * 5, (1 - u) * 0.04); kit.warp.split(on * 0.5);
        const come = easeOut(part(t, 850, 1010));
        if (t > 850) kit.titles.draw(0, kit.facing, { at: v3(TRAY.x, 2.3, TRAY.z - 0.3), high: 1.75 * (0.86 + 0.14 * come), shown: come * 2, shine: smooth(part(t, 930, 1300)), glow: 0.7, gone: part(t, 1380, 1620), time: kit.time });
      }
      const sway = Math.sin(kit.time * 6) * 0.1;
      kit.light.shine(0, before ? ways[0](t, v3()) : middle, before ? blue : col(pale), before ? 16 * part(t, 60, 300) : 90 * on + 14 * (1 - part(t, 900, 1400))); kit.light.shine(1, before ? ways[1](t, v3()) : v3(middle.x + 2 + sway, 1.5, middle.z), before ? pink : col(main), before ? 16 * part(t, 60, 300) : 30 * on + 12 * (1 - part(t, 900, 1400)));
    },
  };
};
