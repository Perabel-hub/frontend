import { between, bolt, bring, col, FLOOR, gloom, ring, shine, spill, TRAY, v3, type Combination, type Kit } from "@/features/perabel/games/yacht/effects/core/kit";
import { easeIn, easeOut, flash, held, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { PALETTES } from "@/features/perabel/games/yacht/effects/presets/colors";

/** The dice of the longest run, from the lowest to the highest. */
export function runOf(dice: number[], length: number) {
  const first = [1, 2, 3].find((n) => Array.from({ length }, (_, i) => n + i).every((one) => dice.includes(one)));
  return first ? Array.from({ length }, (_, i) => dice.indexOf(first + i)) : [];
}
const FIRST = 210, EACH = 85;
/** Lightning jumps from each number to the next one. */
export const smallStraight: Combination = (kit, { dice }) => {
  const { main, deep, pale } = PALETTES.smallStraight, run = runOf(dice, 4).map((i) => kit.rig.dice[i]), last = FIRST + EACH * 3, ends = run.map((_, i) => v3(TRAY.x - 3.1 + i * 2.07, 0.53, TRAY.z + (i % 2 ? 0.75 : -0.05)));
  // The fifth die makes room for the lightning.
  const rest = kit.rig.dice.filter((die) => !run.includes(die)), aside = v3(TRAY.x + 1, 0.53, TRAY.z + 2);
  const hit = (i: number) => FIRST + EACH * i;
  const sparks = ({ particles, level }: Kit, x: number, y: number, z: number, count: [number, number], pace: number) => { for (let i = 0, all = level.much(...count); i < all; i++) { const p = particles.send(i % 6 ? "streak" : "star", x, y, z); p.velocity.randomDirection().multiplyScalar(between(0.3, 1) * pace); p.velocity.y = Math.abs(p.velocity.y) * 0.8; p.drag = 4; p.gravity = 5; p.stretch = i % 6 ? 0.05 : 0; p.lifetime = between(0.1, 0.34); p.startScale = i % 6 ? between(0.015, 0.032) : 0.14; p.color.set(pale); p.endColor.set(main); p.brightness = 3; } };
  return {
    points: { at: v3(TRAY.x, 2.3, TRAY.z + 1.55), high: 1.1, from: 760 },
    cues: [
      ...run.map((die, i): [number, () => void] => [hit(i), () => { sparks(kit, die.at.x, die.at.y + 0.4, die.at.z, [26, 13], 7); if (i === 3) { kit.camera.hit(0.8); sparks(kit, die.at.x, die.at.y + 0.3, die.at.z, [60, 28], 11); } }]),
      [620, () => { for (let i = 0, count = kit.level.much(26, 12); i < count; i++) { const p = kit.particles.send("mote", TRAY.x + between(-3.6, 3.6), between(0.3, 1.4), TRAY.z + between(-0.6, 1)); p.velocity.set(between(-0.4, 0.4), between(0.2, 1.1), 0); p.turbulence = 5; p.drag = 2; p.lifetime = between(0.3, 0.7); p.startScale = between(0.02, 0.04); p.color.set(main); p.twinkle = 9; p.brightness = 2.4; } }],
    ],
    draw(t) {
      const back = smooth(part(t, 920, 1180)), whole = flash(t, last, 300);
      gloom(kit, 0.62 * held(t, 0, 180, last + 120, 1050), "#03070f"); kit.camera.zoom(held(t, 60, last, last + 150, 1000));
      for (const die of rest) bring(die, aside, smooth(part(t, 0, 200)) * (1 - back), 0.3);
      run.forEach((die, i) => {
        bring(die, ends[i], smooth(part(t, i * 15, 190 + i * 12)) * (1 - back), 0.35);
        const up = part(t, hit(i), hit(i) + 200), lit = t > hit(i);
        die.off.y += Math.sin(Math.PI * easeOut(up, 1.5)) * 0.34 + 0.03 * Math.abs(Math.sin(kit.time * 60)) * held(t, hit(i), hit(i) + 20, last + 60, last + 160);
        die.tone.copy(col(main)); die.rim = Number(lit) * (1.5 * flash(t, hit(i), 200) + 0.7 * (1 - part(t, last + 200, 1050))); die.pips = Number(lit) * (1.5 - part(t, last + 200, 1050) * 1.5); die.sweep = part(t, hit(i), hit(i) + 220);
        shine(kit, "glow", v3(die.at.x, die.at.y + 0.5, die.at.z), 1.5, col(pale), flash(t, hit(i), 110), [], 1.5); spill(kit, die.at.x, die.at.z, 2.1, col(main), flash(t, hit(i), 260) * 1.5 + Number(lit) * 0.35 * (1 - part(t, last + 200, 1000)), 1.3);
        const next = run[i + 1];
        if (!next) return;
        // The next one is reached just before it lights up; the old way stays as a thin blue line.
        const reach = part(t, hit(i) + 12, hit(i + 1)), a = v3(die.at.x, die.at.y + 0.35, die.at.z), b = v3(next.at.x, next.at.y + 0.35, next.at.z), strong = reach < 1 ? 1 : Math.max(whole, 0.85 * (1 - part(t, hit(i + 1), hit(i + 1) + 150)));
        if (reach > 0 && strong > 0.05) for (let n = 0; n < (kit.level.rich ? 2 : 1); n++) bolt(kit, a, reach < 1 ? a.clone().lerp(b, reach) : b, { color: col(main), width: n ? 0.045 : 0.1, rough: n ? 0.55 : 0.32, alpha: strong * (n ? 0.6 : 1), branches: n ? 1 : 3, power: 1.9 });
        if (reach >= 1) kit.strips.draw([a, b], { look: "line", color: col(deep), width: 0.05, alpha: 0.9 * (1 - part(t, last + 100, 900)), power: 1.6 });
      });
      const end = run[3].at, u = part(t, last, last + 320);
      if (u > 0 && u < 1) { const at = v3(end.x, FLOOR + 0.03, end.z); ring(kit, at, 0.4 + easeOut(u) * 3, 0.1, col(main), (1 - u) * 1.3, { power: 1.5 }); kit.warp.wave(at, 0.3 + easeOut(u) * 3, (1 - u) * 0.025); if (Math.random() < 0.7) { const a = Math.random() * 6.3; bolt(kit, end, v3(end.x + Math.cos(a) * 1.7, FLOOR + 0.05, end.z + Math.sin(a) * 1.5), { color: col(main), width: 0.05, alpha: 1 - u, branches: 1 }); } }
      kit.warp.split(whole * 0.4);
      if (t > 560) { const live = part(t, 560, 830); kit.titles.draw(0, kit.facing, { at: v3(TRAY.x, 2.3, TRAY.z - 0.45), high: 1.36, shown: live, shine: part(t, 820, 1080), glow: 0.75 + 0.35 * Math.sin(kit.time * 70) * (1 - easeIn(live)), gone: part(t, 1120, 1340), time: kit.time }); }
      const now = run[Math.min(3, Math.max(0, Math.floor((t - FIRST) / EACH)))];
      kit.light.shine(0, v3(now.at.x, 1.5, now.at.z), col(main), t < FIRST ? 0 : (30 + 30 * Math.random()) * (1 - part(t, last + 40, 900)) + 30 * whole); kit.light.shine(1, v3(TRAY.x, 2.6, TRAY.z + 1), col(pale), 40 * whole);
    },
  };
};
