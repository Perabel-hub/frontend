import * as THREE from "three";
import { between, bolt, burst, chance, col, cues, dust, flash, goldLeaf, held, inkDrop, into, mix, out, part, smooth, smoky, spring, TAU, trail, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { FELT, flat, spot, TILE, type MakeShow, type TableKit } from "@/features/perabel/games/mahjong/effects/table/table-kit";
import type { TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";

type Call = Extract<TableEvent, { type: "call" }>;
/** Where the tiles of a call lie, and the middle between them. */
function group({ place }: TableKit, { seat, tiles }: Call) { const at = () => tiles.map((tile, i) => place(`tile-${tile}`, spot(seat, 3.4 + i * 0.5, 4))); return { at, middle: () => at().reduce((sum, one) => sum.add(one), v3()).divideScalar(tiles.length).setY(TILE) }; }
/** The word stands before the seat that called, a little to the middle of the table. */
const wordAt = (seat: number, y = 1.1) => spot(seat, seat % 2 ? 0 : 0.6, seat % 2 ? 2.7 : 2.3, y);

/** Wind from the tile to its new place: a ribbon of teal, bamboo leaves, and the three tiles click together. */
export const chi: MakeShow<Call> = (kit, told) => {
  const tiles = group(kit, told), home = tiles.middle(), start = kit.place(`tile-${told.tile}`, spot(told.from, 0, 2.2)), high = v3(), side = start.clone().sub(home).normalize(), word = wordAt(told.seat);
  const path = (n: number) => (t: number, to: THREE.Vector3) => { const u = smooth(part(t, n * 0.03, 0.3 + n * 0.03)); to.lerpVectors(start, home, u); to.y += Math.sin(Math.PI * u) * (0.9 + n * 0.25); const swing = Math.sin(u * 7 + n * 2.1) * 0.34 * Math.sin(Math.PI * u); to.x += -side.z * swing; to.z += side.x * swing; return to; };
  const run = cues([
    [0, () => kit.sparks.emit(kit.much(34), (one, i) => { const u = chance(i, 1), from = path(i % 3)(u * 0.3, high); one.sprite = i % 4 ? "blade" : "leaf"; one.x = from.x + between(-0.2, 0.2); one.y = from.y + between(-0.1, 0.3); one.z = from.z + between(-0.2, 0.2); one.wait = u * 0.24; one.vx = (home.x - start.x) * between(0.6, 1.6) + between(-0.9, 0.9); one.vz = (home.z - start.z) * between(0.6, 1.6) + between(-0.9, 0.9); one.vy = between(0.4, 1.6); one.size = between(0.06, 0.15); one.color.set(["#5fd6ae", "#2e9a70", "#a8f0c8"][i % 3]); one.fade.set("#15604a"); one.life = between(0.5, 1.1); one.drag = 2.6; one.gravity = 1.6; one.air = 0.2; one.tumble = between(4, 9); one.angle = between(0, 6); one.spin = between(-4, 4); })],
    ...[0, 1, 2].map((i): [number, () => void] => [0.2 + i * 0.065, () => { const at = tiles.at()[i]; burst(kit, at.clone().setY(FELT + 0.03), 9, [0.5, 1.8], (one, n) => dust(one, n % 2 ? "#9ff5da" : "#4bd0b0", "#0d5c4c", 0.035), { flat: 0.8, turn: flat() }); }]),
  ]);
  return { length: 0.95, kind: "call", draw(t) {
    run(t); kit.dark(held(t, 0, 0.1, 0.35, 0.7) * 0.28, home, 2.4, "#02100e");
    for (let n = 0; n < 3; n++) trail(kit, n, path(n), Math.min(t, 0.4), 0.2, { color: ["#3fe0b8", "#a5ffe6", "#1d9c80"][n], width: [0.17, 0.06, 0.12][n], look: "ribbon", alpha: 1 - part(t, 0.3, 0.52), power: 1.3, steps: 22 });
    tiles.at().forEach((at, i) => { const u = part(t, 0.1 + i * 0.065, 0.24 + i * 0.065); kit.move(`tile-${told.tiles[i]}`, v3(0, (1 - out(u)) * 0.34 + Math.sin(Math.PI * part(t, 0.24 + i * 0.065, 0.36 + i * 0.065)) * 0.04, 0)); kit.sheets.draw("glow", at.setY(TILE + 0.02), { size: 0.5, color: col("#7ff5d6"), alpha: flash(t, 0.2 + i * 0.065, 0.2) * 0.5 }); });
    kit.brush.draw(kit.cue().words.chi, "teal", { at: word, high: 1.5, turn: kit.facing, lean: -0.06, shown: part(t, 0.06, 0.34), gone: smooth(part(t, 0.55, 0.9)), sweep: part(t, 0.3, 0.6) });
  } };
};

/** Three tiles are slammed down at once: an orange burst pressed flat, a seal, shards of gold and ink. */
export const pon: MakeShow<Call> = (kit, told) => {
  const HIT = 0.17, tiles = group(kit, told), home = tiles.middle(), word = wordAt(told.seat), ground = home.clone().setY(FELT + 0.03);
  const run = cues([[HIT, () => {
    kit.hit(0.11); kit.stop(0.045);
    burst(kit, ground, 46, [1.5, 6.5], (one, i) => { goldLeaf(one, i, 0.07); one.sprite = i % 3 ? "shard" : "foil"; one.vy = between(0.8, 3.4); one.gravity = 7; one.life = between(0.35, 0.8); one.color.set(i % 2 ? "#ffb04a" : "#ff7a24"); }, { flat: 0.9, turn: flat() });
    burst(kit, ground, 26, [1, 4.2], (one, i) => { inkDrop(one, i, 0.13); one.vy = between(0.4, 2.4); one.gravity = 6; }, { flat: 0.9, turn: flat() });
    burst(kit, ground, 12, [0.6, 2], (one) => smoky(one, 0.5, "#8c5a34", 0.16), { flat: 0.95, turn: flat() });
  }]]);
  return { length: 1.05, kind: "call", draw(t) {
    run(t); const s = t - HIT, on = flash(t, HIT, 0.28);
    kit.dark(held(t, 0, 0.12, 0.4, 0.8) * 0.34, home, 2.2, "#140602");
    for (const tile of told.tiles) kit.move(`tile-${tile}`, v3(0, s < 0 ? (1 - into(part(t, 0.02, HIT), 2.4)) * 1.05 : Math.sin(Math.PI * part(s, 0, 0.13)) * 0.1 + Math.sin(Math.PI * part(s, 0.13, 0.22)) * 0.03, 0));
    kit.lamp(home.clone().setY(1.2), "#ff8a2c", on * 26);
    if (s >= 0) {
      const u = part(s, 0, 0.5); kit.wave(home, 0.3 + out(u) * 3, (1 - u) * 0.05); kit.split(on * 0.006);
      for (const [size, n] of [[3.1, 0], [2, 1]] as const) kit.sheets.draw("ring", ground, { size: 0.4 + out(part(s, n * 0.06, 0.45 + n * 0.1)) * size, color: col(n ? "#ffd08a" : "#ff7a1e"), alpha: (1 - part(s, 0.05, 0.5)) * 0.9, power: 1.6, more: [0.8, 0.16, 0.3 + n] });
      kit.sheets.draw("rays", home, { size: 1.9, turn: kit.facing, color: col("#ff9a3c"), alpha: on * 0.9, power: 1.7, more: [9, 0.4, chance(told.tiles[0]), 0.1], over: true });
      kit.sheets.draw("glow", home, { size: 1.5, color: col("#ffb35c"), alpha: on * 0.9, power: 1.3 });
    }
    const set = part(s, -0.02, 0.12); kit.brush.draw(kit.cue().words.pon, "orange", { at: word, high: 1.65 * (2 - spring(set, 2)), turn: kit.facing, lean: 0.07, shown: set > 0 ? 2 : 0, alpha: Math.min(1, set * 3), gone: smooth(part(t, 0.62, 1)), glow: 0.5 + on, sweep: part(t, 0.3, 0.6) });
  } };
};

/** A quad that took a tile: lightning strikes it from above and runs from tile to tile. */
export const kan: MakeShow<Call> = (kit, told) => {
  const HIT = 0.2, tiles = group(kit, told), home = tiles.middle(), word = wordAt(told.seat), sky = home.clone().add(v3(-home.x * 0.5, 5.4, -home.z * 0.4 - 1)), ground = home.clone().setY(FELT + 0.03);
  const run = cues([[HIT, () => {
    kit.hit(0.16); kit.stop(0.05);
    burst(kit, ground, 70, [1.5, 7.5], (one, i) => { dust(one, i % 3 ? "#ffd65c" : "#fff7d8", "#b86a10", 0.05); one.sprite = i % 3 ? "streak" : "glint"; one.stretch = 0.05; one.vy = between(0.6, 4); one.gravity = 6; one.life = between(0.25, 0.7); }, { flat: 0.85, turn: flat() });
    burst(kit, ground, 20, [0.5, 2.4], (one) => smoky(one, 0.55, "#6a5030", 0.2), { flat: 0.95, turn: flat() });
  }], [0.38, () => burst(kit, home, 24, [0.5, 3], (one, i) => goldLeaf(one, i, 0.07))]]);
  return { length: 1.2, kind: "call", draw(t) {
    run(t); const s = t - HIT, on = flash(t, HIT, 0.34), at = tiles.at().map((one) => one.setY(TILE + 0.08)), seed = Math.floor(t * 24) + 3;
    kit.dark(held(t, 0, 0.14, 0.5, 0.95) * 0.48, home, 2.3, "#04060e");
    for (const [i, tile] of told.tiles.entries()) kit.move(`tile-${tile}`, v3(0, s < 0 ? (1 - into(part(t, 0.02, HIT), 2)) * 0.7 : Math.abs(Math.sin(s * 30 + i)) * 0.09 * Math.exp(-s * 9), 0));
    for (let i = 1; i < at.length; i++) bolt(kit, at[i - 1], at[i], { color: "#ffd44a", width: 0.05, rough: 0.5, alpha: held(t, 0.06, 0.12, 0.45, 0.75) * (chance(seed, i) > 0.25 ? 1 : 0.3), seed: seed + i * 5, branches: 1 });
    if (s >= 0) {
      const u = part(s, 0, 0.55);
      for (let i = 0; i < 2; i++) bolt(kit, sky.clone().add(v3(i * 1.3 - 0.4, 0, i * 0.6)), at[i * (at.length - 1)], { color: i ? "#ffb72e" : "#fff0b0", width: i ? 0.08 : 0.15, rough: 0.13, alpha: flash(t, HIT + i * 0.09, 0.3), seed: seed + i * 11, branches: 4 });
      kit.wave(home, 0.3 + out(u) * 3.6, (1 - u) * 0.07); kit.split(on * 0.008); kit.lamp(home.clone().setY(1.6), "#ffd470", on * 48);
      kit.sheets.draw("ring", ground, { size: 0.4 + out(u) * 3.8, color: col("#ffc83c"), alpha: (1 - u) * 0.9, power: 1.8, more: [0.8, 0.12, 0.7] });
      kit.sheets.draw("cross", home, { size: 2.3, turn: kit.facing, color: col("#ffe28a"), alpha: on, power: 1.5, over: true });
      kit.sheets.draw("embers", ground, { size: 1.7, color: col("#ff9a2a"), alpha: held(s, 0, 0.05, 0.3, 0.9) * 0.9, more: [0, 0, chance(told.tiles[0])] });
    }
    const set = part(s, 0, 0.14); kit.brush.draw(kit.cue().words.kan, "gold", { at: word, high: 1.8 * (1.7 - 0.7 * out(set)), turn: kit.facing, shown: set > 0 ? 2 : 0, alpha: Math.min(1, set * 3), gone: smooth(part(t, 0.78, 1.15)), glow: 0.5 + on * 1.3, sweep: part(t, 0.35, 0.75) });
  } };
};

/** A quad that stays closed: a seal is drawn round it, its outer tiles turn over, and black smoke and signs are drawn into it. */
export const ankan: MakeShow<Call> = (kit, told) => {
  const SEAL = 0.46, tiles = group(kit, told), home = tiles.middle(), word = wordAt(told.seat), ground = home.clone().setY(FELT + 0.03);
  const run = cues([[0, () => {
    kit.sparks.emit(kit.much(70), (one, i) => { const a = chance(i, 2) * TAU, far = between(1.4, 2.8); one.sprite = (["one", "east", "south", "west", "north", "green", "red", "mote"] as const)[i % 8]; one.x = home.x + Math.cos(a) * far; one.y = between(0.1, 1.9); one.z = home.z + Math.sin(a) * far; one.tx = home.x; one.ty = TILE; one.tz = home.z; one.pull = 1; one.swirl = between(0.3, 0.9); one.size = i % 8 === 7 ? 0.04 : between(0.1, 0.2); one.end = 0.03; one.color.set(i % 2 ? "#ffcf6a" : "#d8932e"); one.power = 1.5; one.wait = between(0, 0.14); one.life = SEAL - one.wait - between(0, 0.08); });
    burst(kit, ground, 26, [0.3, 1.5], (one) => { smoky(one, 0.7, "#08070c", 0.5); one.vy = between(0.2, 0.9); }, { flat: 0.9, turn: flat() });
  }], [SEAL, () => { kit.hit(0.08); burst(kit, ground, 36, [0.8, 4], (one, i) => { goldLeaf(one, i, 0.07); one.vy = between(0.5, 2.5); }, { flat: 0.85, turn: flat() }); burst(kit, ground, 16, [0.3, 1.2], (one) => { smoky(one, 0.6, "#0b0910", 0.5); one.vy = between(0.6, 1.5); }, { flat: 0.6, turn: flat() }); }]]);
  return { length: 1.2, kind: "call", draw(t) {
    run(t); const on = flash(t, SEAL, 0.3), shown = part(t, 0, SEAL - 0.06), left = 1 - smooth(part(t, 0.72, 1.1)), grow = 1 - 0.22 * out(part(t, SEAL - 0.05, SEAL + 0.08));
    kit.dark(held(t, 0, 0.18, 0.55, 1) * 0.55, home, 1.9, "#05030a");
    told.tiles.forEach((tile, i) => { const outer = i === 0 || i === told.tiles.length - 1, u = smooth(part(t, 0.16 + (i && 0.08), SEAL - 0.06)), turn = outer ? turnOver(told.seat, (1 - u) * Math.PI) : undefined; kit.move(`tile-${tile}`, v3(0, Math.sin(Math.PI * u) * (outer ? 0.62 : 0.14), 0), turn); });
    kit.sheets.draw("polygon", ground, { size: 1.75 * grow, turn: flat(0, t * 0.9), color: col("#ffbe4a"), alpha: left, power: 1.1 + on, more: [8, shown, 0.1 + on * 0.5] });
    kit.sheets.draw("polygon", ground, { size: 1.3 * grow, turn: flat(0, -t * 1.3), color: col("#c77f22"), alpha: left * 0.8, more: [4, shown, 0] });
    kit.sheets.draw("orbit", ground, { size: 2 * grow, color: col("#ffd98a"), alpha: left * part(t, 0.1, 0.4), more: [24, 1, t * 3] });
    kit.sheets.draw("glow", ground, { size: 1.9, color: col("#ffb648"), alpha: on * 0.9 }); kit.lamp(home.clone().setY(1.4), "#ffb648", on * 30); if (t > SEAL) kit.wave(home, out(part(t, SEAL, SEAL + 0.5)) * 2.6, (1 - part(t, SEAL, SEAL + 0.5)) * 0.04);
    kit.brush.draw(kit.cue().words.kan, "gold", { at: word, high: 1.7, turn: kit.facing, shown: part(t, 0.2, SEAL), gone: smooth(part(t, 0.78, 1.15)), glow: 0.4 + on, sweep: part(t, 0.5, 0.9) });
  } };
};
function turnOver(seat: number, angle: number) { const way = spot(seat, 0, 1, 0).normalize(), half = Math.sin(angle / 2); return new THREE.Quaternion(way.x * half, 0, way.z * half, Math.cos(angle / 2)); }

/** The fourth tile comes down on a triplet: a breath of silence, and then a blow that makes the others jump. */
export const kakan: MakeShow<Call> = (kit, told) => {
  const HIT = 0.3, tiles = group(kit, told), home = tiles.middle(), word = wordAt(told.seat), fourth = told.tile, ground = kit.place(`tile-${fourth}`, home).setY(FELT + 0.03);
  const run = cues([[0, () => kit.sparks.emit(kit.much(36), (one, i) => { const a = chance(i, 4) * TAU; one.x = ground.x + Math.cos(a) * 1.5; one.y = between(0.3, 2); one.z = ground.z + Math.sin(a) * 1.5; one.tx = ground.x; one.ty = 1.3; one.tz = ground.z; one.pull = 1; one.swirl = 0.4; one.size = 0.05; one.end = 0.01; one.color.set("#ff9a4a"); one.power = 2; one.life = between(0.16, 0.27); })], [HIT, () => {
    kit.hit(0.19); kit.stop(0.05);
    burst(kit, ground, 80, [2, 9], (one, i) => { dust(one, i % 3 ? "#ff8a3a" : "#ffe2a8", "#7a1c08", 0.055); one.sprite = i % 2 ? "shard" : "streak"; one.stretch = 0.04; one.vy = between(0.4, 3.6); one.gravity = 7; one.life = between(0.3, 0.75); }, { flat: 0.9, turn: flat() });
    burst(kit, ground, 22, [1, 3.4], (one) => smoky(one, 0.6, "#5a4636", 0.24), { flat: 0.97, turn: flat() });
  }]]);
  return { length: 1.15, kind: "call", draw(t) {
    run(t); const s = t - HIT, on = flash(t, HIT, 0.26), fall = into(part(t, 0.17, HIT), 2.6);
    kit.dark(held(t, 0, 0.16, 0.42, 0.95) * 0.52, ground, 2, "#0a0402");
    told.tiles.forEach((tile, i) => kit.move(`tile-${tile}`, tile === fourth ? v3(0, s < 0 ? mix(1.5, 0, fall) : 0, 0) : v3(0, s > 0 ? Math.abs(Math.sin(s * 26 + i * 0.8)) * 0.17 * Math.exp(-s * 8) : 0, 0)));
    if (s < 0) kit.sheets.draw("shade", ground, { size: mix(0.9, 0.45, fall), color: col("#000"), alpha: 0.3 + fall * 0.5, dark: true, more: [0.4] });
    else {
      const u = part(s, 0, 0.5); kit.wave(ground, 0.2 + out(u) * 4.2, (1 - u) * 0.1); kit.split(on * 0.012); kit.lamp(ground.clone().setY(1.3), "#ff7a2c", on * 50);
      for (let i = 0; i < 3; i++) kit.sheets.draw("ring", ground, { size: 0.3 + out(part(s, i * 0.07, 0.4 + i * 0.1)) * (4.2 - i), color: col(["#ff5a1e", "#ffb45a", "#fff0cc"][i]), alpha: 1 - part(s, i * 0.07, 0.45 + i * 0.08), power: 1.6, more: [0.8, 0.14, i * 0.31] });
      kit.sheets.draw("embers", ground, { size: 2.1, color: col("#ff5a1a"), alpha: held(s, 0, 0.04, 0.3, 0.8), more: [0, 0, 0.4] });
    }
    const set = part(s, 0, 0.12); kit.brush.draw(kit.cue().words.kan, "red", { at: word, high: 1.8 * (2 - spring(set, 2.2)), turn: kit.facing, lean: -0.05, shown: set > 0 ? 2 : 0, alpha: Math.min(1, set * 3), gone: smooth(part(t, 0.76, 1.1)), glow: 0.5 + on * 1.4, sweep: part(t, 0.4, 0.75) });
  } };
};
export const CALLS = { chi, pon, kan, ankan, kakan };
