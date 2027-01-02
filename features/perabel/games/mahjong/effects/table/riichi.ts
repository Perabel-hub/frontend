import * as THREE from "three";
import { between, burst, chance, col, cues, dust, flash, goldLeaf, held, inkDrop, mix, out, part, smooth, TAU, v3, type Kit } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";
import { carry, handOf, lint } from "@/features/perabel/games/mahjong/effects/table/hand-work";
import { FELT, flat, spot, turned, type MakeShow } from "@/features/perabel/games/mahjong/effects/table/table-kit";
import { BEATS, TIMES } from "@/features/perabel/games/mahjong/timeline";

const line = (from: THREE.Vector3, to: THREE.Vector3, steps = 16) => Array.from({ length: steps }, (_, i) => from.clone().lerp(to, i / (steps - 1)));
/** Glowing ash that rises from a place. */
export function embers({ sparks, much }: Kit, at: THREE.Vector3, count: number, wide: number, turn?: THREE.Quaternion) {
  const off = v3();
  sparks.emit(much(count), (one, i) => { off.set(between(-wide, wide), 0, between(-0.2, 0.2)); if (turn) off.applyQuaternion(turn); one.sprite = i % 4 ? "ember" : "ash"; one.x = at.x + off.x; one.y = between(0.05, 0.3); one.z = at.z + off.z; one.vy = between(0.3, 1.1); one.vx = between(-0.2, 0.2); one.vz = between(-0.2, 0.2); one.size = between(0.025, 0.07); one.end = 0.01; one.color.set(i % 3 ? "#ff5a2a" : "#ffb057"); one.fade.set("#6a0a06"); one.power = between(1.2, 2.2); one.life = between(0.8, 1.9); one.air = between(0.06, 0.2); one.twinkle = between(5, 14); });
}

/** A light that runs both ways along the edge of the table, from the one who has declared round to the seat across. */
function edge(seat: number, u: number, way: number) { const HALF = 4.55, along = u * HALF * 4; const at = along < HALF ? spot(seat, along * way, HALF, 0.07) : along < HALF * 3 ? spot(seat, HALF * way, HALF - (along - HALF), 0.07) : spot(seat, (HALF - (along - HALF * 3)) * way, -HALF, 0.07); return at; }
/** The declaration: the table grows quiet, the tile is laid down sideways with some weight, red light runs along the edge, and two signs are written. */
export const riichi: MakeShow<Extract<TableEvent, { type: "riichi" }>> = (kit, { seat, tile, double }) => {
  const { land: LAND, edge: EDGE, word: WORD, hit: HIT } = BEATS.riichi, LONG = TIMES.riichi / 1000, id = `tile-${tile}`, start = handOf(seat, 0.6), rest = () => kit.goal(id, spot(seat, 0, 2)).setY(FELT + 0.02), word = v3(0, 1.25, -0.1), text = double ? "両立直" : "立直", high = double ? 1.9 : 2.25;
  const run = cues([
    [LAND, () => { kit.hit(0.045); lint(kit, rest(), 1.6); }],
    [WORD + 0.1, () => burst(kit, word, 18, [0.3, 1.4], (one, i) => { inkDrop(one, i, 0.1, i % 3 ? "#0a0506" : "#7a1510"); one.gravity = 2.4; }, { turn: kit.facing, flat: 0.8 })],
    [HIT, () => { kit.hit(0.06); burst(kit, word, 34, [0.5, 2.8], (one, i) => { goldLeaf(one, i, 0.055); one.power = 1; one.gravity = between(0.8, 2); }, { turn: kit.facing, flat: 0.6 }); embers(kit, spot(seat, 0, 4.1), 22, 3.6, turned(seat)); }],
  ]);
  return { length: LONG, kind: "big", draw(t) {
    run(t); const blow = flash(t, HIT, 0.5), red = flash(t, LAND, 0.6), quiet = held(t, 0, 0.45, LONG - 0.7, LONG);
    kit.dark(quiet * (double ? 0.56 : 0.46), rest().lerp(v3(), smooth(part(t, LAND, WORD))), mix(2.2, 4.4, smooth(part(t, LAND, WORD + 0.2))), "#0a0406");
    carry(kit, id, t, start, seat, { land: LAND, high: 0.7, lean: 1.25, twist: -0.5, hard: 1.35 });
    if (t > LAND) { kit.sheets.draw("glow", rest(), { size: 1.15, color: col("#c8301c"), alpha: red * 0.55 }); kit.lamp(rest().setY(1.3), "#ff5a3a", red * 4); kit.wave(rest(), out(part(t, LAND, LAND + 0.5)) * 2, (1 - part(t, LAND, LAND + 0.5)) * 0.025); }
    const u = smooth(part(t, EDGE, EDGE + 1.0)), left = 1 - smooth(part(t, EDGE + 0.85, EDGE + 1.5));
    if (u > 0 && left > 0) for (const way of [1, -1]) for (const [w, tone, a] of [[0.3, "#d92a14", 0.55], [0.07, "#ff7a50", 0.5]] as const) kit.strips.draw(Array.from({ length: 34 }, (_, i) => edge(seat, mix(Math.max(0, u - 0.42), u, i / 33), way)), { look: "comet", color: col(tone), width: w, alpha: left * a, power: 1 });
    kit.sheets.draw("spill", word, { size: 4.2, tall: 2, turn: kit.facing, color: col("#8a1008"), alpha: held(t, WORD, WORD + 0.3, LONG - 0.7, LONG - 0.1) * 0.34, more: [0, 0, 0.4], over: true });
    kit.brush.draw(text, "red", { at: word, high: high * (1 + blow * 0.035), turn: kit.facing, lean: -0.05, shown: part(t, WORD, HIT), gone: smooth(part(t, LONG - 0.6, LONG - 0.05)), sweep: part(t, HIT + 0.05, HIT + 0.65), glow: 0.2 + blow * 0.45 });
  } };
};

/** The stick slides to the middle and its red dot lights up. Only shown once the riichi counts. */
export const stick: MakeShow<{ seat: number }> = (kit, { seat }) => {
  const LAND = BEATS.stick, rest = spot(seat, 0, 0.78, FELT + 0.06), run = cues([[LAND, () => { burst(kit, rest, 22, [0.4, 2], (one, i) => dust(one, i % 2 ? "#ff6a4a" : "#ffe6b0", "#7a1408", 0.035), { flat: 0.9, turn: flat() }); }]]);
  return { length: 1.3, draw(t) {
    run(t); const u = out(part(t, 0, LAND), 2.4), slide = spot(seat, 0, 3.3, 0).multiplyScalar(1 - u); slide.y = Math.sin(Math.PI * part(t, LAND, LAND + 0.1)) * 0.06;
    kit.move(`stick-${seat}`, slide, turned(0, (1 - u) * 0.5)); const on = flash(t, LAND, 0.45);
    if (t < LAND) kit.strips.draw(line(rest.clone().add(spot(seat, 0, 1, 0).multiplyScalar((1 - u) * 3.3 + 1.1 * (1 - u))), rest.clone().add(slide)), { look: "comet", color: col("#ffe0b0"), width: 0.13, alpha: 0.8 });
    else { kit.sheets.draw("ring", rest, { size: 0.2 + out(part(t, LAND, LAND + 0.5)) * 1.5, color: col("#ffcf8a"), alpha: 1 - part(t, LAND, LAND + 0.5), power: 1.3, more: [0.86, 0.06, 0.1] }); kit.sheets.draw("glow", rest, { size: 0.42, color: col("#ff2a18"), alpha: on * 1.2, power: 2, over: true }); kit.sheets.draw("flare", rest, { size: 1.4, turn: kit.facing, color: col("#ff8a6a"), alpha: on, over: true }); }
  } };
};

/** An indicator is turned over: it rises, shows its edge with a glint of gold, and lies with its face up. */
export const dora: MakeShow<{ index: number; late?: number }> = (kit, { index, late = 0 }) => {
  const EDGE = late + 0.32, LAND = late + BEATS.dora, id = `dora-${index}`, at = kit.goal(id, v3(0, FELT, 0)), first = kit.place("dora-0", at).setY(FELT + 0.1);
  const run = cues([[EDGE, () => kit.sparks.emit(kit.much(34), (one, i) => { const a = i / 34 * TAU; goldLeaf(one, i, 0.045); one.x = at.x + Math.cos(a) * 0.34; one.y = 0.3; one.z = at.z + Math.sin(a) * 0.34; one.tx = at.x; one.ty = 1.9; one.tz = at.z; one.pull = 0.9; one.swirl = between(0.5, 1); one.gravity = 0; one.life = between(0.5, 0.95); })], [LAND, () => burst(kit, at.clone().setY(0.06), 16, [0.4, 1.8], (one, i) => dust(one, i % 2 ? "#ffe2a0" : "#ffb648", "#7a4a10", 0.03), { flat: 0.9, turn: flat() })]]);
  return { length: late + TIMES.dora / 1000 + 0.15, draw(t) {
    run(t); const u = smooth(part(t, late, LAND)), on = flash(t, EDGE, 0.24), angle = (1 - u) * Math.PI, set = part(t, LAND, LAND + 0.12);
    kit.move(id, v3(0, Math.sin(Math.PI * u) * 0.85 + Math.sin(Math.PI * set) * 0.05, 0), new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), -angle));
    const up = at.clone().setY(0.3 + Math.sin(Math.PI * u) * 0.85);
    kit.sheets.draw("flare", up, { size: 1.6, turn: kit.facing, color: col("#ffe0a0"), alpha: on * 0.45, power: 1.1, over: true }); kit.lamp(up.clone().setY(1.8), "#ffc860", on * 6);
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
export { line };
