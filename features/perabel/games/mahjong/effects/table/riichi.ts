import * as THREE from "three";
import { between, burst, chance, col, cues, dust, flash, goldLeaf, held, inkDrop, into, mix, out, part, smooth, smoky, spring, TAU, v3, type Kit } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";
import { FELT, flat, spot, TILE, turned, type MakeShow } from "@/features/perabel/games/mahjong/effects/table/table-kit";

const line = (from: THREE.Vector3, to: THREE.Vector3, steps = 16) => Array.from({ length: steps }, (_, i) => from.clone().lerp(to, i / (steps - 1)));
/** Glowing ash that rises from a place. */
export function embers({ sparks, much }: Kit, at: THREE.Vector3, count: number, wide: number, turn?: THREE.Quaternion) {
  const off = v3();
  sparks.emit(much(count), (one, i) => { off.set(between(-wide, wide), 0, between(-0.2, 0.2)); if (turn) off.applyQuaternion(turn); one.sprite = i % 4 ? "ember" : "ash"; one.x = at.x + off.x; one.y = between(0.05, 0.3); one.z = at.z + off.z; one.vy = between(0.3, 1.1); one.vx = between(-0.2, 0.2); one.vz = between(-0.2, 0.2); one.size = between(0.025, 0.07); one.end = 0.01; one.color.set(i % 3 ? "#ff5a2a" : "#ffb057"); one.fade.set("#6a0a06"); one.power = between(1.2, 2.2); one.life = between(0.8, 1.9); one.air = between(0.06, 0.2); one.twinkle = between(5, 14); });
}

/** The declaration: the light goes, the tile splits the table with red light, and two signs are written over it. */
export const riichi: MakeShow<Extract<TableEvent, { type: "riichi" }>> = (kit, { seat, tile, double }) => {
  const LAND = 0.25, WORD = 0.35, HIT = 0.64, home = spot(seat, 0, 4.1, 0.5), rest = kit.goal(`tile-${tile}`, spot(seat, 0, 2)).setY(FELT + 0.02), to = spot(seat, 0, 1).setY(0).normalize(), side = v3(-to.z, 0, to.x), word = v3(0, 1.3, -0.1), text = double ? "両立直" : "立直", high = double ? 2.1 : 2.7;
  const run = cues([
    [0, () => kit.sparks.emit(kit.much(110), (one, i) => { const a = chance(i, 3) * TAU, far = between(1.6, 4); one.sprite = i % 4 ? "ember" : "streak"; one.stretch = i % 4 ? 0 : 0.03; one.x = home.x + Math.cos(a) * far; one.y = between(0.1, 2.4); one.z = home.z + Math.sin(a) * far * 0.6; one.tx = home.x; one.ty = home.y; one.tz = home.z; one.pull = 1; one.swirl = between(0.2, 0.6); one.size = between(0.03, 0.09); one.end = 0.01; one.color.set(i % 3 ? "#ff3a20" : "#ff9a50"); one.power = 2; one.wait = between(0, 0.07); one.life = between(0.12, 0.2); })],
    [LAND, () => { kit.hit(0.09); for (const way of [1, -1]) kit.sparks.emit(kit.much(60), (one, i) => { const u = chance(i, way + 5); one.sprite = i % 3 ? "ember" : "streak"; one.stretch = 0.04; one.x = rest.x + side.x * way * u * 5; one.z = rest.z + side.z * way * u * 5; one.y = FELT + 0.05; one.wait = u * 0.1; one.vx = side.x * way * between(1, 5) + to.x * between(-1.2, 1.2); one.vz = side.z * way * between(1, 5) + to.z * between(-1.2, 1.2); one.vy = between(0.6, 3); one.gravity = 5; one.size = between(0.03, 0.08); one.end = 0.01; one.color.set(i % 2 ? "#ff3c22" : "#ffc07a"); one.power = 2; one.life = between(0.3, 0.8); one.drag = 1.6; }); }],
    ...Array.from({ length: 7 }, (_, n): [number, () => void] => [WORD + 0.03 + n * 0.038, () => burst(kit, v3(word.x + (n / 6 - 0.5) * high * (double ? 2.6 : 1.7), word.y, word.z), 6, [0.5, 2.6], (one, i) => { inkDrop(one, i, 0.13, i % 3 ? "#0a0506" : "#a81510"); one.gravity = 3; }, { turn: kit.facing, flat: 0.8 })]),
    [HIT, () => {
      kit.hit(0.2); kit.stop(0.05);
      burst(kit, word, 90, [1.4, 7], (one, i) => { goldLeaf(one, i, 0.085); one.gravity = between(1, 3); }, { turn: kit.facing, flat: 0.55 });
      burst(kit, word, 50, [1, 6], (one, i) => { inkDrop(one, i, 0.19, i % 2 ? "#0a0506" : "#b5160f"); one.gravity = 2.5; }, { turn: kit.facing, flat: 0.8 });
      embers(kit, v3(), 60, 4.4);
    }],
    ...(double ? [[0.1, () => kit.sparks.emit(kit.much(46), (one, i) => { smoky(one, 1.5, i % 2 ? "#3a0508" : "#16060a", 0.5); const a = chance(i, 8) * TAU, far = between(1, 5); one.x = Math.cos(a) * far; one.y = between(0.5, 1.6); one.z = Math.sin(a) * far * 0.8; one.vx = -Math.sin(a) * 1.4; one.vz = Math.cos(a) * 1.4; one.life = between(0.9, 1.5); })] as [number, () => void]] : []),
  ]);
  return { length: 1.5, kind: "big", draw(t) {
    run(t); const s = t - LAND, blow = flash(t, HIT, 0.3), red = flash(t, LAND, 0.36);
    kit.dark(held(t, 0, 0.14, 0.95, 1.4) * (double ? 0.78 : 0.68), t < WORD ? home.clone().lerp(rest, part(t, 0.1, LAND)) : v3(), mix(2, 4.6, part(t, WORD, 0.6)), double ? "#120104" : "#0a0304");
    const gather = held(t, 0, 0.12, 0.17, 0.3);
    kit.sheets.draw("sun", home, { size: 1.1 * gather + 0.01, turn: kit.facing, color: col("#ff2a14"), alpha: gather * 0.85, more: [0.22], over: true });
    if (t < LAND + 0.02) kit.strips.draw(line(home, home.clone().lerp(rest, smooth(part(t, 0.12, LAND)))), { look: "comet", color: col("#ff4026"), width: 0.2, power: 1.7, alpha: part(t, 0.12, 0.17) });
    if (s >= 0) {
      const wide = out(part(s, 0, 0.1)) * 6.4, left = 1 - part(s, 0.16, 0.6);
      for (const way of [1, -1]) for (const [w, tone, power] of [[0.34, "#ff2410", 1.1], [0.09, "#ffd9b8", 2]] as const) kit.strips.draw(line(rest.clone().addScaledVector(side, way * wide), rest.clone().addScaledVector(side, -way * 0.1)), { look: "comet", color: col(tone), width: w * (0.4 + 0.6 * left), alpha: left, power });
      kit.sheets.draw("ring", rest, { size: 0.3 + out(part(s, 0, 0.45)) * 3.4, color: col("#ff3a1c"), alpha: 1 - part(s, 0.05, 0.5), power: 1.5, more: [0.8, 0.14, 0.2] });
      kit.sheets.draw("cross", rest.clone().setY(TILE + 0.1), { size: 1.9, turn: kit.facing, color: col("#ff8a64"), alpha: red, power: 1.1 }); kit.lamp(rest.clone().setY(1.6), "#ff3a1c", red * 14);
      kit.wave(rest, out(part(s, 0, 0.5)) * 4, (1 - part(s, 0, 0.5)) * 0.06); kit.split(red * 0.007);
    }
    if (t > WORD - 0.05) {
      const glow = held(t, WORD, 0.62, 0.95, 1.3); kit.sheets.draw("spill", word, { size: 4.6, tall: 2.4, turn: kit.facing, color: col("#c01408"), alpha: glow * 0.55 + blow * 0.3, more: [0, 0, 0.4], over: true });
      if (t > HIT) { kit.wave(word, out(part(t, HIT, HIT + 0.5)) * 5, (1 - part(t, HIT, HIT + 0.5)) * 0.1); kit.sheets.draw("ring", word, { size: 0.6 + out(part(t, HIT, HIT + 0.45)) * 5, turn: kit.facing, color: col("#ffb36a"), alpha: 1 - part(t, HIT, HIT + 0.45), power: 1.3, more: [0.84, 0.1, 0.6], over: true }); kit.lamp(v3(0, 2, 0), "#ff6a3a", blow * 16); }
      kit.brush.draw(text, "red", { at: word, high: high * (1 + blow * 0.09), turn: kit.facing, lean: -0.05, shown: part(t, WORD, HIT), gone: smooth(part(t, 1, 1.42)), sweep: part(t, HIT, 0.98), glow: 0.5 + blow * 1.2 });
    }
  } };
};

/** The stick slides to the middle and its red dot lights up. Only shown once the riichi counts. */
export const stick: MakeShow<{ seat: number }> = (kit, { seat }) => {
  const LAND = 0.3, rest = spot(seat, 0, 0.78, FELT + 0.06), run = cues([[LAND, () => { burst(kit, rest, 22, [0.4, 2], (one, i) => dust(one, i % 2 ? "#ff6a4a" : "#ffe6b0", "#7a1408", 0.035), { flat: 0.9, turn: flat() }); }]]);
  return { length: 0.95, draw(t) {
    run(t); const u = out(part(t, 0, LAND), 2.4), slide = spot(seat, 0, 3.3, 0).multiplyScalar(1 - u); slide.y = Math.sin(Math.PI * part(t, LAND, LAND + 0.1)) * 0.06;
    kit.move(`stick-${seat}`, slide, turned(0, (1 - u) * 0.5)); const on = flash(t, LAND, 0.45);
    if (t < LAND) kit.strips.draw(line(rest.clone().add(spot(seat, 0, 1, 0).multiplyScalar((1 - u) * 3.3 + 1.1 * (1 - u))), rest.clone().add(slide)), { look: "comet", color: col("#ffe0b0"), width: 0.13, alpha: 0.8 });
    else { kit.sheets.draw("ring", rest, { size: 0.2 + out(part(t, LAND, LAND + 0.5)) * 1.5, color: col("#ffcf8a"), alpha: 1 - part(t, LAND, LAND + 0.5), power: 1.3, more: [0.86, 0.06, 0.1] }); kit.sheets.draw("glow", rest, { size: 0.42, color: col("#ff2a18"), alpha: on * 1.2, power: 2, over: true }); kit.sheets.draw("flare", rest, { size: 1.4, turn: kit.facing, color: col("#ff8a6a"), alpha: on, over: true }); }
  } };
};

/** An indicator is turned over: it rises, shows its edge with a glint of gold, and lies with its face up. */
export const dora: MakeShow<{ index: number; late?: number }> = (kit, { index, late = 0 }) => {
  const EDGE = late + 0.2, LAND = late + 0.4, id = `dora-${index}`, at = kit.goal(id, v3(0, FELT, 0)), first = kit.place("dora-0", at).setY(FELT + 0.1);
  const run = cues([[EDGE, () => kit.sparks.emit(kit.much(34), (one, i) => { const a = i / 34 * TAU; goldLeaf(one, i, 0.045); one.x = at.x + Math.cos(a) * 0.34; one.y = 0.3; one.z = at.z + Math.sin(a) * 0.34; one.tx = at.x; one.ty = 1.9; one.tz = at.z; one.pull = 0.9; one.swirl = between(0.5, 1); one.gravity = 0; one.life = between(0.5, 0.95); })], [LAND, () => burst(kit, at.clone().setY(0.06), 16, [0.4, 1.8], (one, i) => dust(one, i % 2 ? "#ffe2a0" : "#ffb648", "#7a4a10", 0.03), { flat: 0.9, turn: flat() })]]);
  return { length: late + 1.05, draw(t) {
    run(t); const u = smooth(part(t, late, LAND)), on = flash(t, EDGE, 0.24), angle = (1 - u) * Math.PI, set = part(t, LAND, LAND + 0.12);
    kit.move(id, v3(0, Math.sin(Math.PI * u) * 0.85 + Math.sin(Math.PI * set) * 0.05, 0), new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), -angle));
    const up = at.clone().setY(0.3 + Math.sin(Math.PI * u) * 0.85);
    kit.sheets.draw("flare", up, { size: 1.6, turn: kit.facing, color: col("#ffe0a0"), alpha: on, power: 1.6, over: true }); kit.lamp(up.clone().setY(1.8), "#ffc860", on * 16);
    kit.sheets.draw("ring", at.clone().setY(FELT + 0.03), { size: 0.3 + out(part(t, LAND, LAND + 0.45)) * 1.5, color: col("#ffd27a"), alpha: t > LAND ? 1 - part(t, LAND, LAND + 0.5) : 0, more: [0.84, 0.08, 0.4] });
    // A new one is tied to those that lie there already.
    if (index && t > LAND) { const s = part(t, LAND, LAND + 0.5); kit.strips.draw(Array.from({ length: 24 }, (_, i) => { const k = i / 23 * out(s); return at.clone().lerp(first, k).setY(0.32 + Math.sin(k * 9 - t * 14) * 0.07); }), { look: "line", color: col("#ffd684"), width: 0.035, alpha: 1 - part(s, 0.5, 1), power: 1.8 }); }
  } };
};

/** What stays with somebody who has declared: a low red light before the tiles. */
export function aura(kit: Kit, seat: number, time: number, rich: boolean) {
  const at = spot(seat, 0, 3.62, FELT + 0.01), breath = 0.8 + 0.2 * Math.sin(time * 1.7 + seat);
  kit.sheets.draw("spill", at, { size: 3.5, tall: 0.75, turn: flat(seat), color: col("#e0200e"), alpha: 0.3 * breath, more: [0, 0, seat * 0.23] });
  kit.sheets.draw("embers", at, { size: 2.9, tall: 0.5, turn: flat(seat), color: col("#ff4a20"), alpha: 0.2 * breath, more: [0, 0, seat * 0.31] });
  if (rich && chance(Math.floor(time * 60), seat) > 0.93) embers(kit, at, 3, 2.8, turned(seat));
}
export { line, spring, into };
