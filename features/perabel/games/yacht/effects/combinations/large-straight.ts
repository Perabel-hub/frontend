import * as THREE from "three";
import { around, between, bring, col, FLOOR, gloom, pickOf, ring, shine, spill, tail, TRAY, v3, wobble, type Combination } from "@/features/perabel/games/yacht/effects/core/kit";
import { runOf } from "@/features/perabel/games/yacht/effects/combinations/small-straight";
import { bounce, easeIn, easeOut, flash, held, overshoot, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { PALETTES, PRISM } from "@/features/perabel/games/yacht/effects/presets/colors";

const RUN = 300, BURST = 720, LAND = 1180;
/** Light runs through the five dice as through a prism and leaves it as an aurora. */
export const largeStraight: Combination = (kit, { dice }) => {
  const { pale } = PALETTES.largeStraight, run = runOf(dice, 5).map((i) => kit.rig.dice[i]), ends = run.map((_, i) => v3(TRAY.x - 3.5 + i * 1.75, 1.15 + Math.sin(i / 4 * Math.PI) * 0.45, TRAY.z + 0.55 - Math.sin(i / 4 * Math.PI) * 0.5)), middle = v3(TRAY.x, 1.7, TRAY.z), stores: THREE.Vector3[][] = PRISM.map(() => []);
  const line = new THREE.CatmullRomCurve3([v3(TRAY.x - 6.4, 0.6, TRAY.z + 1.4), ...ends, v3(TRAY.x + 5.4, 1.6, TRAY.z - 0.4)]);
  /** Five colours side by side, which twine round the way through the dice and grow faster. */
  const ray = (n: number) => (t: number, to: THREE.Vector3) => { const u = easeIn(part(t - n * 13, RUN, BURST + 20), 1.9); line.getPoint(u, to); const a = u * 15 + n * 1.257, off = 0.34 * Math.sin(Math.PI * Math.min(1, u * 1.1)); to.y += Math.sin(a) * off; to.z += Math.cos(a) * off; return to; };
  const rays = PRISM.map((_, n) => ray(n)), reached = (i: number) => RUN + (BURST - RUN) * ((i + 1) / 6) ** (1 / 1.9);
  return {
    points: { at: v3(TRAY.x, 2.5, TRAY.z + 1.55), high: 1.3, from: 1180 },
    cues: [
      [RUN - 180, () => { for (let i = 0, count = kit.level.much(70, 32); i < count; i++) { const p = kit.particles.send(i % 4 ? "mote" : "bubble", TRAY.x + between(-4.3, 4.3), between(0.1, 0.6), TRAY.z + between(-2, 2)); p.wait = Math.random() * 0.4; p.velocity.set(between(0.2, 1.4), between(0.3, 1.4), 0); p.turbulence = 2.4; p.drag = 1.2; p.lifetime = between(0.6, 1.2); p.startScale = between(0.02, 0.06); p.color.set(pickOf(PRISM)); p.twinkle = between(2, 5); p.brightness = 1.6; } }],
      ...run.map((die, i): [number, () => void] => [reached(i), () => { for (let n = 0, count = kit.level.much(14, 7); n < count; n++) { const p = kit.particles.send(n % 3 ? "streak" : "sparkle", die.at.x, die.at.y, die.at.z); p.velocity.set(between(1, 6), between(-1.6, 2.6), between(-2, 2)); p.drag = 3; p.stretch = n % 3 ? 0.05 : 0; p.lifetime = between(0.25, 0.6); p.startScale = n % 3 ? 0.03 : 0.16; p.color.set(PRISM[i]); p.endColor.set(pale); p.brightness = 2.4; } }]),
      [BURST, () => {
        kit.camera.hit(); kit.camera.stop();
        for (let i = 0, count = kit.level.much(70, 30); i < count; i++) { const a = around(i, count, 1), one = kit.debris.send(i % 3 ? "crystal" : "triangle", "prism", middle.x + Math.cos(a) * 1.6, middle.y, middle.z + Math.sin(a) * 0.5), out = between(1.4, 6); one.speed.set(Math.cos(a) * out, between(0.5, 5.4), Math.sin(a) * out * 0.8); one.size = between(0.1, 0.36); one.spin = between(1.5, 8); one.life = between(0.9, 1.8); one.gravity = 5.5; one.drag = 0.8; one.color.set(PRISM[i % 5]); }
        for (let i = 0, count = kit.level.much(210, 92); i < count; i++) { const a = i / count * 6.283, p = kit.particles.send(pickOf(["mote", "streak", "sparkle", "diamond", "mote"] as const), middle.x + Math.cos(a) * 1.3, middle.y, middle.z + Math.sin(a) * 0.5), out = between(1, 8.5), long = p.textureIndex === 2; p.velocity.set(Math.cos(a) * out, between(-0.5, 4), Math.sin(a) * out * 0.8); p.drag = 2.3; p.gravity = 0.9; p.turbulence = 2.4; p.stretch = long ? 0.06 : 0; p.lifetime = between(0.5, 1.5); p.startScale = p.textureIndex === 11 ? between(0.1, 0.26) : long ? 0.035 : between(0.03, 0.07); p.color.set(PRISM[Math.floor(a / 6.283 * 5)]); p.endColor.set(pale); p.twinkle = long ? 0 : between(2, 6); p.brightness = 1.9; }
      }],
    ],
    draw(t) {
      const before = t < BURST, on = flash(t, BURST, 300), u = part(t, BURST, BURST + 560), v = part(t, BURST + 60, BURST + 900), home = (i: number) => part(t, LAND + i * 55, LAND + 250 + i * 55);
      gloom(kit, 0.74 * held(t, 0, 320, 1250, 1750), "#050612"); kit.camera.zoom(held(t, 80, BURST, BURST + 260, 1550));
      run.forEach((die, i) => {
        // Each follows a little later than the one before, goes too far and swings back.
        const go = overshoot(part(t, i * 30, 290 + i * 30), 1.1), down = home(i), color = col(PRISM[i]);
        bring(die, ends[i], t < LAND ? go : 1 - easeIn(down, 2)); if (down >= 1) die.off.set(0, 0.07 * bounce(part(t, LAND + 250 + i * 55, LAND + 430 + i * 55)), 0);
        die.off.y += 0.06 * Math.sin(kit.time * 4 + i) * (1 - down); wobble(die, 0.16 * Math.sin(Math.PI * part(t, i * 30, 330 + i * 30)) + 0.05 * (1 - down), kit.time * 1.7, i);
        const lit = t > reached(i) ? 1 : 0.25 * part(t, 60, 260); die.tone.copy(color); die.rim = (lit * 0.9 + flash(t, reached(i), 180)) * (1 - part(t, 1300, 1700)); die.pips = lit * 1.1 * (1 - part(t, 1300, 1700)); die.sweep = part(t, reached(i) - 30, reached(i) + 200);
        spill(kit, die.at.x, die.at.z, 1.7, color, (0.5 + lit * 0.7) * part(t, 40, 260) * (1 - part(t, 1350, 1700)));
        const wave = part(t, LAND + 250 + i * 55, LAND + 520 + i * 55); if (wave > 0) ring(kit, v3(die.base.x, FLOOR + 0.03, die.base.z), 0.5 + easeOut(wave) * 0.9, 0.09, color, (1 - wave) * 1.1, { power: 1.3 });
      });
      if (t > RUN && t < BURST + 120) PRISM.forEach((name, n) => { const at = tail(kit, rays[n], t, 210, { color: col(name), width: 0.17, alpha: 1 - part(t, BURST, BURST + 120), power: 1.7, steps: 22, seed: n / 5 }, stores[n]); shine(kit, "glow", at, 0.5, col(name), Number(before), [], 1.8); });
      if (!before) {
        shine(kit, "glow", middle, 1.6 + 2.6 * easeOut(u), col(pale), on * 0.55, [], 1.1); shine(kit, "fan", middle, 7, col(pale), flash(t, BURST, 620) * 0.65, [16, 1.5, t / 3000, 0.04]); shine(kit, "flare", middle, 8, col(pale), on);
        PRISM.forEach((name, n) => ring(kit, middle, 0.4 + easeOut(u, 2) * (5.4 + n * 0.35), 0.05, col(name), (1 - u) * 0.9, { turn: kit.facing, power: 1.3 })); ring(kit, v3(middle.x, FLOOR + 0.03, middle.z), 0.4 + easeOut(v) * 5, 0.14, col("#9fc8ff"), 1 - v);
        const veil = held(t, BURST + 30, BURST + 260, 1400, 1850); [-3, -1, 1.2, 3.1].forEach((x, n) => kit.sheets.draw("aurora", { x: TRAY.x + x, y: 2, z: TRAY.z - 1.5 }, { size: 2.3, tall: 2.3 * (0.35 + 0.65 * easeOut(v)), turn: kit.facing, color: col(PRISM[n]), alpha: veil * 0.62, more: [0.55, 0, n * 0.23] }));
        kit.warp.wave(middle, 0.4 + easeOut(u, 2) * 8, (1 - u) * 0.055); kit.warp.split(on + 0.25 * veil);
        if (t > 940) kit.titles.draw(0, kit.facing, { at: v3(TRAY.x, 2.5, TRAY.z - 0.45), high: 1.42, shown: part(t, 940, 1200), shine: smooth(part(t, 1180, 1560)), glow: 0.7, gone: part(t, 1620, 1880), time: kit.time });
      }
      const at = before ? rays[2](t, v3()) : middle;
      kit.light.shine(0, v3(at.x, at.y + 0.5, at.z), before ? col(PRISM[Math.min(4, Math.floor(part(t, RUN, BURST) * 5))]) : col(pale), before ? 26 * part(t, RUN, RUN + 80) : 110 * on + 14 * (1 - part(t, 1100, 1700))); kit.light.shine(1, v3(TRAY.x + Math.sin(t / 260) * 3, 2, TRAY.z - 1), col(PRISM[Math.floor(t / 190) % 5]), before ? 0 : 20 * (1 - part(t, 1200, 1750)));
    },
  };
};
