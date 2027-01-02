import { around, between, bolt, bring, col, FLOOR, gloom, pickOf, ring, shine, spill, TRAY, v3, wobble, type Combination } from "@/features/perabel/games/yacht/effects/core/kit";
import { bounce, easeIn, easeOut, flash, held, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { FIRE, PALETTES } from "@/features/perabel/games/yacht/effects/presets/colors";

const PRESS = 250, BLOW = 550;
/** Gravity grows between the four dice until nothing holds it any more. Hot metal, not fireworks. */
export const fourOfAKind: Combination = (kit, { dice }) => {
  const { main, deep, pale } = PALETTES.fourKind, face = [1, 2, 3, 4, 5, 6].find((n) => dice.filter((one) => one === n).length >= 4) ?? dice[0];
  const all = kit.rig.dice.map((die, i) => ({ die, i })).filter(({ i }) => dice[i] === face), four = all.slice(0, 4), rest = kit.rig.dice.filter((die) => !four.some((one) => one.die === die));
  const middle = v3(TRAY.x, 0.85, TRAY.z + 0.15), ground = v3(middle.x, FLOOR + 0.03, middle.z), places = four.map((_, i) => { const a = Math.PI / 4 + i * Math.PI / 2; return v3(middle.x + Math.cos(a) * 1.55, 0.53, middle.z + Math.sin(a) * 1.35); });
  // Each goes to the corner that is nearest to it.
  const ends = four.map(({ die }) => places.splice(places.reduce((best, at, i) => at.distanceTo(die.base) < places[best].distanceTo(die.base) ? i : best, 0), 1)[0]);
  // The fifth one makes room beside them if it lies among them.
  const room = rest.map(({ base }) => { const x = base.x - middle.x; return Math.abs(x) < 2.6 && Math.abs(base.z - middle.z) < 2.5 ? v3(middle.x + (x < 0 ? -2.6 : 2.6), 0.53, Math.max(middle.z - 1.4, Math.min(middle.z + 1.4, base.z))) : base.clone(); });
  return {
    points: { at: v3(TRAY.x, 2.3, TRAY.z + 1.45), high: 1.15, from: 820 },
    cues: [
      [60, () => { for (let i = 0, count = kit.level.much(70, 30); i < count; i++) { const a = Math.random() * 6.3, far = between(2.4, 5), p = kit.particles.send(i % 5 ? "mote" : "streak", middle.x + Math.cos(a) * far, between(0.08, 1.2), middle.z + Math.sin(a) * far * 0.8); p.wait = Math.random() * 0.24; p.centre.copy(middle); p.attraction = between(16, 30); p.vortex = between(5, 12); p.drag = 1.1; p.stretch = i % 5 ? 0.02 : 0.06; p.lifetime = 0.55; p.startScale = between(0.02, 0.05); p.color.set(i % 3 ? deep : main); p.endColor.set(main); p.brightness = 2; } }],
      [BLOW, () => {
        kit.camera.hit(); kit.camera.stop();
        for (let i = 0, count = kit.level.much(46, 20); i < count; i++) { const a = around(i, count, 1), big = i % 5 === 0, one = kit.debris.send(big ? "plate" : i % 2 ? "splinter" : "hexagon", "metal", middle.x, 0.6, middle.z), out = big ? between(2, 4) : between(4, 10); one.speed.set(Math.cos(a) * out, big ? between(3.5, 6) : between(2, 8), Math.sin(a) * out * 0.8); one.size = big ? between(0.28, 0.44) : between(0.06, 0.17); one.spin = big ? between(2, 6) : between(8, 24); one.life = between(0.8, 1.5); one.color.set(pickOf(["#5c4038", "#8a5a42", "#3b2e2c"])); one.heat = between(0.6, 1); one.gravity = 15; one.bounce = big ? 0.24 : 0.38; }
        for (let i = 0, count = kit.level.much(90, 42); i < count; i++) { const a = Math.random() * 6.3, p = kit.particles.send("streak", middle.x, 0.5, middle.z), out = between(3, 12); p.velocity.set(Math.cos(a) * out, between(0.5, 7), Math.sin(a) * out * 0.85); p.drag = 1.8; p.gravity = 9; p.restitution = 0.3; p.stretch = 0.06; p.lifetime = between(0.3, 0.9); p.startScale = between(0.02, 0.05); p.color.set(FIRE[0]); p.endColor.set(FIRE[3]); p.brightness = 3.4; }
        for (let i = 0, count = kit.level.much(34, 14); i < count; i++) { const a = Math.random() * 6.3, p = kit.particles.send("smoke", middle.x + Math.cos(a) * 0.4, 0.5, middle.z + Math.sin(a) * 0.4), out = between(1, 5); p.velocity.set(Math.cos(a) * out, between(0.6, 3), Math.sin(a) * out * 0.8); p.drag = 3.4; p.turbulence = 3; p.angularVelocity = between(-3, 3); p.lifetime = between(0.3, 0.6); p.startScale = between(0.3, 0.6); p.endScale = between(0.9, 1.6); p.color.set(pickOf(FIRE.slice(1, 3))); p.endColor.set("#5a0d04"); p.opacity = 0.6; p.brightness = 1.5; }
        for (let i = 0, count = kit.level.much(20, 8); i < count; i++) { const a = Math.random() * 6.3, p = kit.particles.send("smoke", middle.x + Math.cos(a), 0.3, middle.z + Math.sin(a)); p.solid = true; p.wait = 0.08; p.velocity.set(Math.cos(a) * 1.6, between(0.5, 1.4), Math.sin(a) * 1.3); p.drag = 2; p.turbulence = 1.4; p.lifetime = between(0.6, 1.1); p.startScale = 0.5; p.endScale = between(1.1, 1.8); p.color.set("#2a1a16"); p.endColor.set("#120c0c"); p.brightness = 1; p.opacity = 0.34; }
      }],
      [840, () => { for (let i = 0, count = kit.level.much(54, 24); i < count; i++) { const p = kit.particles.send(i % 4 ? "mote" : "flake", middle.x + between(-3.6, 3.6), between(0.1, 0.9), middle.z + between(-1.8, 1.8)); p.wait = Math.random() * 0.25; p.velocity.set(between(-0.4, 0.4), between(0.8, 2.4), between(-0.3, 0.3)); p.turbulence = 3.4; p.drag = 1; p.lifetime = between(0.5, 1.1); p.startScale = between(0.02, 0.05); p.color.set(FIRE[1]); p.endColor.set(FIRE[3]); p.twinkle = between(3, 8); p.brightness = 2.6; } }],
    ],
    draw(t) {
      const press = smooth(part(t, PRESS, BLOW - 40)), before = t < BLOW, on = flash(t, BLOW, 260), after = part(t, BLOW, BLOW + 420);
      gloom(kit, before ? 0.5 * smooth(part(t, 0, 260)) + 0.16 * press : 0.66 * (1 - smooth(part(t, 800, 1300))));
      kit.camera.zoom(before ? press : 1 - smooth(part(t, 700, 1150))); if (before) kit.camera.hum(press * 0.7);
      four.forEach(({ die }, i) => {
        // They are drawn in, thrown up by the blow, come down hard and stay there.
        bring(die, ends[i].clone().lerp(middle, 0.3 * press * Number(before)).setY(0.53), smooth(part(t, 0, 240)), 0.5);
        if (!before) { const fall = part(t, BLOW, 850); die.off.y += fall < 0.6 ? Math.sin(fall / 0.6 * Math.PI) * 0.95 : 0.1 * bounce((fall - 0.6) / 0.4); wobble(die, 0.5 * Math.sin(Math.PI * Math.min(1, fall / 0.62)), 1, i * 2.1); }
        else wobble(die, 0.05 * part(t, 60, PRESS) + 0.07 * press, kit.time * 26, i);
        die.tone.copy(col(before ? main : FIRE[2])); die.rim = before ? 0.4 * part(t, 0, 140) + press : 1.6 * (1 - part(t, 620, 1150)); die.pips = before ? part(t, 0, 160) * (1 + press * 0.5) : 1.5 * (1 - after);
        kit.sheets.draw("orbit", { x: die.at.x, y: FLOOR + 0.02, z: die.at.z }, { size: 1.05, color: col(main), alpha: held(t, 20, 160, BLOW - 60, BLOW), more: [6, 0.8, t / 200 + i], power: 1.3 });
        spill(kit, die.at.x, die.at.z, 1.3, col(main), held(t, 0, 200, BLOW - 30, BLOW) * 0.8);
      });
      rest.forEach((die, i) => bring(die, room[i], smooth(part(t, 0, 240))));
      for (const die of rest) if (!before) { const u = part(t, BLOW + 30, BLOW + 260); die.off.y += Math.sin(Math.PI * u) * 0.35; }
      if (before && t > 90 && t < BLOW - 60) four.forEach(({ die }, i) => { if (Math.random() < 0.5) bolt(kit, die.at, Math.random() < 0.5 ? four[(i + 1) % 4].die.at : middle, { color: col(main), width: 0.045 + press * 0.03, rough: 0.4, branches: 1 }); });
      if (before) {
        if (press > 0.02) { shine(kit, "core", middle, 1.1 + press * 0.5, col(main), press, [0.2 + 0.2 * press], 1.3, true); ring(kit, ground, 2.6 * (1 - press) + 0.5, 0.2, col(deep), press); }
        kit.warp.pull(middle, 3.4, 0.5 * press * press);
      } else {
        const u = part(t, BLOW, BLOW + 380), v = part(t, BLOW + 40, BLOW + 620);
        shine(kit, "glow", middle, 2 + 4 * easeOut(u), col(FIRE[1]), on * 0.9, [], 1.3); shine(kit, "rays", middle, 6, col(FIRE[1]), flash(t, BLOW, 220) * 0.9, [9, 0.3, 0.7, 0.05], 1.3);
        ring(kit, ground, 0.4 + easeOut(u, 2) * 6.5, 0.1, col(FIRE[1]), (1 - u) * 1.5, { power: 1.7 }); ring(kit, ground, 0.3 + easeOut(v) * 4, 0.24, col(deep), (1 - v) * 1.1, { luck: 0.6 });
        kit.sheets.draw("embers", ground, { size: 3.3, color: col(main), power: 1.6, alpha: 1 - part(t, 700, 1350), more: [0, 0, 0.3] });
        kit.warp.wave(ground, 0.3 + easeOut(u, 2) * 6, (1 - u) * 0.045); kit.warp.haze(v3(middle.x, 1.2, middle.z), 4.5, 0.011 * held(t, BLOW + 60, BLOW + 160, 950, 1300)); kit.warp.split(on * 0.7);
        const come = part(t, 690, 850), land = 1.25 - 0.25 * easeIn(come, 2);
        if (t > 690) kit.titles.draw(0, kit.facing, { at: v3(TRAY.x, 2.3, TRAY.z - 0.35), high: 1.45 * (come < 1 ? land : 1), shown: easeOut(come) * 2, shine: part(t, 860, 1180), glow: 0.9 - 0.4 * part(t, 900, 1100), heat: 1.3 - part(t, 850, 1250), gone: part(t, 1180, 1420), time: kit.time });
      }
      kit.light.shine(0, v3(middle.x, 1.3, middle.z), col(before ? main : FIRE[1]), before ? 10 * part(t, 0, 200) + 26 * press : 150 * on + 22 * (1 - part(t, 700, 1250))); kit.light.shine(1, v3(middle.x, 2.8, middle.z + 2.4), col(pale), 50 * on);
    },
  };
};
