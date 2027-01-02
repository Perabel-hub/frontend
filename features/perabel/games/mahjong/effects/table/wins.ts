import * as THREE from "three";
import { between, burst, chance, col, cues, dust, flash, goldLeaf, held, inkDrop, into, mix, out, part, smooth, smoky, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { MahjongCue } from "@/features/perabel/games/mahjong/effects/table/events";
import { embers, line } from "@/features/perabel/games/mahjong/effects/table/riichi";
import { FELT, flat, spot, TILE, turned, type MakeShow } from "@/features/perabel/games/mahjong/effects/table/table-kit";

type End = NonNullable<MahjongCue["end"]>;
/** A blow: everything looks at the thrown tile, a red cut runs through it from the winner, and the picture stands still. */
export const ron: MakeShow<End> = (kit, { seat, from, tile, again }) => {
  const CUT = 0.14, HIT = 0.25, WORD = 0.43, mark = kit.place(`tile-${tile}`, spot(from, 0, 2.2)).setY(TILE + 0.05), home = spot(seat, 0, 4.3, 0.9), way = mark.clone().sub(home).setY(0).normalize(), far = mark.clone().addScaledVector(way, 5).setY(0.9), side = v3(-way.z, 0, way.x), word = v3(0, 1.5, 0.1), text = kit.cue().words.ron;
  // Every further winner cuts from the own side, and a little higher.
  const bend = (u: number, lift = 0) => home.clone().lerp(far, u).addScaledVector(side, Math.sin(Math.PI * u) * (again % 2 ? -0.5 : 0.5)).setY(mix(0.9, TILE + 0.1, Math.sin(Math.PI * u) ** 0.6) + lift);
  const run = cues([
    [0, () => kit.sparks.emit(kit.much(60), (one, i) => { const a = chance(i, 5) * TAU, r = between(0.9, 2.4); one.sprite = "streak"; one.stretch = 0.03; one.x = mark.x + Math.cos(a) * r; one.y = between(0.2, 1.6); one.z = mark.z + Math.sin(a) * r; one.tx = mark.x; one.ty = mark.y; one.tz = mark.z; one.pull = 1; one.size = 0.05; one.end = 0.01; one.color.set("#ff6a4a"); one.power = 1.6; one.life = between(0.1, 0.18); })],
    [HIT, () => {
      kit.hit(0.26); kit.stop(0.055);
      for (const dir of [1, -1]) kit.sparks.emit(kit.much(110), (one, i) => { const u = chance(i, dir + 2), at = bend(u); one.sprite = (["streak", "shard", "ember"] as const)[i % 3]; one.stretch = i % 3 ? 0 : 0.05; one.x = at.x; one.y = at.y; one.z = at.z; const pace = between(1, 8) * chance(i, 9); one.vx = side.x * dir * pace + way.x * between(0, 5); one.vz = side.z * dir * pace + way.z * between(0, 5); one.vy = between(0.4, 4.5); one.gravity = 6; one.drag = 1.4; one.size = between(0.03, 0.1); one.color.set(["#ff3a1e", "#ffd6a0", "#ff8a3c"][i % 3]); one.fade.set("#5a0a04"); one.power = 2.1; one.life = between(0.35, 0.95); one.tumble = i % 3 === 1 ? 9 : 0; });
      burst(kit, mark, 50, [1, 6.5], (one, i) => { inkDrop(one, i, 0.2, i % 2 ? "#090405" : "#8a0d0a"); one.gravity = 4; one.vx += way.x * 3; one.vz += way.z * 3; }, { flat: 0.5, turn: flat() });
    }],
    [0.9, () => { const count = [...text].length; kit.sparks.emit(kit.much(130), (one, i) => { goldLeaf(one, i, 0.07); one.x = word.x + between(-1.1, 1.1) * count; one.y = word.y + between(-0.6, 0.6); one.z = word.z + between(-0.9, 0.9); one.vx = between(-1, 2.4); one.vy = between(0, 1.6); one.gravity = between(0.3, 1.2); one.life = between(0.5, 1.1); }); }],
  ]);
  return { length: 1.55, kind: "big", draw(t) {
    run(t); const s = t - HIT, cut = part(t, CUT, HIT), on = flash(t, HIT, 0.34), open = held(t, HIT, HIT + 0.03, 0.55, 1);
    kit.dark(held(t, 0, 0.1, 1, 1.5) * 0.8, mark, mix(1, 2.6, part(t, HIT, 0.6)), "#0b0203");
    kit.sheets.draw("ring", mark, { size: mix(2.2, 0.55, out(part(t, 0, 0.12))), color: col("#ff5a3a"), alpha: held(t, 0, 0.05, 0.12, 0.22), power: 1.6, more: [0.84, 0.1, 0.3] });
    if (cut > 0) {
      const body = 1 - part(t, 0.5, 1.02), head = into(cut, 1.4), tail = Math.max(0, head - 0.75) * (t < HIT ? 1 : 0), points = Array.from({ length: 26 }, (_, i) => bend(mix(tail, head, i / 25)));
      const blade = (wide: number) => (u: number) => wide * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.06)) ** 0.7;
      for (const [w, tone, power] of [[0.72, "#e01208", 0.9], [0.3, "#ff4a26", 1.5], [0.09, "#fff0dc", 2.8]] as const) kit.strips.draw(points, { look: "line", color: col(tone), width: blade(w * (0.25 + 0.75 * body) * (1 + on * 0.5)), alpha: body, power, seed: 0.3 + again * 0.2 });
    }
    if (s >= 0) {
      const u = part(s, 0.05, 0.6); kit.split(on * 0.022); kit.wave(mark, out(u) * 5.5, (1 - u) * 0.13); kit.pull(mark, 2.6, -open * 0.06); kit.lamp(mark.clone().setY(1.4), "#ff3a1c", on * 20);
      kit.sheets.draw("cross", mark, { size: 3.4, turn: kit.facing, color: col("#ff7a52"), alpha: on * 1.1, power: 2, over: true }); kit.sheets.draw("ring", mark.clone().setY(FELT + 0.03), { size: 0.4 + out(u) * 4.6, color: col("#ff3a1c"), alpha: 1 - u, power: 1.6, more: [0.82, 0.1, 0.5] });
      // Two lines of the torn picture drift apart.
      for (const dir of [1, -1]) kit.strips.draw(Array.from({ length: 20 }, (_, i) => bend(i / 19, 0.05).addScaledVector(side, dir * (0.1 + out(part(s, 0.05, 0.7)) * 0.75))), { look: "line", color: col("#ff8a5a"), width: 0.025, alpha: 1 - part(s, 0.15, 0.7), power: 1.4 });
    }
    if (tile !== null) kit.move(`tile-${tile}`, v3(0, Math.sin(Math.PI * part(t, HIT, HIT + 0.2)) * 0.22, 0).addScaledVector(way, flash(t, HIT + 0.05, 0.12) * 0.09 * Number(s > 0.05)));
    const set = part(t, WORD, WORD + 0.1), stamp = flash(t, WORD + 0.1, 0.25);
    kit.sheets.draw("spill", word, { size: 4.6, tall: 2.4, turn: kit.facing, color: col("#b00e06"), alpha: held(t, WORD, 0.55, 0.9, 1.3) * 0.55, more: [0, 0, 0.2], over: true });
    kit.brush.draw(text, "red", { at: word, high: 2.9 * (1.7 - 0.7 * out(set)), turn: kit.facing, lean: -0.1, shown: set > 0 ? 0.45 + set * 1.5 : 0, alpha: Math.min(1, set * 2.5), sweep: part(t, 0.58, 0.95), glow: 0.5 + stamp * 1.5, gone: smooth(part(t, 0.95, 1.4)) });
  } };
};

/** A flower: the last tile floats, light comes out of it, and a golden lotus opens under a pillar of light. */
export const tsumo: MakeShow<End> = (kit, { seat, tile }) => {
  const BLOOM = 0.45, text = kit.cue().words.tsumo, start = seat ? kit.place(`tile-${tile}`, spot(seat, 0, 3.9)) : v3(2.5, 0.8, 5), heart = v3(0, 1.25, 0.35), word = v3(0, 1.7, 0.5), ground = v3(0, FELT + 0.04, 0);
  const run = cues([
    [0, () => kit.sparks.emit(kit.much(120), (one, i) => { const a = chance(i, 6) * TAU, r = between(1.6, 4.6); dust(one, i % 3 ? "#ffd47a" : "#fff3cf", "#b0701c", 0.05); one.x = Math.cos(a) * r; one.y = between(0, 2.6); one.z = Math.sin(a) * r; one.tx = heart.x; one.ty = heart.y; one.tz = heart.z; one.pull = 1; one.swirl = between(0.5, 1.2); one.end = 0.01; one.wait = between(0, 0.1); one.life = between(0.25, 0.44); })],
    [BLOOM, () => {
      kit.hit(0.05);
      kit.sparks.emit(kit.much(150), (one, i) => { const a = between(0, TAU), up = between(1.4, 5); goldLeaf(one, i, 0.085); one.x = heart.x; one.y = 0.5; one.z = heart.z; one.vx = Math.cos(a) * between(0.4, 4); one.vz = Math.sin(a) * between(0.4, 4); one.vy = up; one.gravity = between(1.5, 3); one.life = between(1, 2); });
      kit.sparks.emit(kit.much(70), (one, i) => { const a = between(0, TAU); one.sprite = i % 3 ? "petal" : "blossom"; one.x = heart.x + Math.cos(a) * 0.5; one.y = between(0.4, 1.4); one.z = heart.z + Math.sin(a) * 0.5; one.vx = Math.cos(a) * between(0.6, 3.4); one.vz = Math.sin(a) * between(0.6, 3.4); one.vy = between(0.6, 3); one.size = between(0.07, 0.17); one.color.set(["#ffe3b4", "#ffc2a8", "#fff4de"][i % 3]); one.fade.set("#d08a4a"); one.life = between(1, 2); one.drag = 1.6; one.gravity = 0.9; one.air = 0.3; one.tumble = between(3, 7); one.angle = between(0, 6); one.spin = between(-2, 2); });
    }],
  ]);
  const at = v3(), turn = new THREE.Quaternion(), upright = new THREE.Quaternion();
  return { length: 1.75, kind: "big", end() { kit.lotus.group.visible = false; }, draw(t) {
    run(t); const on = flash(t, BLOOM, 0.4), left = 1 - smooth(part(t, 1.2, 1.7)), u = smooth(part(t, 0, 0.3));
    kit.dark(held(t, 0, 0.2, 1.2, 1.7) * 0.66, ground, 3.1, "#0b0702");
    at.lerpVectors(start, heart, u); at.y += Math.sin(Math.PI * u) * 0.8 + Math.sin(t * 5) * 0.03;
    turn.copy(turned(seat, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), (1 - u) * 1.4)).slerp(kit.facing, u); upright.copy(turn);
    if (tile !== null) kit.tiles.draw(tile, { at, turn: upright, size: 0.62 * (1 + on * 0.18), glow: part(t, 0.18, BLOOM) * 1.5, alpha: 1 - part(t, 0.72, 0.9), sweep: part(t, 0.2, 0.5) });
    const drawn = part(t, 0.16, 0.5);
    for (const [size, sides, dir] of [[3.1, 8, 1], [2.5, 4, -1], [2.5, 4, 1]] as const) kit.sheets.draw("polygon", ground, { size, turn: flat(0, t * 0.35 * dir + (sides === 4 && dir > 0 ? Math.PI / 4 : 0)), color: col("#ffc65a"), alpha: left * 0.75, more: [sides, drawn, 0.05] });
    kit.sheets.draw("orbit", ground, { size: 3.6, color: col("#ffe0a0"), alpha: left * drawn, more: [36, 1, t * 2.4] });
    if (t > BLOOM - 0.1) {
      const open = part(t, BLOOM - 0.06, 1), lotus = kit.lotus; lotus.group.visible = true; lotus.group.position.set(heart.x, FELT + 0.12, heart.z); lotus.group.rotation.y = t * 0.3; lotus.group.scale.setScalar(2.1 * (0.5 + 0.5 * out(open))); lotus.uniforms.glow.value = 0.35 + on * 0.9; lotus.uniforms.gone.value = smooth(part(t, 1.15, 1.7)); lotus.update(t, open);
      kit.sheets.draw("beam", v3(heart.x, 2.9, heart.z), { size: 1.25 + on, tall: 3.1, turn: kit.facing, color: col("#ffd988"), alpha: left * 0.55 * part(t, BLOOM, 0.7), more: [0, 0, 0.3], over: true });
      kit.sheets.draw("rays", heart, { size: 5.4, turn: kit.facing, color: col("#ffcf78"), alpha: held(t, BLOOM, 0.6, 1, 1.6) * 0.42, more: [12, t * 0.1, 0.6, 0.06], over: true });
      kit.sheets.draw("glow", heart, { size: 2.6, turn: kit.facing, color: col("#ffd27a"), alpha: on * 0.8, over: true }); kit.lamp(heart.clone().setY(2), "#ffcf7a", held(t, BLOOM, 0.55, 1, 1.7) * 9 + on * 9);
      kit.wave(heart, out(part(t, BLOOM, 1.2)) * 6, (1 - part(t, BLOOM, 1.2)) * 0.035);
    }
    kit.brush.draw(text, "gold", { at: word, high: 2.5, turn: kit.facing, shown: part(t, 0.68, 0.98), gone: smooth(part(t, 1.25, 1.65)), sweep: part(t, 0.95, 1.3), glow: 0.8 });
  } };
};

const ENDS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
/** Nobody has won: the light sinks, leaves drift over the table, and the word is written in grey. */
export const drawn: MakeShow<End> = (kit, { kind }) => {
  const nine = kind === "nine", word = v3(0, 1.2, 0), run = cues([
    [0.05, () => kit.sparks.emit(kit.much(90), (one, i) => { one.sprite = i % 3 ? "leaf" : "blade"; one.x = between(-8, -3); one.y = between(0.3, 2.6); one.z = between(-4.5, 4.5); one.vx = between(3, 6.5); one.vz = between(-0.8, 0.8); one.vy = between(-0.2, 0.7); one.gravity = 0.3; one.size = between(0.07, 0.17); one.color.set(["#8d8574", "#5f625c", "#b39a6c"][i % 3]); one.fade.set("#3c3d3a"); one.wait = between(0, 0.45); one.life = between(1.2, 2.2); one.air = 0.35; one.tumble = between(3, 7); one.angle = between(0, 6); one.spin = between(-3, 3); })],
    [0.35, () => burst(kit, word, 40, [0.5, 3.4], (one, i) => { inkDrop(one, i, 0.17, "#1a1c20"); one.gravity = 1.4; }, { flat: 0.7, turn: kit.facing })],
    ...(nine ? [[0.1, () => burst(kit, v3(0, 0.1, 0), 40, [1.4, 3.4], (one) => { smoky(one, 0.9, "#0b0c10", 0.45); one.life = between(0.9, 1.5); }, { flat: 0.97, turn: flat() })] as [number, () => void]] : []),
  ]);
  return { length: 1.9, kind: "big", draw(t) {
    run(t); kit.dark(held(t, 0, 0.45, 1.3, 1.85) * 0.66, v3(), 2.4, "#06080c");
    if (nine) { const left = 1 - smooth(part(t, 1.2, 1.7)); ENDS.forEach((kindOf, i) => { const u = part(t, 0.06 + i * 0.045, 0.3 + i * 0.045), a = i / 13 * TAU - Math.PI / 2; kit.tiles.draw(kindOf * 4, { at: v3(Math.cos(a) * 2.9, 0.35 + (1 - out(u)) * 0.9, Math.sin(a) * 2.5), turn: kit.facing, size: 0.56, glow: flash(t, 0.26 + i * 0.045, 0.3) * 1.3, alpha: u * left, tone: col("#cfd8e8") }); }); kit.sheets.draw("ring", v3(0, FELT + 0.04, 0), { size: 0.4 + out(part(t, 0.1, 0.8)) * 4.4, color: col("#aab4c8"), alpha: 1 - part(t, 0.4, 1), more: [0.84, 0.14, 0.8] }); }
    kit.brush.draw(nine ? kit.cue().words.nine : kit.cue().words.draw, "grey", { at: word, high: nine ? 1.35 : 2.2, turn: kit.facing, shown: part(t, 0.3, 0.78), gone: smooth(part(t, 1.25, 1.8)), sweep: part(t, 0.8, 1.15), glow: 0.3 });
  } };
};
export { embers, goldLeaf };
