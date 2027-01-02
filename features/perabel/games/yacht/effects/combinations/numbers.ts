import * as THREE from "three";
import { around, between, bolt, col, FLOOR, pickOf, ring, shine, spill, tail, v3, wobble, type Combination, type Kit, gloom, TRAY } from "@/features/perabel/games/yacht/effects/core/kit";
import { HALF, type Die } from "@/features/perabel/games/yacht/effects/core/dice-rig";
import { bounce, clamp, easeIn, easeOut, flash, held, part, smooth } from "@/features/perabel/games/yacht/effects/core/effect-timeline";
import { LAVENDER, PALETTES } from "@/features/perabel/games/yacht/effects/presets/colors";
import type { Cue } from "@/features/perabel/games/yacht/effects/core/effect-timeline";

/** What one die does, and how many things may fly from it. `many` is the number of equal dice. */
type One = { cues: Cue[]; draw: (t: number) => void };
type Number_ = (kit: Kit, die: Die, budget: number, many: number) => One;
const over = (die: Die, up = HALF + 0.06) => v3(die.at.x, die.at.y + up, die.at.z);

/** The eye in the middle draws its light together, flashes as a cross, and silver dust rises from it. */
const ace: Number_ = (kit, die, budget) => {
  const { main, pale } = PALETTES.ones;
  return {
    cues: [[120, () => {
      const at = over(die);
      for (let i = 0; i < budget; i++) {
        const p = kit.particles.send(i % 4 ? "mote" : "star", at.x + between(-0.2, 0.2), at.y, at.z + between(-0.2, 0.2)), a = around(i, budget, 1), out = between(0.2, 1.5);
        p.velocity.set(Math.cos(a) * out, between(0.9, 2.6), Math.sin(a) * out); p.drag = 2.6; p.turbulence = 2.4; p.lifetime = between(0.35, 0.75);
        p.startScale = i % 4 ? between(0.02, 0.045) : between(0.08, 0.15); p.endScale = p.startScale * 0.4; p.color.set(i % 3 ? "#dfe9f7" : main); p.endColor.set("#8fa4c4"); p.twinkle = between(4, 9); p.brightness = 2.2;
      }
    }]],
    draw(t) {
      const gather = part(t, 0, 120), at = over(die);
      die.tone.copy(col(pale)); die.pips = t < 120 ? 0.3 + gather : 1.3 * (1 - part(t, 240, 400)); die.sweep = part(t, 130, 330); die.rim = held(t, 100, 150, 200, 400) * 0.6;
      if (t < 130) ring(kit, at, 0.85 * (1 - easeIn(gather, 2)) + 0.05, 0.14, col(main), gather * 0.9, { over: true });
      const on = flash(t, 120, 210);
      shine(kit, "cross", at, 1.25 + 0.5 * part(t, 120, 260), col(pale), on, [], 1.5);
      spill(kit, die.at.x, die.at.z, 1.5, col(main), on * 0.9);
    },
  };
};
/** Two blue lights run round the die on two leaning rings, cross twice with a spark and melt into a thin ring on the table. */
const deuce: Number_ = (kit, die, budget) => {
  const { main, deep, pale } = PALETTES.twos, lean = [new THREE.Quaternion().setFromEuler(new THREE.Euler(0.75, 0, 0.35)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, -0.35))], stores: THREE.Vector3[][] = [[], []];
  const path = (i: number) => (t: number, to: THREE.Vector3) => { const u = part(t, 0, 330), a = i * Math.PI + (i ? -1 : 1) * smooth(u) * Math.PI * 2.5, r = 1.0 * (1 - 0.8 * easeIn(part(t, 260, 350), 2)); return to.set(Math.cos(a) * r, 0, Math.sin(a) * r).applyQuaternion(lean[i]).add(die.at); };
  const sparks = (count: number, at: THREE.Vector3) => { for (let i = 0; i < count; i++) { const p = kit.particles.send("streak", at.x, at.y, at.z); p.velocity.randomDirection().multiplyScalar(between(1, 3.4)); p.drag = 3.5; p.stretch = 0.05; p.lifetime = between(0.16, 0.36); p.startScale = between(0.02, 0.04); p.color.set(pale); p.endColor.set(main); p.brightness = 2.6; } };
  const middle = v3();
  return {
    cues: [[90, () => sparks(budget * 0.22, path(0)(90, middle))], [215, () => sparks(budget * 0.22, path(1)(215, middle))], [340, () => { sparks(budget * 0.3, die.at); for (let i = 0; i < budget * 0.26; i++) { const a = around(i, budget * 0.26, 0.6), p = kit.particles.send("mote", die.at.x + Math.cos(a) * 0.6, FLOOR + 0.06, die.at.z + Math.sin(a) * 0.6); p.velocity.set(Math.cos(a) * 2.2, between(0, 0.5), Math.sin(a) * 2.2); p.drag = 4; p.lifetime = between(0.25, 0.5); p.startScale = 0.035; p.color.set(main); } }]],
    draw(t) {
      die.tone.copy(col(main)); die.rim = held(t, 0, 120, 320, 450) * 0.8; die.pips = held(t, 0, 100, 340, 450) * 0.8;
      for (const i of [0, 1]) if (t < 350) { const at = tail(kit, path(i), t, 150, { color: col(i ? main : pale), width: 0.13, alpha: smooth(part(t, 0, 60)), power: 1.5, steps: 16 }, stores[i]); shine(kit, "glow", at, 0.3, col(main), part(t, 0, 50), [], 1.6); }
      const u = part(t, 330, 450);
      if (u > 0) ring(kit, v3(die.at.x, FLOOR + 0.02, die.at.z), 0.6 + easeOut(u) * 1.05, 0.08, col(main), (1 - u) * 1.2, { power: 1.4 });
      spill(kit, die.at.x, die.at.z, 1.5, col(deep), held(t, 0, 150, 350, 450));
    },
  };
};
/** Three mint lights are joined to a triangle, which fills and breaks into small crystals. */
const three: Number_ = (kit, die, budget) => {
  const { main, deep, pale } = PALETTES.threes, tip = (i: number, r: number, turn: number) => v3(die.at.x + Math.sin(i * 2.0944 + turn) * r, die.at.y + HALF + 0.14, die.at.z - Math.cos(i * 2.0944 + turn) * r);
  return {
    cues: [[300, () => {
      for (let i = 0; i < Math.ceil(budget * 0.55); i++) {
        const side = i % 3, a = tip(side, 0.85, 0.35), b = tip(side + 1, 0.85, 0.35), at = a.lerp(b, Math.random()), one = kit.debris.send("triangle", i % 2 ? "crystal" : "glass", at.x, at.y, at.z), out = between(1, 2.8);
        one.speed.set((at.x - die.at.x) * out, between(1, 3.4), (at.z - die.at.z) * out); one.size = between(0.07, 0.2); one.spin = between(5, 19); one.life = between(0.5, 0.95); one.color.set(pickOf([main, pale, deep])); one.gravity = 8;
      }
      for (let i = 0; i < budget * 0.45; i++) { const p = kit.particles.send(i % 3 ? "mote" : "triangle", die.at.x, die.at.y + HALF + 0.15, die.at.z), a = around(i, budget * 0.45, 1); p.velocity.set(Math.cos(a) * between(0.8, 2.4), between(0.4, 2), Math.sin(a) * between(0.8, 2.4)); p.drag = 2.4; p.lifetime = between(0.3, 0.6); p.startScale = i % 3 ? 0.03 : 0.07; p.angularVelocity = between(-9, 9); p.color.set(main); p.endColor.set(deep); p.brightness = 2; }
    }]],
    draw(t) {
      const turn = 0.35 * easeOut(part(t, 0, 300)), r = 1.25 - 0.4 * easeOut(part(t, 0, 160)), at = v3(die.at.x, die.at.y + HALF + 0.14, die.at.z), gone = part(t, 300, 380);
      die.tone.copy(col(main)); die.rim = held(t, 60, 200, 330, 500); die.pips = held(t, 0, 100, 340, 480);
      if (t < 320) for (let i = 0; i < 3; i++) shine(kit, "glow", tip(i, r, turn), 0.32, col(main), part(t, 0, 60), [], 1.8);
      // The triangle of the sheet stands on its edge, so it is turned to the three lights.
      if (gone < 1) kit.sheets.draw("polygon", at, { size: 1.1 + gone * 0.5, turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI - turn + Math.PI)), color: col(main), power: 1.3, alpha: (1 - gone) * part(t, 90, 120), more: [3, part(t, 90, 215) * 1.03, smooth(part(t, 200, 300)) * 0.9], over: true });
      spill(kit, die.at.x, die.at.z, 1.6, col(main), flash(t, 300, 200) + 0.4 * part(t, 100, 300) * (1 - gone));
    },
  };
};
/** Light runs along the edges of the die, a crystal grows round it, is pressed together and bursts into splinters of glass. */
const four: Number_ = (kit, die, budget) => {
  const { main, deep, pale } = PALETTES.fours;
  return {
    cues: [[300, () => {
      for (let i = 0; i < Math.ceil(budget * 0.7); i++) {
        const way = v3().randomDirection(), at = v3(way.x, Math.abs(way.y), way.z).multiplyScalar(HALF * 1.15).add(die.at), one = kit.debris.send(i % 3 ? "square" : "splinter", i % 4 ? "glass" : "crystal", at.x, at.y, at.z), out = between(1.6, 4.2);
        one.speed.set(way.x * out, between(1.2, 4), way.z * out); one.size = between(0.07, 0.25); one.long = between(0.5, 1.4); one.spin = between(4, 16); one.life = between(0.6, 1.15); one.color.set(pickOf([main, pale, "#7dffc0"])); one.gravity = 13; one.bounce = 0.42;
      }
      for (let i = 0; i < budget * 0.35; i++) { const p = kit.particles.send(i % 2 ? "square" : "diamond", die.at.x, die.at.y + 0.2, die.at.z); p.velocity.randomDirection().multiplyScalar(between(1.5, 3.6)); p.velocity.y = Math.abs(p.velocity.y); p.drag = 2.6; p.gravity = 3; p.lifetime = between(0.25, 0.5); p.startScale = between(0.03, 0.07); p.angularVelocity = between(-8, 8); p.color.set(pale); p.endColor.set(main); p.brightness = 2; }
    }]],
    draw(t) {
      const press = easeIn(part(t, 190, 295), 2), on = t < 300;
      die.tone.copy(col(main)); die.rim = on ? 0.5 + part(t, 0, 130) : 1.3 * (1 - part(t, 300, 500)); die.sweep = part(t, 0, 180); die.fill = on ? smooth(part(t, 60, 200)) * (1 + press) : 0; die.size = 1 - 0.07 * press * Number(on);
      if (on) kit.sheets.draw("polygon", { x: die.at.x, y: FLOOR + 0.02, z: die.at.z }, { size: 1.5 - 0.35 * press, turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), color: col(main), alpha: part(t, 0, 100), more: [4, part(t, 20, 190) * 1.03, 0.2] });
      shine(kit, "glow", die.at, 1.5, col(pale), flash(t, 300, 110) * 0.8); spill(kit, die.at.x, die.at.z, 1.8, col(deep), 0.5 * part(t, 60, 200) * Number(on) + flash(t, 300, 190) * 1.4, 1.4);
    },
  };
};
/** Violet light gathers in the middle and opens as a flower of stars, whose petals drift on as curves. */
const five: Number_ = (kit, die, budget) => {
  const { main, deep } = PALETTES.fives;
  return {
    cues: [[0, () => { for (let i = 0; i < budget * 0.25; i++) { const a = around(i, budget * 0.25, 0.8), at = over(die, HALF + 0.1), p = kit.particles.send("mote", at.x + Math.cos(a) * 1.3, at.y + between(0, 0.4), at.z + Math.sin(a) * 1.3); p.centre.copy(at); p.attraction = 42; p.vortex = 16; p.drag = 3; p.lifetime = 0.3; p.startScale = 0.045; p.color.set(pickOf(LAVENDER)); p.brightness = 2; } }], [215, () => {
      const at = over(die, HALF + 0.12);
      for (let i = 0; i < budget * 0.3; i++) { const petal = i % 5, a = petal / 5 * Math.PI * 2 + between(-0.3, 0.3), p = kit.particles.send("petal", at.x, at.y, at.z), out = between(1.4, 2.7); p.velocity.set(Math.cos(a) * out, between(0.5, 1.5), Math.sin(a) * out); p.centre.copy(at); p.vortex = 4.5; p.drag = 2; p.gravity = 0.9; p.turbulence = 2; p.lifetime = between(0.45, 0.85); p.startScale = between(0.07, 0.14); p.endScale = 0.04; p.rotation = -a; p.angularVelocity = between(-3, 3); p.color.set(pickOf(LAVENDER)); p.endColor.set(main); p.brightness = 1.3; }
      for (let i = 0; i < budget * 0.45; i++) { const p = kit.particles.send(i % 3 ? "mote" : "sparkle", at.x, at.y, at.z), a = Math.random() * 6.3, out = between(0.5, 2.6); p.velocity.set(Math.cos(a) * out, between(0.2, 1.8), Math.sin(a) * out); p.drag = 3; p.turbulence = 1.6; p.lifetime = between(0.45, 1); p.startScale = i % 3 ? 0.032 : between(0.08, 0.16); p.endScale = 0.01; p.color.set(pickOf(LAVENDER)); p.twinkle = between(3, 8); p.brightness = 2.4; }
    }]],
    draw(t) {
      const at = over(die, HALF + 0.1), open = easeOut(part(t, 200, 430)), gone = part(t, 400, 550);
      die.tone.copy(col(main)); die.pips = held(t, 0, 130, 220, 420) * 1.2; die.rim = held(t, 100, 230, 380, 550) * 0.8;
      // From each corner a line of light runs to the eye in the middle.
      if (t < 240) for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, u = smooth(part(t, 40, 200)), from = v3(at.x + Math.cos(a) * 0.62 * (1 - part(t, 130, 230)), at.y, at.z + Math.sin(a) * 0.62 * (1 - part(t, 130, 230))); kit.strips.draw([from, v3(at.x + Math.cos(a) * 0.62 * (1 - u), at.y, at.z + Math.sin(a) * 0.62 * (1 - u))], { look: "line", color: col("#cbb0ff"), width: 0.06, power: 2 }); }
      kit.sheets.draw("bloom", at, { size: 0.3 + 1.25 * open, turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.25, 0, 0.3 * open)), color: col(main), power: 1.25, alpha: (1 - gone) * part(t, 190, 230), more: [5, open], over: true });
      shine(kit, "glow", at, 0.75, col("#f6e4ff"), 0.7 * smooth(part(t, 60, 210)) * (1 - gone)); spill(kit, die.at.x, die.at.z, 1.9, col(deep), held(t, 60, 230, 380, 550) * 1.2);
    },
  };
};
/** The six eyes are loaded one after the other, a hexagon closes round the die and bursts into plates of metal. */
const six: Number_ = (kit, die, budget) => {
  const { main, deep, pale } = PALETTES.sixes;
  return {
    cues: [[370, () => {
      for (let i = 0; i < Math.ceil(budget * 0.42); i++) { const a = around(i, budget * 0.42, 0.8), one = kit.debris.send(i % 2 ? "hexagon" : "plate", "metal", die.at.x + Math.cos(a) * 0.95, die.at.y + 0.1, die.at.z + Math.sin(a) * 0.95), out = between(2, 4.8); one.speed.set(Math.cos(a) * out, between(1.5, 4.6), Math.sin(a) * out); one.size = between(0.07, 0.22); one.spin = between(5, 18); one.life = between(0.65, 1.2); one.color.set(pickOf(["#d9a24a", "#f0c878", "#a86a24"])); one.heat = between(0.3, 1); one.gravity = 14; one.bounce = 0.36; }
      for (let i = 0; i < budget * 0.6; i++) { const a = Math.random() * 6.3, p = kit.particles.send(i % 4 ? "streak" : "flake", die.at.x + Math.cos(a) * 0.9, die.at.y + 0.1, die.at.z + Math.sin(a) * 0.9), out = between(2, 6); p.velocity.set(Math.cos(a) * out, between(1, 5), Math.sin(a) * out); p.gravity = 11; p.drag = 1.2; p.stretch = i % 4 ? 0.05 : 0; p.restitution = 0.3; p.lifetime = between(0.35, 0.85); p.startScale = i % 4 ? between(0.018, 0.035) : 0.05; p.color.set(pale); p.endColor.set(deep); p.brightness = 2.8; }
    }]],
    draw(t) {
      const charge = part(t, 0, 340), hit = part(t, 370, 560), at = v3(die.at.x, die.at.y + 0.1, die.at.z), on = flash(t, 370, 200);
      die.tone.copy(col(main)); die.pips = t < 370 ? 1.3 : 1.3 * (1 - hit); die.upto = part(t, 0, 270); die.rim = 0.25 + charge * 0.7 - hit * 0.9; die.off.y += 0.16 * smooth(part(t, 200, 360)) * (1 - easeIn(part(t, 370, 440), 2)) + 0.03 * bounce(part(t, 440, 600));
      if (hit < 1) kit.sheets.draw("polygon", at, { size: 1.5 + easeOut(hit) * 1.5, turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, charge * 0.5)), color: col(main), power: 1.5, alpha: (1 - hit) * part(t, 90, 140), more: [6, part(t, 90, 330) * 1.03, charge * 0.3 * (1 - hit)] });
      shine(kit, "cross", at, 1.9, col(pale), on, [], 1.5); spill(kit, die.at.x, die.at.z, 2.3, col(main), charge * 0.6 * Number(t < 370) + on * 1.5, 1.3);
    },
  };
};
const ONES: Record<string, Number_> = { ones: ace, twos: deuce, threes: three, fours: four, fives: five, sixes: six };
const FACES = ["ones", "twos", "threes", "fours", "fives", "sixes"];
/** How far one die begins after the other. */
const APART = 45;

/** The six numbers: each has a show of its own, and equal dice join in, the more of them the stronger. */
export const numbers: Combination = (kit, { category, dice }) => {
  const face = FACES.indexOf(category) + 1, { main, pale } = PALETTES[category], used = kit.rig.dice.filter((_, i) => dice[i] === face), many = used.length, grown = [0, 1, 1.35, 1.6, 1.85, 2.2][many] ?? 1;
  const heavy = category === "sixes" ? [64, 32] : category === "ones" ? [30, 15] : [46, 24], budget = kit.level.much(heavy[0], heavy[1]) * grown / many;
  const shows = used.map((die) => ONES[category](kit, die, budget, many)), middle = used.reduce((sum, { base }) => sum.add(base), v3()).divideScalar(many), blow = 300;
  return {
    points: { at: v3(clamp(middle.x * 0.5, -1.5, 1.5), 2.1, TRAY.z + 0.5), high: 1.7, from: 240 },
    cues: shows.flatMap(({ cues }, i) => cues.map(([at, run]): Cue => [at + i * APART, run])),
    draw(t) {
      gloom(kit, (0.2 + many * 0.05) * held(t, 0, 160, 380, 640));
      used.forEach((die, i) => { if (many >= 4) { die.off.y += 0.14 * Math.sin(Math.PI * part(t, 60 + i * APART, 420 + i * APART)); wobble(die, 0.05 * held(t, 40, 200, 300, 520), kit.time * 14, i); } });
      shows.forEach(({ draw }, i) => draw(t - i * APART));
      // From three on energy runs between them.
      if (many >= 3) {
        const on = held(t, 80, 200, 380, 560);
        if (on > 0.02) used.forEach((die, i) => { const next = used[(i + 1) % many]; if (many > 2 && (i < many - 1 || many > 3)) kit.strips.draw([die.at, next.at].map(({ x, y, z }) => v3(x, y + 0.1, z)), { look: "line", color: col(main), width: 0.07, alpha: on * (0.7 + 0.3 * Math.sin(kit.time * 40 + i)), power: 1.5 }); if (many === 5 && Math.random() < 0.6) bolt(kit, die.at, next.at, { color: col(main), width: 0.05, alpha: on, branches: 0, rough: 0.2 }); });
      }
      const at = v3(middle.x, FLOOR + 0.03, middle.z), u = part(t, blow, blow + 330);
      if (many >= 4 && u > 0 && u < 1) { ring(kit, at, 0.5 + easeOut(u) * (many === 5 ? 4.4 : 3), 0.12, col(main), 1 - u, { power: 1.3 }); kit.warp.wave(at, 0.4 + easeOut(u) * 3.6, (1 - u) * 0.02); }
      if (many === 5) shine(kit, "rays", v3(middle.x, 0.9, middle.z), 4.6, col(pale), flash(t, blow, 330) * 0.7, [8, t / 900, 0.4, 0.1]);
      kit.light.shine(0, v3(middle.x, 1.7, middle.z), col(main), (held(t, 40, blow, blow + 40, 560) * 16 + flash(t, blow, 200) * 20) * Math.min(1.6, 0.6 + many * 0.2));
    },
  };
};
