import * as THREE from "three";
import { around, between, bolt, bring, col, FLOOR, gloom, pickOf, ring, shine, spill, TRAY, v3, wobble, type Combination } from "@/features/perabel/games/yacht/effects/core/kit";
import { bounce, easeIn, easeOut, flash, held, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { GOLD, PALETTES } from "@/features/perabel/games/yacht/effects/presets/colors";

const RISE = 350, PRESS = 900, STILL = 1170, NOVA = 1250, TITLE = 1610, LAND = 2260;
/** Time stands still, gravity turns round, a small sun is born between the dice and becomes a supernova. */
export const yacht: Combination = (kit) => {
  const { main, deep, pale } = PALETTES.yacht, { dice } = kit.rig, middle = v3(TRAY.x, 2.1, TRAY.z + 0.1), ground = v3(middle.x, FLOOR + 0.03, middle.z), name = v3(TRAY.x, 2.9, TRAY.z - 0.3);
  const corner = (i: number, r: number, turn: number) => { const a = -Math.PI / 2 + i * Math.PI * 0.4 + turn; return v3(middle.x + Math.cos(a) * r, middle.y + Math.sin(a * 2 + i) * 0.12, middle.z + Math.sin(a) * r * 0.82); };
  // Each takes the corner that lies on its side, so that they do not cross.
  const order = dice.map((die, i) => ({ i, a: Math.atan2(die.base.z - middle.z, die.base.x - middle.x) })).sort((a, b) => a.a - b.a).map(({ i }) => i), rings = [[1.25, 0.2, 2.6, 0.9], [-0.6, 0.9, 3.0, -1.5], [0.35, -0.7, 3.4, 2.2], [1.0, 1.1, 2.1, -3]].map(([x, z, size, pace]) => ({ turn: new THREE.Euler(x, 0, z), size, pace })), leaning = new THREE.Quaternion();
  const rays = kit.level.rich ? 24 : 12;
  return {
    points: { at: v3(TRAY.x, 2.7, TRAY.z + 1.95), high: 1.6, from: 1790 },
    cues: [
      [0, () => { for (let i = 0, count = kit.level.much(80, 34); i < count; i++) { const p = kit.particles.send("mote", middle.x + between(-4.6, 4.6), between(0.2, 3.6), middle.z + between(-2.8, 2.8)); p.velocity.set(between(-0.05, 0.05), between(-0.03, 0.05), between(-0.05, 0.05)); p.lifetime = between(0.9, 1.3); p.startScale = between(0.015, 0.04); p.depth = i % 9 ? 0 : between(0.4, 1); p.color.set(i % 2 ? main : "#cfd6e6"); p.opacity = 0.8; p.twinkle = between(0.5, 1.6); p.brightness = 1.7; } }],
      [RISE, () => { for (let i = 0, count = kit.level.much(150, 64); i < count; i++) { const a = Math.random() * 6.3, far = between(1, 5), p = kit.particles.send(i % 6 ? "mote" : "streak", middle.x + Math.cos(a) * far, FLOOR + 0.05, middle.z + Math.sin(a) * far * 0.8); p.wait = Math.random() * 0.5; p.velocity.set(0, between(0.9, 2.6), 0); p.centre.copy(middle); p.attraction = between(5, 13); p.vortex = between(4, 9); p.drag = 1; p.stretch = i % 6 ? 0 : 0.06; p.lifetime = between(0.5, 0.95); p.startScale = between(0.02, 0.05); p.color.set(pickOf(GOLD)); p.brightness = 2.2; } }],
      [PRESS, () => { for (let i = 0, count = kit.level.much(110, 46); i < count; i++) { const way = v3().randomDirection(), p = kit.particles.send("streak", middle.x + way.x * between(2, 4.4), Math.max(0.1, middle.y + way.y * 2), middle.z + way.z * between(1.6, 3.4)); p.wait = Math.random() * 0.14; p.centre.copy(middle); p.attraction = between(45, 80); p.vortex = 9; p.drag = 1.2; p.stretch = 0.055; p.lifetime = 0.3; p.startScale = between(0.02, 0.045); p.color.set(pickOf(GOLD)); p.endColor.set(pale); p.brightness = 2.8; } }],
      [STILL, () => kit.camera.stop()],
      [NOVA, () => {
        kit.camera.hit();
        const { particles, debris, level } = kit;
        for (let i = 0, count = level.much(180, 80); i < count; i++) { const way = v3().randomDirection(), p = particles.send("streak", middle.x, middle.y, middle.z), out = between(4, 15); p.velocity.set(way.x * out, Math.abs(way.y) * out * 0.7 - 1, way.z * out * 0.85); p.drag = 2.2; p.gravity = 5; p.restitution = 0.3; p.stretch = 0.06; p.lifetime = between(0.35, 1); p.startScale = between(0.02, 0.055); p.color.set(GOLD[0]); p.endColor.set(GOLD[3]); p.brightness = 3.2; }
        for (let i = 0, count = level.much(300, 110); i < count; i++) { const a = Math.random() * 6.3, p = particles.send(i % 5 ? "mote" : "flake", middle.x, middle.y, middle.z), out = between(0.8, 8); p.velocity.set(Math.cos(a) * out, between(-0.5, 6), Math.sin(a) * out * 0.8); p.drag = 1.9; p.gravity = between(0.7, 2); p.turbulence = 2.2; p.restitution = 0.2; p.lifetime = between(0.8, 2.1); p.startScale = i % 5 ? between(0.02, 0.05) : between(0.05, 0.1); p.endScale = p.startScale * 0.5; p.angularVelocity = between(-6, 6); p.depth = i % 23 ? 0 : between(0.5, 1); p.color.set(pickOf(GOLD)); p.endColor.set(deep); p.twinkle = between(1, 6); p.brightness = 2; }
        for (let i = 0, count = level.much(60, 24); i < count; i++) { const a = around(i, count, 1), one = debris.send(i % 3 ? "splinter" : "plate", "metal", middle.x, middle.y, middle.z), out = between(3, 9.5); one.speed.set(Math.cos(a) * out, between(0.5, 8), Math.sin(a) * out * 0.8); one.size = between(0.07, 0.26); one.spin = between(5, 20); one.life = between(1, 1.9); one.color.set(pickOf(["#e6bd6a", "#f5dca0", "#b98a3a"])); one.heat = between(0.2, 1); one.gravity = 12; one.drag = 0.6; }
        for (let i = 0, count = level.much(35, 14); i < count; i++) { const a = around(i, count, 1), one = debris.send("crystal", i % 2 ? "crystal" : "glass", middle.x, middle.y, middle.z), out = between(1.2, 3.8); one.speed.set(Math.cos(a) * out, between(1.5, 5), Math.sin(a) * out * 0.8); one.size = between(0.22, 0.5); one.spin = between(1, 4); one.life = between(1.4, 2.2); one.gravity = 4.4; one.drag = 0.9; one.color.set(pickOf([main, pale, "#ffe2a8"])); }
        for (let i = 0, count = level.much(22, 9); i < count; i++) { const a = Math.random() * 6.3, p = particles.send("smoke", middle.x, middle.y, middle.z), out = between(1.5, 5); p.velocity.set(Math.cos(a) * out, between(0, 2), Math.sin(a) * out * 0.7); p.drag = 2.6; p.turbulence = 2; p.angularVelocity = between(-1.5, 1.5); p.lifetime = between(0.5, 1.1); p.startScale = 0.6; p.endScale = between(1.4, 2.4); p.color.set("#ffb347"); p.endColor.set("#4a1d08"); p.opacity = 0.34; p.brightness = 1.1; }
      }],
      [TITLE + 170, () => { kit.camera.hit(0.45); for (let i = 0, count = kit.level.much(120, 48); i < count; i++) { const a = i / count * 6.283, p = kit.particles.send(i % 4 ? "mote" : "sparkle", name.x + Math.cos(a) * 3, name.y + Math.sin(a) * 0.5, name.z + 0.2 - Math.sin(a) * 0.5), out = between(0.5, 4); p.velocity.set(Math.cos(a) * out, between(-0.4, 1.8), -Math.sin(a) * out * 0.6); p.drag = 2.6; p.gravity = 1.3; p.turbulence = 1.4; p.lifetime = between(0.5, 1.3); p.startScale = i % 4 ? between(0.02, 0.05) : between(0.12, 0.28); p.color.set(pickOf(GOLD)); p.twinkle = between(2, 7); p.brightness = 2.3; } }],
      [2000, () => { for (let i = 0, count = kit.level.much(110, 44); i < count; i++) { const p = kit.particles.send(i % 3 ? "flake" : "mote", middle.x + between(-4.4, 4.4), between(3, 4.6), middle.z + between(-2.6, 2.6)); p.wait = Math.random() * 0.5; p.velocity.set(between(-0.3, 0.3), between(-1.4, -0.4), 0); p.gravity = 1.3; p.drag = 0.9; p.turbulence = 1.8; p.angularVelocity = between(-7, 7); p.restitution = 0.15; p.lifetime = between(0.8, 1.6); p.startScale = between(0.025, 0.07); p.endScale = 0.02; p.color.set(pickOf(GOLD)); p.twinkle = between(2, 5); p.brightness = 1.7; } }],
    ],
    draw(t) {
      const before = t < NOVA, up = smooth(part(t, RISE, 860)), press = easeIn(part(t, PRESS, STILL), 2), quiet = t > STILL && before, on = flash(t, NOVA, 330), spin = 0.9 * easeIn(part(t, RISE, STILL), 2) * 3, shut = part(t, LAND, 2760);
      gloom(kit, before ? 0.78 * smooth(part(t, 0, 330)) : 0.78 * (1 - 0.22 * part(t, NOVA, NOVA + 120)) * (1 - smooth(part(t, 2250, 2850))), "#040308");
      kit.camera.zoom(before ? 0.5 * smooth(part(t, 0, 340)) + 0.5 * smooth(part(t, 350, STILL)) : 1 - smooth(part(t, 2050, 2700))); if (before && !quiet) kit.camera.hum(press * 0.8);
      order.forEach((i, n) => {
        const die = dice[i], down = part(t, LAND + n * 70, LAND + 260 + n * 70), flung = before ? 0 : easeOut(part(t, NOVA, NOVA + 260)), r = before ? 2.3 - 0.95 * press : 1.35 + 2.1 * flung;
        // After the blow they hang in the slowed air behind the name, and come down one after the other.
        const place = corner(n, r, before ? spin : spin + 0.35 * part(t, NOVA, LAND)); if (!before) place.y -= 0.75 * flung;
        bring(die, place, t < LAND + n * 70 ? up : 1 - easeIn(down, 2)); if (down >= 1) die.off.set(0, 0.08 * bounce(part(t, LAND + 260 + n * 70, LAND + 440 + n * 70)), 0);
        if (t < RISE) die.off.y += 0.05 * part(t, 180, RISE);
        die.turn.setFromAxisAngle(v3(0, 1, 0), quiet ? 0.5 * 1.9 : t < LAND ? up * part(t, RISE, before ? NOVA : LAND) * 0.95 : 0.95 * (1 - smooth(down))); wobble(die, (0.14 * up + 0.07 * press * Number(!quiet)) * (1 - down), kit.time * (before ? 2 + press * 20 : 1.2), i);
        die.tone.copy(col(main)); die.pips = part(t, 40, 300) * (1.1 + 0.5 * press) * (1 - shut); die.rim = (0.25 * part(t, 120, 340) + 0.75 * up + press * 0.5) * (1 - shut); die.sweep = part(t, 500 + n * 50, 800 + n * 50);
        spill(kit, die.at.x, die.at.z, 1.7, col(main), (0.35 * part(t, 100, 340) + 0.4 * up) * (1 - shut));
        const wave = part(t, LAND + 260 + n * 70, LAND + 620 + n * 70); if (wave > 0) ring(kit, v3(die.base.x, FLOOR + 0.03, die.base.z), 0.5 + easeOut(wave) * 1.1, 0.1, col(main), (1 - wave) * 1.2, { power: 1.3 });
      });
      if (before) {
        const linked = held(t, 560, 820, STILL, NOVA);
        if (linked > 0.01) for (let n = 0; n < 5; n++) { const a = dice[order[n]].at, b = dice[order[(n + 2) % 5]].at, c = dice[order[(n + 1) % 5]].at, u = smooth(part(t, 560 + n * 30, 760 + n * 30)); kit.strips.draw([a.clone(), a.clone().lerp(b, u)], { look: "line", color: col(main), width: 0.07, alpha: linked, power: 1.7 }); kit.strips.draw([a.clone(), a.clone().lerp(c, u)], { look: "line", color: col(GOLD[3]), width: 0.045, alpha: linked * 0.8, power: 1.5 }); }
        rings.forEach(({ turn, size, pace }, n) => { const a = held(t, 430 + n * 70, 700 + n * 70, STILL, NOVA); if (a > 0.01) kit.sheets.draw("orbit", middle, { size: size * (1 - 0.35 * press), turn: leaning.setFromEuler(turn), color: col(GOLD[n]), alpha: a, power: 1.3, more: [5 + n * 3, n % 2, kit.time * pace * 3] }); });
        kit.sheets.draw("star", ground, { size: 2.9, color: col(main), alpha: held(t, 480, 700, STILL, NOVA) * 0.9, more: [0, part(t, 480, 860)], power: 1.2 }); kit.sheets.draw("orbit", ground, { size: 3.4, color: col(main), alpha: held(t, 420, 650, STILL, NOVA) * 0.8, more: [20, 1, kit.time * 2] });
        const born = part(t, 620, STILL);
        if (born > 0) { shine(kit, "sun", middle, (1 + 0.9 * born) * (quiet ? 0.7 : 1), col(main), smooth(born), [0.16 + 0.2 * press], 1.2); shine(kit, "rays", middle, 4.2 * (1 - 0.45 * press), col(pale), press * 0.8, [7, -t / 500, t / 900, 0.1]); ring(kit, middle, 3.1 * (1 - press) + 0.5, 0.1, col(GOLD[2]), press, { turn: kit.facing }); }
        if (press > 0.1 && !quiet) for (let n = 0; n < 5; n++) if (Math.random() < 0.55) bolt(kit, dice[order[n]].at, middle, { color: col(GOLD[2]), width: 0.06, rough: 0.35, alpha: press, branches: 1 });
        kit.warp.pull(middle, 4, 0.55 * press + 0.08 * born); kit.warp.split(press * 0.4);
      } else {
        const waves = [[0, 330, 9, 2], [60, 620, 7.2, 2.6], [150, 980, 5.4, 3]] as const;
        // White only for a moment, and never the whole picture.
        shine(kit, "glow", middle, 2.4 + 4 * easeOut(part(t, NOVA, NOVA + 200)), col(pale), on * 0.7, [], 1.2); shine(kit, "flare", middle, 9, col(pale), flash(t, NOVA, 420));
        shine(kit, "rays", middle, 8.5, col(GOLD[1]), flash(t, NOVA, 620), [rays / 2.6, t / 5200, 0.3, 0.02], 1.3); shine(kit, "rays", middle, 7, col(GOLD[2]), flash(t, NOVA, 900) * 0.7, [rays / 5, -t / 4200, 0.7, 0.05], 1.4);
        waves.forEach(([late, long, far, slow], n) => { const u = part(t, NOVA + late, NOVA + late + long); if (u <= 0 || u >= 1) return; ring(kit, n === 1 ? ground : middle, 0.3 + easeOut(u, slow) * far, 0.1 + n * 0.05, col(GOLD[n]), (1 - u) * 1.3, { turn: n === 1 ? undefined : kit.facing, power: 1.5, luck: n * 0.3 }); kit.warp.wave(middle, 0.3 + easeOut(u, slow) * far, (1 - u) * [0.085, 0.045, 0.025][n]); });
        kit.warp.split(on); spill(kit, ground.x, ground.z, 6, col(main), (0.3 + on * 0.7) * (1 - smooth(part(t, 2200, 2800))));
        for (const [x, n] of [[-3, 0], [3.1, 1], [-1.1, 2], [1.5, 3]]) if (kit.level.rich) kit.sheets.draw("beam", { x: TRAY.x + x, y: 2.4, z: TRAY.z - 1.4 }, { size: 0.9, tall: 2.5, turn: kit.facing, color: col(main), alpha: 0.4 * held(t, NOVA + 200, NOVA + 500, 2200, 2700), more: [0, 0, n * 0.21] });
      }
      if (t > TITLE) {
        const come = part(t, TITLE, TITLE + 170), settle = part(t, TITLE + 170, TITLE + 330), high = 3.05 * (come < 1 ? 1.5 - 0.56 * easeIn(come, 2) : 0.94 + 0.06 * easeOut(settle)), u = part(t, TITLE + 170, TITLE + 560), leave = part(t, 2420, 2760);
        shine(kit, "rays", v3(name.x, name.y, name.z - 0.3), 6, col(GOLD[2]), 0.42 * held(t, TITLE + 120, TITLE + 320, 2300, 2650), [6, t / 3800, 0.2, 0.1]);
        kit.titles.draw(0, kit.facing, { at: name, high, shown: easeOut(come) * 2, shine: smooth(part(t, TITLE + 260, TITLE + 700)), glow: 1.05, gone: leave, time: kit.time });
        if (u > 0 && u < 1) { ring(kit, name, 1 + easeOut(u) * 5.5, 0.12, col(GOLD[1]), (1 - u) * 1.1, { turn: kit.facing, power: 1.4 }); kit.warp.wave(name, 1 + easeOut(u) * 5.5, (1 - u) * 0.035); }
      }
      kit.light.shine(0, middle, col(before ? main : GOLD[1]), before ? 9 * part(t, 60, 340) + 24 * up + 50 * press : 190 * on + 34 * (1 - smooth(part(t, 2250, 2800)))); kit.light.shine(1, v3(TRAY.x, 3.6, TRAY.z + 3.2), col(pale), before ? 0 : 90 * on + 18 * (1 - part(t, 2200, 2750)));
    },
  };
};
