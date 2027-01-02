import { easeIn, easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, ground, lean, ribbon, some, X, Z, v3, type Coming, type Kit, type Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import { dust, embers, smoke, souls, sparks, splinters } from "@/features/perabel/games/skullking/effects/core/spray";
import { flash, mark, recoil, shade, slam, slash, stroke, wave } from "@/features/perabel/games/skullking/effects/shows/common";
import { BURN, ENTRY_MS } from "@/features/perabel/games/skullking/effects/timings";

const PIRATE = 61, LAND = ENTRY_MS.slam;
/** Five pirates, five ways to hit a table. The pictures on the cards show none of their weapons, so only what they do is seen. */
export function pirates(kit: Kit, c: Coming, card: number): Moves { return [anchor, sword, powder, curse, twin][card - PIRATE]?.(kit, c) ?? sword(kit, c); }

/** One long cut: the card comes sweeping in behind a blade, and the wood below it is slit open. */
function sword(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, HIT = 595, way = -0.48, spot = ground(at, 0.1);
  return { land: LAND, stop: [HIT, 25], pose(t, to) {
    const u = part(t, 0, HIT), up = easeOut(part(u, 0, 0.5), 2), down = easeIn(part(u, 0.6, 1), 2.6), aside = Math.sin(Math.PI * Math.min(1, u * 1.1));
    to.at.lerpVectors(c.from, at, smooth(Math.min(1, u * 1.3)));
    to.at.x -= Math.cos(way) * aside * 0.9 * (1 - down); to.at.z -= Math.sin(way) * aside * 0.9 * (1 - down);
    to.at.y = at.y + mix(c.from.y - at.y, 1.7, up) * (1 - down);
    lean(to.turn, Z, -0.95 * up * (1 - down)); lean(to.turn, v3(0, 1, 0), (1 - down) * 2.3 * up);
    to.size = 1 + 0.14 * up * (1 - down);
  }, show: { length: 2500, cues: [
    [HIT - 40, () => sparks(kit, { ...spot, x: at.x - Math.cos(way) * 1.1 * s, z: at.z - Math.sin(way) * 1.1 * s }, 10, { to: way, wide: 0.3, out: 4, up: 1.3 })],
    [HIT, () => {
      kit.shake(0.06, 260, { x: Math.cos(way), z: Math.sin(way) });
      sparks(kit, spot, 46, { to: way, wide: 0.42, out: 6.2, up: 2.4, size: 1.1 * s }); sparks(kit, spot, 12, { to: way + Math.PI, wide: 0.5, out: 2.6, up: 1.6, size: 0.8 * s });
      splinters(kit, spot, 12, { to: way, wide: 0.7, out: 3, up: 2.4, size: 0.85 }); dust(kit, spot, 12, { out: 1.7, size: 0.9 });
      for (let i = 0; i < 4; i++) kit.debris.send("iron", at.x, 0.2, at.z, { size: some(0.07, 0.12), life: 1.1 }).way.set(Math.cos(way + some(-0.5, 0.5)) * 3.4, some(1, 2.6), Math.sin(way + some(-0.5, 0.5)) * 3.4);
    }],
  ], draw(t) {
    if (t < HIT) shade(kit, at, 1.6 * (1 - part(t, 300, HIT)), c, part(t, 60, 260) * 0.5);
    stroke(kit, t, { at, r: 1.65 * s, squash: 0.85, from: way + Math.PI + 1.5, to: way + Math.PI - 1.9, start: 360, end: HIT - 25, fade: 190, high: 1.5, low: 0.35, tail: 0.85, look: "blade", color: col("#e9f1ff"), edge: col("#7d93bd"), width: 0.34 * s, power: 1.15 });
    slash(kit, t, { at, way, long: 2.5 * s, start: HIT - 45, ms: 60, fade: 280, width: 0.2 * s, high: at.y + 0.2, look: "blade", color: col("#fff4de"), edge: col("#ff8a3a"), power: 1.5 });
    flash(kit, t, HIT, at, "#ffb25e", 1.9 * s, 190, 1.3);
    kit.lamp({ x: at.x, y: 1.1, z: at.z }, col("#ffc98a"), 34 * (1 - part(t, HIT, HIT + 260)) * Number(t >= HIT));
    wave(kit, t, HIT, at, 2.3 * s, { ms: 300, strength: 0.55 });
    kit.fields.draw("scratch", ground(at), { size: 2.35 * s, tall: 0.45, turn: -way, a: col("#0c0604"), b: col("#d0a070"), alpha: mark(t, HIT, 1150), k: [easeOut(part(t, HIT - 45, HIT + 25), 2), 2.25 * s, 0.055 * s], seed: c.seed });
    kit.fields.draw("sweep", { x: at.x, y: at.y + 0.05, z: at.z }, { size: c.w / 2, tall: c.d / 2, a: col("#ffffff"), b: col("#ffb76a"), alpha: held(t, HIT, HIT + 40, HIT + 250, HIT + 330), k: [part(t, HIT, HIT + 330), c.w / 2, c.d / 2], over: true });
    recoil(t, c, HIT, 0.16, way);
  } } };
}

/** Gunpowder: a fuse burns along the way of the card, the charge goes off below it, and thick smoke rolls away. */
function powder(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, HIT = 590, spot = ground(at, 0.12), back = Math.atan2(at.z - c.from.z, at.x - c.from.x);
  const fuse = (ms: number): [number, () => void] => [ms, () => { const u = part(ms, 120, 540), a = back + Math.PI + (1 - u) * 2.6, r = (1 - u) * 1.9 * s + 0.35; const p = { x: at.x + Math.cos(a) * r, y: 0.08, z: at.z + Math.sin(a) * r }; sparks(kit, p, 7, { out: 1.5, up: 1.9, size: 0.7 }, "#fff1b8", "#ff7a1a"); smoke(kit, p, 1, { size: 0.3, out: 0.2, up: 0.5 }, "#8c8078", "#3c3734", 0.3); }];
  return { land: LAND, stop: [HIT, 30], pose: (t, to) => slam(t, c, to, { hit: HIT, high: 1.9, rise: 0.5, tip: 0.35, spin: 0.25, hard: 3.4 }), show: { length: 3000, cues: [
    ...[120, 175, 230, 285, 340, 395, 450, 500].map(fuse),
    [HIT, () => {
      kit.shake(0.13, 420); kit.freeze(40);
      for (let i = 0, n = kit.level.much(11, 5); i < n; i++) { const a = i / n * 6.283 + some(-0.3, 0.3); kit.send("blast", { x: at.x + Math.cos(a) * 0.55 * s, y: 0.22, z: at.z + Math.sin(a) * 0.6 * s }, { way: { x: Math.cos(a) * 2.7, y: some(0.3, 1.3), z: Math.sin(a) * 2.7 }, life: some(0.34, 0.6), size: some(0.6, 0.95) * s, color: col("#ff9a34"), fade: col("#c32a06"), power: 1.5, curve: "blast", drag: 4, spin: some(-2, 2) }); }
      embers(kit, spot, 90, { out: 4.4, up: 3, size: s }); sparks(kit, spot, 34, { out: 6, up: 3.4, size: s }, "#ffe9a8", "#ff5a12");
      splinters(kit, spot, 20, { out: 3.8, up: 3.4, size: 1.05 });
    }],
    [HIT + 60, () => smoke(kit, spot, 20, { out: 2.7, up: 0.8, size: 1.25 * s }, "#6a5b50", "#1c1918", 0.62)],
    [HIT + 200, () => smoke(kit, spot, 9, { out: 1.3, up: 1.1, size: 1.35 * s }, "#4c4540", "#171515", 0.42)],
  ], draw(t) {
    if (t < HIT) shade(kit, at, 1.8 * (1 - part(t, 320, HIT)), c, part(t, 60, 260) * 0.5);
    const u = part(t, HIT, HIT + 210), on = Number(t >= HIT);
    for (let i = 0; i < 5; i++) { const a = back + i * 1.2566 + 0.3; kit.fields.draw("muzzle", { x: at.x + Math.cos(a) * 1.15 * s, y: 0.12 + i * 0.01, z: at.z + Math.sin(a) * 1.15 * s }, { size: 1.5 * s * (0.7 + 0.5 * easeOut(u)), turn: -a, a: col("#ffc15a"), b: col("#d5330a"), power: 1.5, alpha: on * (1 - u), k: [u], seed: c.seed + i }); }
    flash(kit, t, HIT, at, "#ff7a1e", 3.2 * s, 240, 1.9);
    kit.lamp({ x: at.x, y: 1.2, z: at.z }, col("#ff9a45"), 95 * on * (1 - part(t, HIT, HIT + 420)) ** 2);
    kit.fields.draw("dustring", ground(at, GROUND + 0.02), { size: 3.4 * s, a: col("#3a2f28"), b: col("#a08c78"), alpha: on * 0.6 * (1 - part(t, HIT + 60, HIT + 620)), k: [2.7 * s * easeOut(part(t, HIT, HIT + 560), 2.4), 0.35, 0.5], seed: c.seed });
    wave(kit, t, HIT, at, 3.4 * s, { ms: 420, strength: 1.3 });
    kit.bend.haze({ x: at.x, y: 0.2, z: at.z }, 1.6 * s, held(t, HIT + 60, HIT + 160, HIT + 500, HIT + 1300));
    kit.fields.draw("scorch", ground(at), { size: 2.3 * s, a: col("#060403"), b: col("#37221a"), alpha: mark(t, HIT, 1400, 700) * 0.9, k: [1.15, 0], seed: c.seed });
    // Powder that still smoulders in the burnt wood.
    kit.fields.draw("ring", ground(at, GROUND + 0.01), { size: 1.7 * s, a: col("#ffb04a"), b: col("#a31604"), power: 0.55, alpha: held(t, HIT + 120, HIT + 260, HIT + 500, HIT + 1500) * (0.55 + 0.2 * Math.sin(t / 47)), k: [0.95 * s, 0.16, 0.1], seed: c.seed + 3 });
    recoil(t, c, HIT, 0.3, back + 1, 420);
  } } };
}

/** As heavy as an anchor: it hangs, falls late, breaks the wood, and its chain lashes down after it. */
function anchor(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, HIT = 575, spot = ground(at, 0.1);
  return { land: LAND, stop: [HIT, 45], pose(t, to) {
    const u = part(t, 0, HIT), up = smooth(part(u, 0, 0.62)), down = easeIn(part(u, 0.72, 1), 3.6);
    to.at.lerpVectors(c.from, at, smooth(Math.min(1, u * 1.45)));
    to.at.y = at.y + mix(c.from.y - at.y, 2.35, up) * (1 - down);
    lean(to.turn, X, 0.22 * up * (1 - down)); lean(to.turn, Z, Math.sin(u * 5) * 0.07 * (1 - down));
    to.size = 1 + 0.24 * up * (1 - down);
  }, show: { length: 3100, cues: [
    [HIT, () => {
      kit.shake(0.2, 560); kit.freeze(45);
      splinters(kit, spot, 30, { out: 3, up: 4, size: 1.35 * s }); dust(kit, spot, 30, { out: 3.3, size: 1.35 * s }, "#a98f72", 0.38); sparks(kit, spot, 14, { out: 3.2, up: 1.4, size: 0.9 }, "#ffe0ae", "#d8601c");
      for (let i = 0; i < kit.level.much(9, 4); i++) { const a = some(0, 6.28); kit.debris.send("iron", at.x + Math.cos(a) * 0.6, 0.1, at.z + Math.sin(a) * 0.6, { size: some(0.09, 0.19), life: some(1, 1.7), bounce: 0.22, rub: 0.5 }).way.set(Math.cos(a) * some(1.2, 2.8), some(2, 3.8), Math.sin(a) * some(1.2, 2.8)); }
    }],
    [HIT + 190, () => { dust(kit, spot, 9, { out: 1.2, size: 0.9 }); kit.shake(0.035, 200); }],
  ], draw(t) {
    if (t < HIT) shade(kit, at, 2.3 * (1 - easeIn(part(t, 400, HIT))), c, part(t, 60, 300) * 0.85);
    // Two ends of its chain hang from the air and whip down once it has hit.
    for (const k of [-1, 1]) { const a = k > 0 ? -0.5 : 2.5, seen = part(t, 160, 320) * (1 - part(t, HIT + 1100, HIT + 1500)); if (seen > 0) ribbon(kit, 26, (u, p) => {
      const fall = easeIn(part(t, HIT - 110 - u * 20, HIT + 70 + (1 - u) * 160), 2), held1 = smooth(part(t, 0, 420)), whip = Math.sin(u * 7 - t / 45) * 0.3 * (1 - part(t, HIT, HIT + 420)) * (1 - u), r = (1 - u) * 2.5 * s + 0.55 * s * (1 - u * 0.4), b = a + whip + (1 - u) * 0.45 * k;
      p.set(at.x + Math.cos(b) * r, GROUND + 0.06 + (1 - fall) * (1.1 + 1.6 * (1 - u)) * held1 + Math.abs(Math.sin(u * 9 + t / 60)) * 0.16 * (1 - part(t, HIT + 60, HIT + 420)) * fall, at.z + Math.sin(b) * r * 0.9); }, { look: "chain", color: col("#98a2ad"), edge: col("#39424c"), width: 0.1 * s, alpha: seen, seed: 0.3 }); }
    // And at the end of one of them hangs what the blow is as heavy as.
    const drop = easeIn(part(t, 250, HIT), 2.6), way = 2.5 - 0.45, far = 2.45 * s, gone = smooth(part(t, HIT + 1100, HIT + 1500)), bounce = Math.abs(Math.sin(part(t, HIT, HIT + 260) * 3.1416)) * 0.14;
    if (t > 160) kit.models.anchor.draw(at.x + Math.cos(way) * far, 0.1 + (1 - drop) * 3 + bounce, at.z + Math.sin(way) * far * 0.9, 1.35 * s * part(t, 160, 300) * (1 - gone), -way, (1 - drop) * 0.9 + bounce * 2);
    kit.fields.draw("crack", ground(at), { size: 3.1 * s, a: col("#030201"), b: col("#c79763"), alpha: mark(t, HIT, 1700, 600), k: [easeOut(part(t, HIT, HIT + 130), 2), 1.5, 2.5 * s, 1], seed: c.seed });
    kit.fields.draw("dustring", ground(at, GROUND + 0.03), { size: 3.9 * s, a: col("#54402f"), b: col("#c9b092"), alpha: Number(t >= HIT) * 0.75 * (1 - part(t, HIT + 80, HIT + 760)), k: [3.1 * s * easeOut(part(t, HIT, HIT + 680), 2.6), 0.42, 0.4], seed: c.seed });
    flash(kit, t, HIT, at, "#e8b27a", 1.7 * s, 130, 0.8);
    wave(kit, t, HIT, at, 4 * s, { ms: 520, strength: 1.5 });
    recoil(t, c, HIT, 0.1, 0.6, 300);
  } } };
}

/** Two cuts that cross: the second follows before the first has faded, and the card jumps twice. */
function twin(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, ONE = 470, TWO = 555, HIT = 600, A = -0.78, B = A - 1.5708 * 1.08, spot = ground(at, 0.1);
  const cut = (way: number) => () => { kit.shake(0.055, 190, { x: Math.cos(way), z: Math.sin(way) }); sparks(kit, spot, 24, { to: way, wide: 0.28, out: 6.4, up: 1.5, size: s }, "#fff0d8", "#ff4a30"); splinters(kit, spot, 6, { to: way, wide: 0.5, out: 3, up: 2, size: 0.7 }); };
  return { land: LAND, stop: [HIT, 20], pose(t, to) {
    const u = part(t, 0, HIT), up = easeOut(part(u, 0, 0.5), 2.2), down = easeIn(part(u, 0.66, 1), 2.4), kick = held(t, ONE, ONE + 25, ONE + 35, ONE + 80) - held(t, TWO, TWO + 20, TWO + 25, HIT);
    to.at.lerpVectors(c.from, at, smooth(Math.min(1, u * 1.5)));
    to.at.x += kick * 0.2; to.at.y = at.y + mix(c.from.y - at.y, 1.35, up) * (1 - down) + Math.abs(kick) * 0.16;
    to.turn.multiply(lean(c.turn.clone().identity(), v3(0, 1, 0), (1 - u) * 6.283 * up * 0.999 + kick * 0.3)); lean(to.turn, X, 0.4 * up * (1 - down));
    to.size = 1 + 0.12 * up * (1 - down);
  }, show: { length: 2400, cues: [[ONE, cut(A)], [TWO, cut(B)], [HIT, () => { kit.shake(0.06, 240); dust(kit, spot, 14, { out: 1.9, size: 0.9 }); }]], draw(t) {
    if (t < HIT) shade(kit, at, 1.3 * (1 - part(t, 380, HIT)), c, part(t, 60, 260) * 0.5);
    const edge = [col("#ff5340"), col("#ff9a3c")];
    [[A, ONE, 1], [B, TWO, -1]].forEach(([way, when, side], i) => {
      stroke(kit, t, { at: { x: at.x - Math.cos(way) * 0.3, z: at.z - Math.sin(way) * 0.3 }, r: 1.5 * s, squash: 0.9, from: way + side * 2.5, to: way + side * 0.1, start: when - 130, end: when, fade: 130, high: 1.1, low: 0.3, tail: 0.9, look: "blade", color: col("#f6f2ff"), edge: edge[i], width: 0.2 * s, power: 1 });
      slash(kit, t, { at, way, long: 2.05 * s, start: when - 15, ms: 45, fade: 300, width: 0.13 * s, high: at.y + 0.2 + i * 0.03, look: "blade", color: col("#fff1e6"), edge: edge[i], power: 1.5 });
      kit.fields.draw("scratch", ground(at, GROUND + i * 0.004), { size: 1.95 * s, tall: 0.36, turn: -way, a: col("#0b0504"), b: col("#c99668"), alpha: mark(t, when, 1150), k: [easeOut(part(t, when - 15, when + 35), 2), 1.85 * s, 0.042 * s], seed: c.seed + i * 9 });
      flash(kit, t, when, at, "#ff7a5a", 1.3 * s, 120, 1.1);
    });
    kit.lamp({ x: at.x, y: 1, z: at.z }, col("#ffb08a"), 26 * Math.max(held(t, ONE, ONE + 8, ONE + 12, ONE + 110), held(t, TWO, TWO + 8, TWO + 12, TWO + 190)));
    wave(kit, t, TWO, at, 2 * s, { ms: 280, strength: 0.5 });
    recoil(t, c, HIT, 0.13, A);
  } } };
}

/** A pirate who should be dead: green fire creeps out of the wood before the card falls into it. */
function curse(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, HIT = 600, spot = ground(at, 0.1), GREEN = "#3ff29a", DEEP = "#08664a";
  return { land: LAND, stop: [HIT, 20], pose(t, to) { slam(t, c, to, { hit: HIT, high: 1.75, rise: 0.66, tip: 0.3, spin: -0.5, hard: 2.8 }); to.at.x += Math.sin(t / 70) * 0.07 * (1 - part(t, 380, HIT)); }, show: { length: 2900, cues: [
    [200, () => souls(kit, spot, 5, { up: 1, size: 0.8 * s }, 0.95 * s, GREEN, DEEP)],
    [HIT, () => { kit.shake(0.075, 320); souls(kit, spot, 15, { out: 1.7, up: 1.5, size: 1.15 * s }, 0.6 * s, GREEN, DEEP); embers(kit, spot, 26, { out: 2.6, up: 2, size: 0.9 * s }, "#9dffc8", "#0a7a5a"); smoke(kit, spot, 9, { out: 1.5, size: 0.8 * s }, "#14302a", "#050c0b", 0.5); splinters(kit, spot, 7, { out: 2, up: 2.4, size: 0.8 }, "#4a4636"); }],
    [HIT + 420, () => souls(kit, spot, 5, { up: 0.9, size: 0.7 * s }, 0.8 * s, GREEN, DEEP)],
  ], draw(t) {
    if (t < HIT) shade(kit, at, 1.7 * (1 - part(t, 400, HIT)), c, part(t, 60, 260) * 0.5);
    const lit = held(t, 140, 420, HIT + 900, HIT + 1700);
    kit.fields.draw("rim", ground(at, GROUND + 0.01), { size: 2.3 * s, a: col(GREEN), b: col("#12806a"), power: 0.9, alpha: lit * 0.9, k: [(0.5 + 0.45 * easeOut(part(t, 140, HIT)) + 0.25 * held(t, HIT, HIT + 60, HIT + 80, HIT + 500)) * s, 0.9], seed: c.seed });
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + t / 900 + c.seed; ribbon(kit, 18, (u, p) => { const b = a + u * 2.2, r = (1.25 - u * 0.5) * s; p.set(at.x + Math.cos(b) * r, 0.1 + u * u * 1.15, at.z + Math.sin(b) * r); }, { look: "soul", color: col("#a4ffd0"), edge: col("#0c8a62"), width: (u) => 0.16 * s * (1 - u * 0.7), alpha: held(t, 220 + i * 40, 420, HIT + 500, HIT + 1250) * 0.85, power: 0.9, seed: i * 0.23 }); }
    flash(kit, t, HIT, at, GREEN, 1.9 * s, 260, 0.9);
    kit.lamp({ x: at.x, y: 0.9, z: at.z }, col("#4dffa8"), lit * 9 + 26 * held(t, HIT, HIT + 20, HIT + 60, HIT + 420));
    kit.dim(held(t, 160, 460, HIT + 200, HIT + 700) * 0.22);
    wave(kit, t, HIT, at, 2.4 * s, { ms: 380, strength: 0.6 });
    kit.fields.draw("scorch", ground(at), { size: 1.7 * s, a: col("#020706"), b: col("#0e2a22"), alpha: mark(t, HIT, 1100, 700) * 0.85, k: [1, 0], seed: c.seed });
    recoil(t, c, HIT, 0.14, 2);
  } } };
}

/** The Tigress burns from the outside in until a pirate is left, tears the air with her claw and comes down as one. */
export function burn(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, HIT = 1220, LANDS = ENTRY_MS.burn, done = BURN.wait + BURN.ms, CLAW = done - 30, spot = ground(at, 0.1), high = 1.25;
  const rim = (t: number) => 1 - part(t, BURN.wait, done) * 0.86;
  return { land: LANDS, stop: [HIT, 30], pose(t, to) {
    const come = smooth(part(t, 0, 330)), down = easeIn(part(t, 1090, HIT), 3), roar = held(t, CLAW, CLAW + 50, CLAW + 70, CLAW + 220);
    to.at.lerpVectors(c.from, at, come);
    to.at.y = mix(c.from.y, at.y + high + 0.4 * part(t, 960, 1090), come) * (1 - down) + at.y * down + Math.sin(t / 130) * 0.035 * (1 - down);
    lean(to.turn, X, (0.18 - roar * 0.35) * come * (1 - down)); lean(to.turn, Z, Math.sin(t / 105) * 0.045 * come * (1 - down));
    to.size = 1 + (0.16 + roar * 0.12) * come * (1 - down);
  }, show: { length: 3200, cues: [
    ...Array.from({ length: 13 }, (_, i): [number, () => void] => [BURN.wait + i * 46, () => {
      // Embers only leave the line that is burning right now.
      const edge = rim(BURN.wait + i * 46);
      for (let n = 0, count = kit.level.much(8, 3); n < count; n++) { const side = n % 4, k = some(-1, 1), x = (side < 2 ? k : side === 2 ? 1 : -1) * edge * c.w * 0.56, z = (side < 2 ? side ? 1 : -1 : k) * edge * c.d * 0.56; kit.send("ember", { x: at.x + x, y: at.y + high + 0.08, z: at.z + z }, { way: { x: x * 0.7 + some(-0.3, 0.3), y: some(0.3, 1.1), z: z * 0.5 - 0.35 }, life: some(0.5, 1.1), size: some(0.028, 0.06) * s, color: col("#ffc257"), fade: col("#c91f06"), power: 2, curve: "ember", drag: 1.2, rough: 0.7, fall: -0.5 }); }
      if (i % 3 === 0) smoke(kit, { x: at.x, y: high + 0.2, z: at.z }, 2, { size: 0.45 * s, out: 0.5, up: 0.7 }, "#4a3a32", "#171211", 0.25);
    }]),
    [CLAW, () => { kit.shake(0.05, 220); sparks(kit, { x: at.x, y: high, z: at.z }, 16, { to: 2.2, wide: 0.5, out: 4, up: 0.8 }, "#fff0c0", "#ff5a14"); }],
    [HIT, () => { kit.shake(0.11, 380); kit.freeze(30); embers(kit, spot, 46, { out: 3.2, up: 2.3, size: s }); sparks(kit, spot, 22, { out: 4.6, up: 2 }); splinters(kit, spot, 13, { out: 2.8, up: 3 }); dust(kit, spot, 16, { out: 2.3, size: 1.05 }); smoke(kit, spot, 7, { out: 1.6, size: 0.9 }, "#4b3a30", "#191413", 0.42); }],
  ], draw(t) {
    const hover = { x: at.x, y: at.y + high + 0.1, z: at.z }, fire = held(t, BURN.wait, BURN.wait + 120, done - 80, done + 120), edge = rim(t);
    if (t < HIT) shade(kit, at, 1.3 * (1 - part(t, 1090, HIT)), c, part(t, 60, 300) * 0.55);
    // Tongues of fire stand on the burning line.
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.3, x = Math.max(-1, Math.min(1, Math.cos(a) * 1.35)) * edge * c.w * 0.55, z = Math.max(-1, Math.min(1, Math.sin(a) * 1.35)) * edge * c.d * 0.55; ribbon(kit, 8, (u, p) => { p.set(hover.x + x * (1 + u * 0.12) + Math.sin(t / 60 + i + u * 3) * 0.05 * u, hover.y + u * 0.25, hover.z + z * (1 + u * 0.12) - u * 0.34 * s); }, { look: "flame", color: col("#ffb13c"), edge: col("#d32a06"), width: (u) => 0.15 * s * (1 - u * 0.8), alpha: fire * 0.85, power: 1.5, seed: i * 0.17 }); }
    kit.lamp({ x: at.x, y: 1.9, z: at.z }, col("#ff8a3a"), fire * 20 * (0.85 + 0.15 * Math.sin(t / 31)) + 48 * held(t, HIT, HIT + 10, HIT + 30, HIT + 320));
    kit.bend.haze(hover, 1.2 * s, fire * 0.9);
    const torn = easeOut(part(t, CLAW, CLAW + 110), 2);
    kit.fields.draw("clawheat", { ...hover, y: hover.y + 0.25 }, { size: 1.75 * s, a: col("#fff0cc"), b: col("#ff4a10"), power: 1.5, alpha: held(t, CLAW, CLAW + 15, CLAW + 130, CLAW + 330), k: [torn, 1], over: true });
    kit.fields.draw("sigil", ground(at, GROUND + 0.01), { size: 2.1 * s, a: col("#ffe3a0"), b: col("#ff6a1a"), power: 0.9, alpha: held(t, done - 60, done + 120, HIT + 260, HIT + 900) * 0.85, k: [part(t, done - 60, HIT - 20), 2, 0, held(t, HIT, HIT + 20, HIT + 60, HIT + 360)], seed: 3 });
    flash(kit, t, HIT, at, "#ff7a2a", 2.3 * s, 230, 1.4);
    wave(kit, t, HIT, at, 2.9 * s, { ms: 380, strength: 0.9 });
    kit.fields.draw("crack", ground(at), { size: 2.3 * s, a: col("#080302"), b: col("#b87c48"), alpha: mark(t, HIT, 1100, 600), k: [easeOut(part(t, HIT, HIT + 110), 2), 0.9, 1.75 * s, 1], seed: c.seed });
    recoil(t, c, HIT, 0.17, 1);
  } } };
}
