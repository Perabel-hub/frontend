import * as THREE from "three";
import { easeIn, easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, ground, lean, some, X, Y, Z, type Coming, type Kit, type Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import { bubbles, drops, splinters, spray } from "@/features/perabel/games/skullking/effects/core/spray";
import { flash, mark, recoil, shade, wave } from "@/features/perabel/games/skullking/effects/shows/common";
import { ENTRY_MS } from "@/features/perabel/games/skullking/effects/timings";
import { ACROSS, CARD_TABLE } from "@/features/perabel/games/table-game/things";

export const INK = "#1c4a5e", FOAM = "#c4dfe8", MURK = "#234f63";
const turned = new THREE.Quaternion();
/** Arms that stand in a ring. They open, close, and sink back. */
export function arms(kit: Kit, at: { x: number; z: number }, count: number, { ring, long, grow, bend, roll, low = 0, turn = 0, thick = 0.2 }: { ring: number; long: number; grow: (i: number) => number; bend: number; roll: number; low?: number; turn?: number; thick?: number }) {
  for (let i = 0; i < count; i++) { const a = (i + 0.35) / count * 6.283 + turn + Math.sin(i * 3.7) * 0.12, size = 0.85 + 0.3 * Math.abs(Math.sin(i * 2.3)); kit.models.arms.draw({ x: at.x + Math.cos(a) * ring, y: GROUND - 0.05, z: at.z + Math.sin(a) * ring }, { way: a + Math.PI, long: long * size, thick: thick * size, grow: grow(i), bend: bend * (0.9 + 0.2 * Math.sin(i * 5)), roll, low, seed: i * 2.1 }); }
}
/** Black water spreads, arms as thick as masts grow out of it, lift their prey into the air and beat it down. */
export function kraken(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, LAND = ENTRY_MS.kraken, HIT = LAND - 50, spot = ground(at, 0.1), count = kit.level.tier === "low" ? 5 : 7;
  return { land: LAND, stop: [HIT, 50], pose(t, to) {
    const up = smooth(part(t, 330, 900)), fall = easeIn(part(t, 1190, HIT), 2.8);
    to.at.x = at.x + Math.sin(t / 190) * 0.12 * up * (1 - fall); to.at.z = at.z;
    to.at.y = t < 300 ? -4 : mix(mix(-1.1, 2.15, up), at.y, fall);
    to.turn.copy(c.turn); lean(to.turn, X, 0.5 * up * (1 - fall) * Math.cos(t / 300)); lean(to.turn, Z, Math.sin(t / 170) * 0.22 * up * (1 - fall));
    to.size = 1 + 0.26 * up * (1 - fall);
  }, show: { length: 3500, cues: [
    [60, () => bubbles(kit, spot, 24, { up: 0.5, size: 1.5 * s }, 1.3 * s, MURK)],
    [320, () => { kit.shake(0.05, 600); drops(kit, { ...spot, y: 0.15 }, 46, { out: 2.1, up: 3.4, size: 1.1 * s }, MURK, 0.3, 1.1 * s); spray(kit, spot, 8, { out: 1.6, up: 1, size: 1.1 * s }, "#6f93a0", 0.16); }],
    [700, () => drops(kit, { ...spot, y: 1.4 }, 20, { out: 1.3, up: 0.8, size: 0.9 * s }, FOAM, 0.6, 0.8 * s)],
    [HIT, () => { kit.shake(0.21, 620); kit.freeze(50); drops(kit, { ...spot, y: 0.2 }, 80, { out: 3.4, up: 4.4, size: 1.25 * s }, MURK, 0.25, 0.9 * s); splinters(kit, spot, 16, { out: 3.2, up: 3.2, size: 1.05 }); spray(kit, spot, 14, { out: 2.4, up: 1.1, size: 1.3 * s }, "#7fa3b0", 0.2); }],
  ], draw(t) {
    const back = 1 - smooth(part(t, HIT + 420, HIT + 1350)), open = easeOut(part(t, 0, 560), 2), slamming = part(t, 1160, HIT);
    kit.dim(held(t, 0, 500, HIT + 200, HIT + 1100) * 0.55);
    kit.fields.draw("maelstrom", ground(at, GROUND + 0.004), { size: 3 * s, a: col("#0e4a5e"), b: col("#3a8ea6"), alpha: 1 - part(t, HIT + 1250, HIT + 1750), k: [2.05 * s * open * (0.25 + 0.75 * back), 2.6, 0.25, 0.5], seed: c.seed });
    arms(kit, at, count, { ring: 1.25 * s, long: 2.9 * s, grow: (i) => easeOut(part(t, 180 + i * 45, 780 + i * 45), 2) * back, bend: mix(mix(0.1, 1.05, smooth(part(t, 420, 900))), 2.5, easeIn(slamming, 3)) - 0.9 * part(t, HIT + 120, HIT + 900), roll: mix(1.9, 1, slamming), low: 0.28 * (1 - slamming) - 0.9 * held(t, 250, 600, 700, 1000) * 0.35, turn: Math.sin(t / 700) * 0.1, thick: 0.23 * s });
    shade(kit, at, 2 * (1 - part(t, 1190, HIT)), c, held(t, 420, 700, HIT, HIT + 40) * 0.5);
    flash(kit, t, HIT, at, "#58a8c4", 2.4 * s, 200, 0.9);
    kit.lamp({ x: at.x, y: 1.7, z: at.z + 0.8 }, col("#5fb4d8"), 15 * held(t, 200, 700, HIT + 300, HIT + 1200));
    wave(kit, t, HIT, at, 4.2 * s, { ms: 560, strength: 1.5 });
    kit.models.splashes.draw(ground(at), { size: (1 + 1.2 * part(t, HIT, HIT + 420)) * s, high: 1.25 * Math.sin(Math.PI * Math.sqrt(part(t, HIT, HIT + 420))) * s, out: 1.1 * s, torn: part(t, HIT + 60, HIT + 420), color: col("#245a70"), foam: col(FOAM), seed: 3 });
    kit.fields.draw("crack", ground(at), { size: 2.8 * s, a: col("#010304"), b: col("#5a7480"), alpha: mark(t, HIT + 500, 1000, 400), k: [1, 1.1, 2 * s, 1], seed: c.seed });
    kit.bend.pull({ x: at.x, y: 0, z: at.z }, 2.6 * s, held(t, 60, 500, 1100, HIT) * 0.35);
    recoil(t, c, HIT, 0.16, 0.3, 380);
  } } };
}

/** The sea swells up, a white whale leaps over the table, and when it falls back its wave runs over everything. */
export function whale(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, LAND = ENTRY_MS.whale, OUT = 250, DIVE = 1180, side = at.x > 0.2 ? -1 : 1, spot = ground(at, 0.1);
  // It leaps towards the side that has more room, and passes behind its card.
  const from = Math.max(-ACROSS / 2 + 1.5, Math.min(ACROSS / 2 - 1.5, at.x - side * 2.3)), far = 4.4, line = Math.max(-CARD_TABLE.deep / 2 + 1.5, Math.min(CARD_TABLE.deep / 2 - 1.5, at.z + (at.z > 0 ? -0.9 : 0.9))), exit = { x: from + side * far, z: line }, entrance = { x: from, z: line };
  const place = (u: number) => ({ x: from + side * far * u, y: 2.7 * (1 - (2 * u - 1) ** 2) - 0.2 });
  return { land: LAND, pose(t, to) {
    // The water that it throws up carries the card.
    const u = part(t, 760, LAND), up = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1)), fall = easeIn(u, 2);
    to.at.x = mix(entrance.x, at.x, smooth(part(t, 700, 1250))); to.at.z = mix(line, at.z, smooth(part(t, 700, 1250)));
    to.at.y = t < 700 ? -4 : Math.max(at.y, mix(1.1, at.y, fall) + up * 1.9 * (1 - fall * 0.8));
    if (u >= 1) to.at.y = at.y;
    to.turn.copy(c.turn); lean(to.turn, X, (1 - u) * 5.2); lean(to.turn, Y, (1 - u) * side * 1.6); to.size = 0.7 + 0.3 * part(t, 700, 1000) + 0.15 * up * (1 - u);
  }, show: { length: 3900, cues: [
    [OUT, () => { const e = { ...ground(entrance), y: 0.2 }; kit.shake(0.07, 700); drops(kit, e, 80, { out: 2.7, up: 5, size: 1.35 }, "#9ed6ea", 0.2, 0.7); spray(kit, e, 16, { out: 2, up: 2.3, size: 1.5 }, "#e4f6fc", 0.26); }],
    // Water runs off its belly all the way.
    ...Array.from({ length: 9 }, (_, i): [number, () => void] => [OUT + 130 + i * 95, () => { const u = part(OUT + 130 + i * 95, OUT - 60, DIVE + 120), { x, y } = place(u); for (let n = 0, count = kit.level.much(13, 4); n < count; n++) kit.send("drop", { x: x - side * some(0, 2.4), y: Math.max(0.2, y - some(0.2, 0.7)), z: line + some(-0.7, 0.7) }, { way: { x: side * some(0.5, 2), y: some(-0.4, 1.1), z: some(-0.7, 0.7) }, life: 1.4, size: some(0.03, 0.085), color: col("#a8dcee"), fade: col("#ffffff"), curve: "drop", fall: 9, long: 0.1, bounce: 0, solid: true }); }]),
    [DIVE, () => { const e = { ...ground(exit), y: 0.2 }; kit.shake(0.22, 800); kit.freeze(35); drops(kit, e, 130, { out: 4.2, up: 5.4, size: 1.5 }, "#9ed6ea", 0.22, 0.9); spray(kit, e, 22, { out: 3.2, up: 1.9, size: 1.9 }, "#eaf9ff", 0.3); }],
    [LAND, () => { drops(kit, spot, 24, { out: 1.8, up: 1.8, size: 0.9 * s }, "#a8dcee", 0.4, 0.6 * s); kit.shake(0.05, 260); }],
  ], draw(t) {
    const u = (t - OUT + 60) / (DIVE + 120 - OUT + 60);
    // A hill of water before it comes, and the hole that it leaves.
    for (const [place1, when] of [[entrance, 0], [exit, DIVE - 120]] as const) kit.fields.draw("pool", ground(place1), { size: 3, a: col("#0f5f86"), b: col("#a5ecff"), alpha: held(t, when, when + 160, DIVE + 500, DIVE + 1600), k: [1.75 * easeOut(part(t, when, when + 330), 2), 0.6, 1.1, part(t, DIVE + 200, DIVE + 1600)], seed: c.seed + when });
    if (u > -0.05 && u < 1.25) {
      const { all, uniforms } = kit.models.whale, k = -0.12 + u * 1.3, { x, y } = place(k), slope = Math.atan2(2.7 * -4 * (2 * k - 1), far);
      all.visible = true; all.scale.setScalar(0.94); all.position.set(x, y, line);
      // Rolled towards the viewer, who would else only see its back.
      all.quaternion.copy(turned.setFromAxisAngle(Y, side > 0 ? 0 : Math.PI)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, slope)).multiply(new THREE.Quaternion().setFromAxisAngle(X, (side > 0 ? -1 : 1) * (0.75 + 0.35 * Math.sin(u * 3))));
      uniforms.bow.value = 1.15 * (1 - 0.4 * u) ; uniforms.beat.value = t / 155; uniforms.wet.value = 1;
      kit.fields.draw("shade", { x: x - side * 1.7 + 0.25, y: GROUND + 0.02, z: line + 0.35 }, { size: 2.3, tall: 0.95, a: col("#00060c"), alpha: 0.5 * held(u, 0, 0.2, 0.8, 1.1), k: [0.75] });
    }
    for (const [where, hit, high] of [[entrance, OUT, 2.1], [exit, DIVE, 2.7]] as const) { const v = part(t, hit - 30, hit + 560); if (v > 0 && v < 1) { kit.models.splashes.draw(ground(where), { size: 0.75 + 1.1 * v, high: high * Math.sin(Math.PI * Math.min(1, Math.sqrt(v) * 1.02)), out: 1.15, torn: part(v, 0.35, 1), color: col("#2f86ad"), foam: col("#f2fdff"), seed: hit }); kit.models.splashes.draw(ground(where), { size: 0.5 + 0.5 * v, high: high * 1.35 * Math.sin(Math.PI * Math.min(1, Math.sqrt(v) * 1.02)), out: 0.5, torn: part(v, 0.25, 0.9), color: col("#7fcbe4"), foam: col("#ffffff"), alpha: 0.75, seed: hit + 2 }); } }
    // Its wave spreads over the whole table.
    kit.fields.draw("tide", ground(exit, GROUND + 0.01), { size: 9.5, a: col("#1c7ba6"), b: col("#a5ecff"), k: [9 * easeOut(part(t, DIVE, DIVE + 1250), 1.7), 2.6, 1 - part(t, DIVE + 800, DIVE + 1500)], alpha: Number(t > DIVE), seed: 2 });
    kit.fields.draw("caustics", ground({ x: 0, z: 0 }, GROUND + 0.02), { size: 5.5, a: col("#ffffff"), b: col("#7fe0f4"), power: 0.4, alpha: held(t, DIVE + 200, DIVE + 700, DIVE + 1100, DIVE + 2100), k: [5, 0.7] });
    shade(kit, at, 1.3 * (1 - part(t, 900, LAND)), c, held(t, 800, 1000, LAND, LAND + 30) * 0.4);
    kit.lamp({ x: mix(entrance.x, exit.x, Math.min(1, Math.max(0, u))), y: 2.6, z: line + 1 }, col("#a8e4ff"), 22 * held(t, 100, 500, DIVE, LAND + 700));
    wave(kit, t, DIVE, exit, 6.5, { ms: 900, strength: 1.8 });
    kit.bend.water({ x: 0, y: 0, z: 0 }, 5.5, held(t, DIVE + 120, DIVE + 420, DIVE + 800, DIVE + 1700) * 0.7);
    recoil(t, c, LAND, 0.1, side, 380);
  } } };
}
