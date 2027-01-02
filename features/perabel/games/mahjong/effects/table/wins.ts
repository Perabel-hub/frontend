import * as THREE from "three";
import { between, burst, col, cues, dust, flash, goldLeaf, held, inkDrop, mix, out, part, smooth, smoky, TAU, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { MahjongCue } from "@/features/perabel/games/mahjong/effects/table/events";

import { FELT, flat, spot, TILE, type MakeShow } from "@/features/perabel/games/mahjong/effects/table/table-kit";
import { lint } from "@/features/perabel/games/mahjong/effects/table/hand-work";
import { BEATS, TIMES } from "@/features/perabel/games/mahjong/timeline";

type End = NonNullable<MahjongCue["end"]>;
/** The table grows dark around the thrown tile, a tile is put down beside it, its light goes over to the winner, and the word is written. */
export const ron: MakeShow<End> = (kit, { seat, from, tile, again }) => {
  const { focus: FOCUS, hit: HIT, trail: TRAIL, word: WORD } = BEATS.ron, LONG = TIMES.call / 1000, mark = kit.place(`tile-${tile}`, spot(from, 0, 2.2)).setY(TILE + 0.05), home = spot(seat, 0, seat ? 4.25 : 4.5, 0.4), side = home.clone().sub(mark).setY(0).normalize(), across = v3(-side.z, 0, side.x), word = v3(0, 1.45, 0.1), text = kit.cue().words.ron;
  const way = (u: number, n = 0) => mark.clone().lerp(home, u).addScaledVector(across, Math.sin(Math.PI * u) * (again % 2 ? -0.45 : 0.45) * (1 - n * 0.5)).setY(mix(TILE + 0.06, 0.4, u) + Math.sin(Math.PI * u) * (0.35 + n * 0.12));
  const run = cues([
    [HIT, () => { kit.hit(0.1); kit.stop(0.07); lint(kit, mark, 2.2); burst(kit, mark, 22, [0.5, 3.2], (one, i) => { dust(one, i % 2 ? "#ffd9a8" : "#ff8a5c", "#5a1408", 0.03); one.power = 1.3; one.gravity = 4; one.vy += 0.8; }, { flat: 0.8, turn: flat() }); }],
    ...Array.from({ length: 9 }, (_, n): [number, () => void] => [TRAIL + n * 0.045, () => { const at = way(smooth((n + 0.5) / 9)); kit.sparks.emit(kit.much(5), (one) => { dust(one, "#ffc78a", "#7a2410", 0.03); one.x = at.x + between(-0.08, 0.08); one.y = at.y; one.z = at.z + between(-0.08, 0.08); one.vy = between(0, 0.5); one.power = 1.3; one.life = between(0.4, 0.9); }); }]),
    [WORD + 0.3, () => { kit.hit(0.05); kit.sparks.emit(kit.much(40), (one, i) => { goldLeaf(one, i, 0.05); one.power = 1; one.x = word.x + between(-1.4, 1.4); one.y = word.y + between(-0.4, 0.5); one.z = word.z + between(-0.4, 0.4); one.vy = between(-0.1, 0.9); one.vx = between(-0.5, 0.9); one.gravity = between(0.3, 0.9); one.life = between(0.7, 1.4); }); }],
  ]);
  return { length: LONG, kind: "big", draw(t) {
    run(t); const s = t - HIT, on = flash(t, HIT, 0.5), look = held(t, FOCUS, HIT, LONG - 0.6, LONG), u = smooth(part(t, TRAIL, WORD + 0.05));
    kit.dark(held(t, 0, 0.35, LONG - 0.55, LONG) * 0.72, mark.clone().lerp(home, u * 0.7), mix(1.25, 3.4, u), "#0a0305");
    // The tile lifts a little while everything looks at it, and is pressed down by the blow.
    if (tile !== null) kit.move(`tile-${tile}`, v3(0, s < 0 ? smooth(part(t, FOCUS, HIT - 0.1)) * 0.2 * (1 - part(t, HIT - 0.09, HIT) ** 2) : Math.abs(Math.sin(s * 24)) * 0.05 * Math.exp(-s * 13), 0));
    kit.sheets.draw("glow", mark.clone().setY(FELT + 0.03), { size: 1.1 + on * 0.5, color: col("#ff7448"), alpha: look * 0.4 + on * 0.5 }); kit.sheets.draw("ring", mark.clone().setY(FELT + 0.03), { size: mix(1.5, 0.62, out(part(t, FOCUS, HIT))), color: col("#ffb08a"), alpha: held(t, FOCUS, 0.25, HIT, HIT + 0.2) * 0.6, power: 1, more: [0.9, 0.06, 0.3] }); kit.lamp(mark.clone().setY(1.5), "#ffa070", look * 4 + on * 5);
    if (s > 0) kit.wave(mark, out(part(s, 0, 0.6)) * 2.8, (1 - part(s, 0, 0.6)) * 0.018);
    if (u > 0) { const gone = 1 - smooth(part(t, WORD + 0.1, WORD + 0.55)); for (const [w, tone, a, n] of [[0.42, "#c8351a", 0.55, 0], [0.18, "#ff8a4c", 0.6, 0.5], [0.05, "#ffd9a8", 0.7, 1]] as const) kit.strips.draw(Array.from({ length: 28 }, (_, i) => way(mix(Math.max(0, u - 0.55), u, i / 27), n * 0.3)), { look: "comet", color: col(tone), width: w, alpha: gone * a, power: 1.15 }); }
    kit.sheets.draw("spill", home.clone().setY(FELT + 0.02), { size: 5, tall: 1.1, turn: flat(seat), color: col("#ffa860"), alpha: held(t, WORD - 0.05, WORD + 0.25, LONG - 0.5, LONG) * 0.42, more: [0, 0, 0.3] });
    const stamp = flash(t, WORD + 0.3, 0.5); kit.brush.draw(text, "red", { at: word, high: 2.45 * (1 + stamp * 0.035), turn: kit.facing, lean: -0.07, shown: part(t, WORD, WORD + 0.32), gone: smooth(part(t, LONG - 0.5, LONG - 0.04)), sweep: part(t, WORD + 0.35, WORD + 0.85), glow: 0.2 + stamp * 0.45 });
  } };
};

/** The last tile is brought to the middle and slowly turned. When its face is seen, warm light goes over the hand it came from. */
export const tsumo: MakeShow<End> = (kit, { seat, tile }) => {
  const { turn: TURN, land: LAND, word: WORD } = BEATS.tsumo, LONG = TIMES.call / 1000, text = kit.cue().words.tsumo, start = seat ? spot(seat, 1.8, 4.2, 0.4) : v3(2.6, 0.7, 5), heart = v3(0, 0.95, 0.75), word = v3(0, 1.95, -0.35), home = spot(seat, 0, seat ? 3.95 : 4.55, FELT + 0.02), at = v3(), about = new THREE.Quaternion(), y = v3(0, 1, 0);
  const run = cues([
    [LAND, () => { kit.hit(0.02); kit.sparks.emit(kit.much(46), (one, i) => { const a = between(0, TAU); dust(one, i % 3 ? "#ffdf9c" : "#fff6de", "#b0782c", 0.032); one.x = heart.x + Math.cos(a) * 0.35; one.y = heart.y + between(-0.3, 0.3); one.z = heart.z + 0.1; one.vx = Math.cos(a) * between(0.1, 0.8); one.vy = between(0.1, 0.7); one.vz = between(-0.1, 0.3); one.power = 1.3; one.life = between(0.7, 1.5); }); }],
    [WORD - 0.15, () => kit.sparks.emit(kit.much(70), (one, i) => { goldLeaf(one, i, 0.042); const along = spot(seat, between(-3.4, 3.4), between(3.5, 4.3)); one.power = 1.05; one.x = along.x; one.y = between(0.1, 0.5); one.z = along.z; one.vx = between(-0.15, 0.15); one.vy = between(0.25, 1); one.vz = between(-0.15, 0.15); one.gravity = between(0.1, 0.4); one.wait = between(0, 0.5); one.life = between(0.8, 1.5); })],
  ]);
  return { length: LONG, kind: "big", draw(t) {
    run(t); const on = flash(t, LAND, 0.6), left = 1 - smooth(part(t, LONG - 0.5, LONG)), come = smooth(part(t, 0, 0.42)), flip = smooth(part(t, TURN, LAND)), warm = smooth(part(t, LAND - 0.05, LAND + 0.75));
    kit.dark(held(t, 0, 0.35, LONG - 0.55, LONG) * 0.5, heart.clone().lerp(home, warm * 0.4), mix(1.8, 4.2, warm), "#0b0804");
    at.lerpVectors(start, heart, come); at.y += Math.sin(Math.PI * come) * 0.35 + Math.sin(t * 2.6) * 0.015;
    about.copy(kit.facing).multiply(new THREE.Quaternion().setFromAxisAngle(y, (1 - flip) * Math.PI + Math.sin(Math.max(0, t - LAND) * 9) * 0.06 * Math.exp(-Math.max(0, t - LAND) * 5)));
    if (tile !== null) kit.tiles.draw(tile, { at, turn: about, size: 0.98 * (0.7 + 0.3 * come) * (1 + on * 0.04), glow: on * 0.14, alpha: part(t, 0, 0.12) * left, sweep: part(t, LAND, LAND + 0.55) });
    kit.sheets.draw("glow", at.clone().addScaledVector(v3(0, 0, 1).applyQuaternion(kit.facing), -0.2), { size: 2.3 + on * 0.6, turn: kit.facing, color: col("#ffcf80"), alpha: (0.2 * flip + on * 0.2) * left }); kit.lamp(at.clone().setY(2), "#ffd28a", (flip * 2.5 + on * 3) * left);
    // Warm light spreads from the middle of the hand to both of its ends.
    kit.sheets.draw("spill", home, { size: 1.5 + warm * 5.5, tall: 1.5, turn: flat(seat), color: col("#ffc46a"), alpha: warm * left * 0.42, more: [0, 0, 0.3] });
    const stamp = flash(t, WORD + 0.34, 0.5); kit.brush.draw(text, "gold", { at: word, high: 2.15 * (1 + stamp * 0.03), turn: kit.facing, shown: part(t, WORD, WORD + 0.36), gone: smooth(part(t, LONG - 0.5, LONG - 0.04)), sweep: part(t, WORD + 0.36, WORD + 0.85), glow: 0.25 + stamp * 0.35 });
  } };
};

const ENDS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
/** Nobody has won: the light sinks, leaves drift over the table, and the word is written in grey. */
export const drawn: MakeShow<End> = (kit, { kind }) => {
  const nine = kind === "nine", word = v3(0, 1.2, 0), run = cues([
    [0.05, () => kit.sparks.emit(kit.much(34), (one, i) => { one.sprite = i % 3 ? "leaf" : "blade"; one.x = between(-8, -3); one.y = between(0.3, 2.6); one.z = between(-4.5, 4.5); one.vx = between(1.6, 3.6); one.vz = between(-0.8, 0.8); one.vy = between(-0.2, 0.7); one.gravity = 0.3; one.size = between(0.07, 0.17); one.color.set(["#8d8574", "#5f625c", "#b39a6c"][i % 3]); one.fade.set("#3c3d3a"); one.wait = between(0, 0.45); one.life = between(1.3, 2); one.air = 0.35; one.tumble = between(3, 7); one.angle = between(0, 6); one.spin = between(-3, 3); })],
    [0.35, () => burst(kit, word, 40, [0.5, 3.4], (one, i) => { inkDrop(one, i, 0.17, "#1a1c20"); one.gravity = 1.4; }, { flat: 0.7, turn: kit.facing })],
    ...(nine ? [[0.1, () => burst(kit, v3(0, 0.1, 0), 40, [1.4, 3.4], (one) => { smoky(one, 0.9, "#0b0c10", 0.45); one.life = between(0.9, 1.5); }, { flat: 0.97, turn: flat() })] as [number, () => void]] : []),
  ]);
  return { length: TIMES.drawn / 1000, kind: "big", draw(t) {
    run(t); kit.dark(held(t, 0, 0.45, 1.3, 1.85) * 0.66, v3(), 2.4, "#06080c");
    if (nine) { const left = 1 - smooth(part(t, 1.2, 1.7)); ENDS.forEach((kindOf, i) => { const u = part(t, 0.06 + i * 0.045, 0.3 + i * 0.045), a = i / 13 * TAU - Math.PI / 2; kit.tiles.draw(kindOf * 4, { at: v3(Math.cos(a) * 2.9, 0.35 + (1 - out(u)) * 0.9, Math.sin(a) * 2.5), turn: kit.facing, size: 0.56, glow: flash(t, 0.26 + i * 0.045, 0.3) * 1.3, alpha: u * left, tone: col("#cfd8e8") }); }); kit.sheets.draw("ring", v3(0, FELT + 0.04, 0), { size: 0.4 + out(part(t, 0.1, 0.8)) * 4.4, color: col("#aab4c8"), alpha: 1 - part(t, 0.4, 1), more: [0.84, 0.14, 0.8] }); }
    kit.brush.draw(nine ? kit.cue().words.nine : kit.cue().words.draw, "grey", { at: word, high: nine ? 1.35 : 2.2, turn: kit.facing, shown: part(t, 0.3, 0.78), gone: smooth(part(t, 1.25, 1.8)), sweep: part(t, 0.8, 1.15), glow: 0.3 });
  } };
};
