import * as THREE from "three";
import { between, burst, chance, col, cues, dust, flash, goldLeaf, held, inkDrop, into, mix, out, part, smooth, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";
import { line } from "@/features/perabel/games/mahjong/effects/table/riichi";
import { FELT, flat, spot, TILE, turned, type MakeShow, type TableKit } from "@/features/perabel/games/mahjong/effects/table/table-kit";
import { BEATS, TIMES } from "@/features/perabel/games/mahjong/timeline";

const WINDS = ["東", "南", "西", "北"], MIXED = 30;
/** When the tiles are mixed, when the first is dealt, how long each one flies, and the gap between two of them. */
export const DEAL = { mix: 0.72, from: 1.25, fly: 0.24, gap: 0.05, lag: 0.018 };
const half = new THREE.Quaternion(), x = new THREE.Vector3(1, 0, 0);
/** The lamps over the table go on one after the other, the winds appear, the tiles are mixed and dealt. Nobody has to wait for it: the game goes on below. */
export const begin: MakeShow<Extract<TableEvent, { type: "round" }>> = (kit, { again, moved, wind }) => {
  const cue = kit.cue(), KNOCK = 0.5, word = v3(0, 1.1, -0.1), counts = [1, 2, 3].map((seat) => cue.seats[seat].count), dealer = cue.dealer;
  const mixed = Array.from({ length: MIXED }, (_, i) => ({ a: chance(i, 1) * TAU, r: 0.5 + chance(i, 2) * 1.9, pace: between(1.4, 4.6) * (chance(i, 3) > 0.3 ? 1 : -1), spin: between(-7, 7), up: chance(i, 4) * 0.1, late: chance(i, 5) * 0.12 }));
  const run = cues([
    [KNOCK, () => { kit.hit(0.06); burst(kit, word, 60, [0.6, 4], (one, i) => goldLeaf(one, i, 0.06), { turn: kit.facing, flat: 0.6 }); burst(kit, word, 30, [0.6, 3], (one, i) => { inkDrop(one, i, 0.15); one.gravity = 1.6; }, { turn: kit.facing, flat: 0.8 }); }],
    [0.1, () => kit.sparks.emit(kit.much(60), (one) => { dust(one, "#ffdf9a", "#a8702a", 0.03); one.x = between(-5, 5); one.y = between(0.4, 3); one.z = between(-4.6, 4.6); one.vy = between(-0.25, 0.05); one.wait = between(0, 0.9); one.life = between(1, 2.2); one.power = 1.1; })],
  ]);
  return { length: 2.5, kind: "big", draw(t) {
    run(t);
    // Lamps: the table is dark at first and gets its light from the dealer's side round to the last seat.
    kit.dark((1 - smooth(part(t, 0.1, 0.85))) * 0.8, undefined, undefined, "#03070a");
    for (let n = 0; n < 4; n++) {
      const seat = (dealer + n) % 4, on = flash(t, 0.1 + n * 0.1, 0.5), at = spot(seat, 0, 2.9);
      kit.sheets.draw("spill", at, { size: 3.6, tall: 2.2, turn: flat(seat), color: col("#ffc980"), alpha: on * 0.75, more: [0, 0, n * 0.27] });
      kit.brush.draw(WINDS[n], "gold", { at: spot(seat, 0, seat % 2 ? 3.35 : 2.6, 0.7), high: 1.15, turn: kit.facing, shown: part(t, 0.12 + n * 0.1, 0.3 + n * 0.1), gone: smooth(part(t, 0.72 + n * 0.04, 1.05)), glow: 0.5 + on, sweep: part(t, 0.3 + n * 0.1, 0.66) });
    }
    kit.brush.draw(cue.words.round, "ivory", { at: word, high: 1.45, turn: kit.facing, shown: part(t, 0.3, KNOCK + 0.04), gone: smooth(part(t, 0.85, 1.2)), sweep: part(t, KNOCK, 0.95), glow: 0.4 + flash(t, KNOCK, 0.3) });
    if (wind) kit.sheets.draw("spill", v3(0, FELT + 0.01, 0), { size: 7, color: col(cue.wind ? "#ff9a4a" : "#9ac8ff"), alpha: held(t, 0.3, 0.8, 1.3, 2.2) * 0.4, more: [0, 0, 0.5] });
    if (moved !== null) { const u = smooth(part(t, 0.55, 1)), a = v3().copy(spot(moved, 0, 1.6, 0.5)), way = a.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), u * ((dealer - moved + 4) % 4) * Math.PI / 2)); kit.brush.draw("親", "gold", { at: way, high: 0.75, turn: kit.facing, shown: part(t, 0.45, 0.6) * 2, gone: smooth(part(t, 1.25, 1.6)), glow: 0.5 }); }
    if (again) kit.sheets.draw("orbit", v3(0, FELT + 0.05, 0), { size: 1.75, turn: flat(0, smooth(part(t, 0.4, 1.3)) * TAU), color: col("#ffd27a"), alpha: held(t, 0.4, 0.55, 1.1, 1.6), more: [16, 1, 0] });
    // The wall comes up out of the table while the tiles are cleared away, and gets shorter as they are dealt.
    kit.deal(part(t, DEAL.from, DEAL.from + 13 * DEAL.gap + DEAL.fly), part(t, DEAL.mix + 0.15, DEAL.from + 0.1));
    shuffle(kit, t, mixed); deal(kit, t, counts);
  } };
};
function shuffle(kit: TableKit, t: number, mixed: { a: number; r: number; pace: number; spin: number; up: number; late: number }[]) {
  if (t < DEAL.mix || t > DEAL.from + 0.3) return;
  const s = t - DEAL.mix, slow = s - 0.35 * s * s;
  mixed.forEach((one, i) => {
    const come = out(part(s, one.late, 0.16 + one.late)), away = into(part(t, DEAL.from - 0.08 + one.late * 1.4, DEAL.from + 0.1 + one.late * 1.4), 2), a = one.a + one.pace * slow + Math.sin(s * 21 + i) * 0.1, r = one.r * (0.82 + 0.25 * Math.sin(s * 15 + i * 1.7)) * (1 + (1 - come) * 1.4);
    const at = v3(Math.cos(a) * r, TILE / 2 + 0.05 + one.up + (1 - come) * 0.6 + Math.abs(Math.sin(s * 17 + i * 2.3)) * 0.07, Math.sin(a) * r * 0.85);
    kit.tiles.draw(null, { at, turn: turned(0, one.a + one.spin * slow).multiply(half.setFromAxisAngle(x, Math.PI / 2)), size: 0.42, alpha: come * (1 - away) });
  });
}
/** Every tile flies to its place, hops once and stands. The player's own ones fly out over the lower edge, where the hand is held. */
function deal(kit: TableKit, t: number, counts: number[]) {
  const sky = v3(0, 0.5, 0), at = v3();
  for (let n = 0; n < 4; n++) {
    const seat = (kit.cue().dealer + n) % 4, own = seat === 0, count = own ? 13 : counts[seat - 1];
    for (let i = 0; i < count; i++) {
      const start = DEAL.from + i * DEAL.gap + n * DEAL.lag, u = part(t, start, start + DEAL.fly), hop = Math.sin(Math.PI * part(t, start + DEAL.fly, start + DEAL.fly + 0.1)) * 0.06, rest = spot(seat, (i - (count - 1) / 2) * (own ? 0.55 : 0.4), own ? 5.9 : 4.3, 0.28), id = `hidden-${seat}-${i}`;
      if (!own) kit.move(id, v3(0, hop, 0), undefined, u < 1 ? 0.001 : 1);
      if (u <= 0 || u >= 1) { if (!own && u >= 1 && t < start + DEAL.fly + 0.12) kit.sheets.draw("shade", rest.clone().setY(FELT + 0.01), { size: 0.34, color: col("#000"), alpha: 0.3 * (1 - part(t, start + DEAL.fly, start + DEAL.fly + 0.12)), dark: true, more: [0.5] }); continue; }
      const e = out(u, 2); at.lerpVectors(sky, rest, e); at.y += Math.sin(Math.PI * e) * 0.75; const back = 1 - e;
      kit.tiles.draw(null, { at, turn: turned(seat, back * (chance(i, n) - 0.5) * 5).multiply(half.setFromAxisAngle(x, mix(-Math.PI / 2, 0.14, e))), size: 0.39 });
      if (kit.rich) kit.strips.draw(line(at.clone().lerp(sky, 0.28 * (1 - e) + 0.05), at, 6), { look: "comet", color: col("#ffe3ad"), width: 0.07, alpha: 0.3 });
    }
  }
}

/** The light goes on to the next one: it runs along the edge before the seat, and the mark in the middle turns there. */
export const turnTo: MakeShow<{ seat: number; from: number }> = (kit, { seat, from }) => {
  const way = ((seat - from + 6) % 4) - 2;
  return { length: 0.6, kind: "turn", draw(t) {
    const u = out(part(t, 0, 0.24)), angle = (from + way * u) * Math.PI / 2, left = 1 - part(t, 0.25, 0.6), ring = (a: number) => v3(Math.sin(a) * 1.42, FELT + 0.06, Math.cos(a) * 1.42);
    kit.strips.draw(Array.from({ length: 14 }, (_, i) => ring(mix(from * Math.PI / 2, angle, i / 13))), { look: "comet", color: col("#ffcf7a"), width: 0.09, alpha: left, power: 1.4 });
    if (seat === 0) { const run = part(t, 0.05, 0.5); kit.strips.draw(line(spot(0, mix(-4.4, 4.4, Math.max(0, run - 0.35)), 4.62, 0.06), spot(0, mix(-4.4, 4.4, run), 4.62, 0.06)), { look: "comet", color: col("#ffd88c"), width: 0.1, alpha: 1 - part(run, 0.75, 1), power: 1.5 }); }
  } };
};
/** What is always there: a soft edge of darkness, the light before the one whose turn it is, and the wall that runs out. */
export function still(kit: TableKit, time: number) {
  const cue = kit.cue(), { left, turn, over } = cue;
  kit.sheets.draw("room", v3(0, 0.05, 0), { size: 60, tall: 60, color: col("#020606"), alpha: 0.42, dark: true, over: true, more: [0.0475, 0.0425, 0.05] });
  for (let i = 0; i < cue.indicators.length; i++) { const at = kit.place(`dora-${i}`, v3()).setY(FELT + 0.02); kit.sheets.draw("glow", at, { size: 0.52, color: col("#e0a040"), alpha: 0.22 }); }
  // The tile that was thrown last has a quiet light around it as soon as it lies.
  if (!over && cue.last && !kit.flies(cue.last.tile)) { const at = kit.goal(`tile-${cue.last.tile}`, v3(0, -9, 0)); if (at.y > 0) { kit.sheets.draw("glow", v3(at.x, FELT + 0.015, at.z), { size: 1.02, color: col("#ffc565"), alpha: 0.62 }); kit.sheets.draw("ring", v3(at.x, FELT + 0.02, at.z), { size: 0.56, color: col("#ffe3ae"), alpha: 0.3 + 0.1 * Math.sin(time * 2.4), power: 1, more: [0.9, 0.06, 0.2] }); } }
  if (over) return false;
  if (cue.acts) { kit.sheets.draw("spill", spot(turn, 0, 1.42, FELT + 0.02), { size: 0.95, tall: 0.42, turn: flat(turn), color: col("#ffc464"), alpha: 0.5, more: [0, 0, 0.2] }); if (!turn) kit.sheets.draw("spill", spot(0, 0, 4.7, FELT + 0.01), { size: 4.8, tall: 0.5, color: col("#ffbe5c"), alpha: 0.26, more: [0, 0, 0.7] }); }
  if (left > 12) return false;
  const beat = left <= 6 ? 0.55 + 0.45 * Math.max(0, Math.sin(time * 5.2)) ** 3 : 0.6;
  kit.sheets.draw("glow", v3(0, FELT + 0.04, 0.49), { size: 1.25, tall: 0.5, color: col(left <= 6 ? "#ff5a2c" : "#ff9c3c"), alpha: 0.4 * beat });
  return left <= 6 && kit.rich;
}
/** A drawn tile slides out of the wall, is turned a little on its way, and comes to rest at the right end of the hand. */
export const draw: MakeShow<Extract<TableEvent, { type: "draw" }>> = (kit, { seat, rinshan }) => {
  const count = kit.cue().seats[seat].count, id = `hidden-${seat}-${count - 1}`, LAND = BEATS.draw, SLIDE = 0.1, { seat: side, at: wall } = kit.wall(rinshan), pulled = wall.clone().add(spot(side, 0, -0.3, 0.05));
  const way = (t: number, home: THREE.Vector3) => { const a = smooth(part(t, 0, SLIDE)), b = smooth(part(t, SLIDE * 0.7, LAND)), at = wall.clone().lerp(pulled, a).lerp(home, b); at.y += Math.sin(Math.PI * b) * 0.42; return at; };
  // The player's own tile turns its face to them on its way. Nobody else's is ever shown.
  const mine = seat ? null : kit.cue().own?.drawn ?? null;
  return { length: TIMES.draw / 1000 + 0.12, kind: "draw", draw(t) {
    if (!seat) { const u = smooth(part(t, SLIDE * 0.7, LAND + 0.02)); if (t < LAND + 0.02) kit.tiles.draw(mine, { at: way(t, v3(4.1, 0.75, 6.1)), turn: turned(0, (1 - u) * 0.35).multiply(half.setFromAxisAngle(x, mix(Math.PI / 2, mine === null ? 1.2 : -0.5, u))), size: 0.45, alpha: part(t, 0, 0.06) }); return; }
    const s = t - LAND; if (s < 0) kit.carry(id, way(t, kit.place(id, wall)), turned(0, (1 - smooth(part(t, SLIDE, LAND))) * 0.45)); else kit.move(id, v3(0, Math.abs(Math.sin(s * 26)) * 0.028 * Math.exp(-s * 15), 0));
    const at = kit.now(id); kit.sheets.draw("shade", v3(at.x, FELT + 0.012, at.z), { size: 0.45, color: col("#000"), alpha: 0.28 * (1 - part(t, LAND, LAND + 0.15)), dark: true, more: [0.5] });
  } };
};
/** Own hand ready: warm light from below, or red when it may not win from others. */
export const ready: MakeShow<{ furiten: boolean }> = (kit, { furiten }) => {
  const at = spot(0, 0, 4.75, FELT + 0.02), run = cues([[0.08, () => kit.sparks.emit(kit.much(furiten ? 14 : 44), (one) => { dust(one, furiten ? "#ff6a4a" : "#ffdb8a", furiten ? "#6a1008" : "#b0782a", 0.04); one.x = between(-4.4, 4.4); one.y = 0.1; one.z = between(4.3, 5); one.vy = between(0.4, 1.6); one.wait = between(0, 0.3); one.life = between(0.6, 1.3); })]]);
  return { length: 1.3, kind: "ready", draw(t) { run(t); const on = held(t, 0, 0.3, 0.6, 1.3); kit.sheets.draw("spill", at, { size: 5.2, tall: 1, color: col(furiten ? "#d02a14" : "#ffc25a"), alpha: on * 0.75, more: [0, 0, 0.3] }); const u = part(t, 0.05, 0.6); kit.strips.draw(line(spot(0, mix(-4.6, 4.6, Math.max(0, u - 0.4)), 4.5, 0.08), spot(0, mix(-4.6, 4.6, u), 4.5, 0.08)), { look: "comet", color: col(furiten ? "#ff6a4a" : "#ffe6ae"), width: 0.12, alpha: 1 - part(u, 0.8, 1), power: 1.5 }); } };
};
