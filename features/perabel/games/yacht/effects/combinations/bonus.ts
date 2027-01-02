import * as THREE from "three";
import { between, col, FLOOR, gloom, pickOf, ring, shine, spill, tail, TRAY, v3, type Kit } from "@/features/perabel/games/yacht/effects/core/kit";
import { easeIn, easeOut, flash, held, part, smooth, type Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { GOLD, PALETTES } from "@/features/perabel/games/yacht/effects/presets/colors";

/** A cell of the score sheet: its middle, and half of its width and height. */
export type Spot = { at: THREE.Vector3; w: number; d: number };
const UPPER = ["ones", "twos", "threes", "fours", "fives", "sixes"], OPEN = 620;
/** The points of the upper lines light up and fill the gauge of the bonus; then a vault of gold is unlocked. */
export function bonus(kit: Kit, cell: (id: string) => Spot | null) {
  const { main, deep, pale } = PALETTES.bonus, middle = v3(TRAY.x, 1.7, TRAY.z), ground = v3(TRAY.x, FLOOR + 0.03, TRAY.z), stores: THREE.Vector3[][] = UPPER.map(() => []), lean = new THREE.Quaternion(), turn = new THREE.Euler();
  const path = (n: number) => (t: number, to: THREE.Vector3) => { const from = cell(UPPER[n])?.at, goal = cell("bonus")?.at, u = smooth(part(t, 50 + n * 45, 300 + n * 45)); if (!from || !goal) return to.set(TRAY.x + 2.6 - 2.6 * u, 0.7 + u + Math.sin(u * 3.14) * (0.6 + n * 0.2), 3 + (TRAY.z - 3) * u); to.lerpVectors(from, goal, u); to.y += Math.sin(Math.PI * u) * (0.7 + n * 0.12); to.x -= Math.sin(Math.PI * u) * 1.2; return to; };
  const cues: Cue[] = [[OPEN, () => {
    kit.camera.hit(); const count = kit.level.much(64, 28);
    for (let i = 0; i < count; i++) { const a = Math.random() * 6.3, one = kit.debris.send("coin", "metal", middle.x + Math.cos(a) * 0.5, middle.y - 0.3, middle.z + Math.sin(a) * 0.3), out = between(0.8, 4.4); one.wait = Math.random() * 0.22; one.speed.set(Math.cos(a) * out, between(2.5, 7), Math.sin(a) * out * 0.7); one.size = between(0.17, 0.27); one.spin = between(6, 16); one.life = between(1, 1.7); one.gravity = 13; one.bounce = 0.4; one.color.set(pickOf(["#f2c255", "#ffdc86", "#d99a2b"])); }
    for (let i = 0, all = kit.level.much(150, 66); i < all; i++) { const a = Math.random() * 6.3, p = kit.particles.send(i % 4 ? "mote" : "sparkle", middle.x, middle.y, middle.z), out = between(0.5, 5); p.velocity.set(Math.cos(a) * out, between(0, 4.5), Math.sin(a) * out * 0.8); p.drag = 2.2; p.gravity = 1.6; p.turbulence = 1.6; p.lifetime = between(0.5, 1.3); p.startScale = i % 4 ? between(0.02, 0.05) : between(0.1, 0.22); p.color.set(pickOf(GOLD)); p.endColor.set(deep); p.twinkle = between(2, 6); p.brightness = 2.1; }
  }]];
  return {
    cues, points: { at: v3(TRAY.x, 2.5, TRAY.z + 0.1), high: 0, from: 1e9 },
    draw(t: number) {
      const before = t < OPEN, on = flash(t, OPEN, 300), goal = cell("bonus"), full = smooth(part(t, 200, 560));
      gloom(kit, 0.62 * held(t, 0, 320, 950, 1500), "#0a0602");
      UPPER.forEach((id, n) => {
        const spot = cell(id), lit = held(t, n * 45, n * 45 + 60, 260 + n * 45, 480 + n * 45);
        if (spot) kit.sheets.draw("frame", spot.at, { size: spot.w, tall: spot.d, color: col(main), alpha: lit, more: [0.9, part(t, n * 45, 300 + n * 45), 0.16, 1] });
        if (t > 50 + n * 45 && t < 310 + n * 45) { const at = tail(kit, path(n), t, 110, { color: col(main), width: 0.12, power: 1.6, steps: 12 }, stores[n]); shine(kit, "glow", at, 0.36, col(pale), 1, [], 1.5); }
      });
      if (goal) kit.sheets.draw("gauge", goal.at, { size: goal.w, tall: goal.d, color: col(main), alpha: 0.75 * held(t, 150, 220, 900, 1300), more: [full] });
      // The dial of a heavy lock: two rings that turn against each other until the bolts are drawn.
      const seen = held(t, 180, 340, OPEN + 20, OPEN + 260), wide = 1 + 0.9 * easeOut(part(t, OPEN, OPEN + 260)), click = Math.floor(part(t, 320, 590) * 4) / 4 * 1.57;
      if (seen > 0.01) for (const [n, size, pieces, way] of [[0, 2.1, 12, 1], [1, 1.6, 6, -1], [2, 1.05, 4, 1]] as const) { turn.set(0, 0, click * way * (n + 1)); kit.sheets.draw(n === 1 ? "polygon" : "orbit", middle, { size: size * wide, turn: lean.copy(kit.facing).multiply(new THREE.Quaternion().setFromEuler(turn)), color: col(n === 1 ? GOLD[3] : main), alpha: seen, power: 1.4, more: n === 1 ? [6, 1.03, 0.25] : [pieces, 1, 1], over: true }); }
      if (!before) {
        const u = part(t, OPEN, OPEN + 460); shine(kit, "glow", middle, 1.6 + 2.6 * easeOut(u), col(pale), on, [], 1.3); shine(kit, "rays", middle, 5.6, col(main), held(t, OPEN, OPEN + 60, 950, 1350) * 0.8, [6, t / 2600, 0.5, 0.04], 1.2);
        ring(kit, ground, 0.4 + easeOut(u) * 4.6, 0.14, col(main), (1 - u) * 1.2, { power: 1.4 }); kit.warp.wave(middle, 0.3 + easeOut(u) * 4.5, (1 - u) * 0.035);
        const come = part(t, 700, 830); if (t > 700) kit.titles.draw(0, kit.facing, { at: v3(TRAY.x, 2.5, TRAY.z), high: 1.9 * (1.3 - 0.3 * easeIn(come, 2)), shown: easeOut(come) * 2, shine: smooth(part(t, 830, 1150)), glow: 0.85, gone: part(t, 1120, 1380), time: kit.time });
      }
      spill(kit, ground.x, ground.z, 4.4, col(main), held(t, 300, OPEN, 950, 1450) * 0.9 + on); kit.light.shine(0, middle, col(main), before ? 10 * full : 90 * on + 26 * (1 - part(t, 900, 1450)));
    },
  };
}
