import { easeIn, easeOut, held, mix, part, smooth, spring } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, ribbon, some, type Cue, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import { coins, dust, glints, sparks } from "@/features/perabel/games/skullking/effects/core/spray";
import type { Scene } from "@/features/perabel/games/skullking/effects/scenes";
import { flash, wave } from "@/features/perabel/games/skullking/effects/shows/common";
import { gems } from "@/features/perabel/games/skullking/effects/shows/loot";
import { FINAL_MS } from "@/features/perabel/games/skullking/effects/timings";

const AT = { x: 0, z: 0.5 }, LAND = 1000, LOCK = 1260, OPEN = 1700, CROWN = 2250, LEAVE = 2950, THERE = 3550;
/** The treasure of the king of pirates: a chest comes down, its chains burst, and the crown that was in it goes to the best one. */
export function finale(kit: Kit, { winners, others }: Extract<Scene, { kind: "final" }>) {
  const heads = winners.slice(0, 4), LENGTH = FINAL_MS + 500, up = { x: AT.x, y: 2.1, z: AT.z - 0.2 };
  const cues: Cue[] = [
    [60, () => glints(kit, { ...AT, y: 0.3 }, 20, { out: 0.6, up: 0.6 }, 1.4, "#ffcf6a", 0.5)],
    [LAND, () => { dust(kit, { ...AT, y: 0.05 }, 34, { out: 3.4, size: 1.5 }, "#b59a76", 0.4); kit.shake(0.09, 420); }],
    [LOCK, () => { for (let i = 0, n = kit.level.much(20, 8); i < n; i++) { const a = some(0, 6.28); kit.debris.send("iron", AT.x + Math.cos(a) * 0.9, 0.5, AT.z + Math.sin(a) * 0.5, { size: some(0.09, 0.17), life: some(0.9, 1.5), bounce: 0.35 }).way.set(Math.cos(a) * some(1, 3.4), some(1.5, 3.6), Math.sin(a) * some(1, 3)); } sparks(kit, { ...AT, y: 0.6 }, 24, { out: 4.6, up: 2.6 }); kit.shake(0.035, 180); }],
    [OPEN, () => { coins(kit, { ...AT, y: 1 }, 50, { out: 3.4, up: 6, size: 1.1 }, 2.2); gems(kit, { ...AT, y: 1 }, 15, 3, 5.4, 2.2); glints(kit, { ...AT, y: 1 }, 50, { out: 2.4, up: 2.4 }, 0.7, "#ffd25e", 0.9); kit.shake(0.04, 260); }],
    ...[180, 360, 560].map((late): Cue => [OPEN + late, () => coins(kit, { ...AT, y: 1 }, 20, { out: 2.9, up: 5.4 }, 2)]),
    [THERE, () => { for (const [x, z] of heads) { glints(kit, { x, y: 0.9, z }, 34, { out: 1.6, up: 1.2 }, 1, "#ffd25e", 0.5); sparks(kit, { x, y: 0.8, z }, 14, { out: 3, up: 2 }, "#fff3c0", "#ffab2a"); } kit.shake(0.03, 200); }],
    // At the end only gold dust sinks down on them.
    ...[200, 500, 800].map((late): Cue => [THERE + late, () => { for (const [x, z] of heads) for (let i = 0, n = kit.level.much(16, 5); i < n; i++) kit.send(i % 4 ? "mote" : "flake", { x: x + some(-1.4, 1.4), y: some(1.4, 2.4), z: z + some(-0.9, 0.7) }, { way: { x: some(-0.2, 0.2), y: -0.3, z: some(-0.2, 0.2) }, life: some(1, 1.6), size: some(0.025, 0.05), color: col("#ffe08a"), fade: col("#ffae2c"), power: 1.3, curve: "glow", fall: 0.4, drag: 0.8, rough: 0.4, spin: some(-4, 4) }); }]),
    [THERE - 120, () => { for (const { at: [x, z], place } of others) if (place < 4) glints(kit, { x: x + 0.95, y: 0.8, z: z - 0.5 }, 8, { out: 0.7, up: 0.5 }, 0.3, place === 2 ? "#e6eefa" : "#ffb27a", 0.3); }],
  ];
  kit.play({ key: "final", length: LENGTH, stop: [LAND, 60], cues, draw(t) {
    const out = 1 - smooth(part(t, FINAL_MS - 150, LENGTH));
    kit.dim(0.72 * smooth(part(t, 0, 420)) * (1 - smooth(part(t, FINAL_MS - 500, LENGTH))));
    // A skull of gold is drawn on the cloth, and a compass turns around it.
    const sign = held(t, 40, 400, 1350, 1800);
    kit.fields.draw("compass", { ...AT, y: GROUND }, { size: 2.3, a: col("#c98c2a"), b: col("#1c0f05"), alpha: sign * 0.75, k: [t / 420, 0.5, easeOut(part(t, 60, 620))] });
    kit.fields.draw("sigil", { ...AT, y: GROUND + 0.01 }, { size: 1.95, a: col("#fff0c0"), b: col("#ffae2c"), power: 0.7, alpha: sign, k: [part(t, 60, 620), 2, 0, held(t, 400, 620, 900, 1300)] });
    const fall = easeIn(part(t, 480, LAND), 2.6), size = 2.1 * (1 - smooth(part(t, FINAL_MS - 250, LENGTH - 60))), high = (1 - fall) * 5.5, jolt = held(t, LAND + 110, LAND + 150, LOCK - 20, LOCK + 40), open = spring(part(t, OPEN - 60, OPEN + 480), 2.3, 4.4), lit = held(t, OPEN - 40, OPEN + 160, LEAVE, FINAL_MS - 100);
    kit.fields.draw("shade", { x: AT.x + high * 0.1, y: GROUND + 0.02, z: AT.z + high * 0.1 }, { size: 1.5 + high * 0.3, tall: 1 + high * 0.25, a: col("#000000"), alpha: 0.6 * smooth(part(t, 420, LAND)) * out / (1 + high * 0.25), k: [0.5 + Math.min(0.45, high * 0.12)] });
    if (t > 480) kit.models.chest.draw(AT.x, GROUND + high, AT.z + 0.12, size, Math.sin(t / 15) * 0.05 * jolt + (1 - fall) * 0.5, open, 1 - part(t, LOCK, LOCK + 150));
    wave(kit, t, LAND, AT, 3.2, { color: "#c9a76a", ms: 480, strength: 0.8, power: 0.5 });
    // Two chains are wound around it until they burst.
    const burst = part(t, LOCK, LOCK + 260);
    if (t > 480 && burst < 1) for (const side of [-1, 1]) ribbon(kit, 22, (u, p) => { const k = u * 2 - 1; p.set(AT.x + k * (1.35 + burst * 1.3) , GROUND + high + 0.95 * Math.sqrt(Math.max(0, 1 - k * k * 0.9)) + 0.18 + burst * Math.sin(u * 9) * 0.5, AT.z + 0.12 + side * k * 0.75 + burst * Math.sin(u * 7 + side) * 0.6); }, { look: "chain", color: col("#aab4c0"), edge: col("#3a2a18"), width: 0.085, alpha: 1 - burst });
    flash(kit, t, LOCK, AT, "#ffd9a0", 2, 260, 1);
    flash(kit, t, OPEN, AT, "#ffc24a", 3.4, 520, 1.2);
    kit.fields.draw("rays", { ...AT, y: 1.3 }, { size: 4.6 * (0.4 + 0.6 * easeOut(part(t, OPEN, OPEN + 420))), a: col("#ffe9b0"), b: col("#e0901c"), power: 0.55, alpha: lit, k: [7, t / 3600, 0.2, 0.7], seed: 9, over: true });
    kit.fields.draw("glow", { ...AT, y: 1.2 }, { size: 2.3, a: col("#fff3c8"), b: col("#ffae28"), power: 0.55, alpha: lit, k: [0.06], over: true });
    kit.lamp({ ...AT, y: 2.2 }, col("#ffc45a"), 30 * lit + 9 * sign);
    // Ribbons of gold wind up around the crown.
    const rise = easeOut(part(t, CROWN, LEAVE - 150), 2.4), wind = held(t, CROWN, CROWN + 200, LEAVE, THERE);
    for (let i = 0, n = kit.level.much(9, 5); i < n; i++) ribbon(kit, 18, (u, p) => { const k = part(t, CROWN + i * 25, LEAVE + 200), a = i / n * 6.28 + (k * 1.5 + u * 0.9) * 4, r = (0.35 + 0.85 * Math.sin(Math.PI * Math.min(1, k * 0.8 + u * 0.25))) * (1 + i % 3 * 0.18); p.set(AT.x + Math.cos(a) * r, 0.9 + (k + u * 0.3) * 1.7, AT.z - 0.1 + Math.sin(a) * r); }, { look: i % 2 ? "silk" : "comet", color: col("#ffdc80"), edge: col("#c97a14"), width: (u) => 0.055 * Math.sin(Math.PI * Math.min(0.98, u + 0.03)), alpha: wind * 0.95, power: 1.2, seed: i * 0.13 });
    heads.forEach(([x, z], i) => {
      const turn = i / heads.length * 6.28, near = heads.length > 1 ? 0.5 : 0, fly = smooth(part(t, LEAVE, THERE)), set = spring(part(t, THERE - 20, THERE + 380), 2, 5), sx = up.x + Math.cos(turn) * near, sz = up.z + Math.sin(turn) * near, goal = { x, z: z - 0.68 };
      if (t < CROWN) return;
      const size1 = mix(1.6 * easeOut(part(t, CROWN, CROWN + 300)), 1, fly) * (heads.length > 2 ? 0.8 : 1);
      kit.models.crown.draw(mix(sx, goal.x, fly), mix(mix(0.8, up.y, rise), 0.95, fly) + Math.sin(Math.PI * fly) * 0.9 - 0.12 * Math.sin(Math.PI * set) * Number(t > THERE), mix(sz, goal.z, fly), size1 * out, t / 700 * (1 - fly) + 0.2, -0.95, undefined, i);
      ribbon(kit, 20, (u, p) => { const k = smooth(Math.max(0, part(t, LEAVE, THERE) - 0.3 * (1 - u))); p.set(mix(sx, goal.x, k), mix(up.y, 0.95, k) + Math.sin(Math.PI * k) * 0.9, mix(sz, goal.z, k)); }, { look: "comet", color: col("#fff0b8"), edge: col("#ffa21e"), width: (u) => 0.3 * u, alpha: held(t, LEAVE, LEAVE + 90, THERE - 60, THERE + 160), power: 1.1 });
      const here = held(t, THERE - 40, THERE + 300, FINAL_MS + 100, LENGTH);
      kit.fields.draw("laurel", { x, y: 0.72, z: z + 0.02 }, { size: 1.75, tall: 1.25, a: col("#ffc94a"), b: col("#7a4608"), alpha: here, k: [easeOut(part(t, THERE, THERE + 520)), 1], over: true });
      kit.fields.draw("glow", { x, y: 0.68, z }, { size: 2.2, tall: 1.4, a: col("#fff0c0"), b: col("#ffae2c"), power: 0.16, alpha: here, k: [0.1], over: true });
      flash(kit, t, THERE, { x, z }, "#ffc24a", 2, 420, 1);
      kit.lamp({ x, y: 1.6, z }, col("#ffc45a"), 16 * here, 1);
    });
    // The others keep what they have earned: silver, bronze, or a line in the book of the ship.
    for (const { at: [x, z], place } of others) {
      const on = held(t, THERE - 200, THERE + 120, FINAL_MS + 100, LENGTH), press = spring(part(t, THERE - 200, THERE + 120), 1.8, 6);
      if (place < 4) kit.fields.draw("seal", { x: x + 1.02, y: 0.74, z: z - 0.5 }, { size: 0.36 * mix(1.5, 1, press), a: col(place === 2 ? "#aeb9c8" : "#b06a34"), b: col(place === 2 ? "#ffffff" : "#ffd0a0"), alpha: on, k: [Math.max(0.2, press), 0, 2], seed: place, over: true });
      else kit.fields.draw("sweep", { x, y: 0.7, z }, { size: 1.22, tall: 0.53, a: col("#f4e4bd"), b: col("#b08a4c"), power: 0.35, alpha: on, k: [part(t, THERE - 200, THERE + 600), 1.22, 0.53], over: true });
    }
  } });
}
