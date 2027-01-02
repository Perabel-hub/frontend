import * as THREE from "three";
import { burst, col, cues, dust, flash, held, mix, out, part, smooth, smoky, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { CallName, TableEvent } from "@/features/perabel/games/mahjong/effects/table/events";
import { carry, gleam, handOf, lint, tip } from "@/features/perabel/games/mahjong/effects/table/hand-work";
import { FELT, flat, spot, type MakeShow, type TableKit } from "@/features/perabel/games/mahjong/effects/table/table-kit";
import { BEATS, TIMES } from "@/features/perabel/games/mahjong/timeline";

type Call = Extract<TableEvent, { type: "call" }>;
/** The word stands before the seat that called, a little to the middle of the table. */
const wordAt = (seat: number, y = 1.15) => spot(seat, seat % 2 ? 0 : 0.9, seat % 2 ? 2.9 : 2.45, y);
const middle = (kit: TableKit, tiles: readonly number[], seat: number) => tiles.reduce((sum, tile) => sum.add(kit.goal(`tile-${tile}`, spot(seat, 3.4, 4))), v3()).divideScalar(tiles.length);
/** From left to right, as the one who called sees them. */
const inLine = (kit: TableKit, { tiles, seat }: Call) => { const side = spot(seat, 1, 0, 0), x = (tile: number) => kit.goal(`tile-${tile}`, v3()).dot(side); return [...tiles].sort((a, b) => x(a) - x(b)); };
type Look = { beats: readonly number[]; word: "chi" | "pon" | "kan"; ink: "teal" | "orange" | "gold" | "red"; tone: string; shade: string; at: number; high: number; long: number; hard: number };
/**
 * One way for all calls: the tile is taken from the river, the others follow from the hand, and each is set down by itself.
 * Only the last one is a blow. The word is written beside them and the light stays low.
 */
function group(kit: TableKit, told: Call, look: Look, order: readonly number[], more?: (t: number) => void) {
  const start = new Map(order.map((tile, i) => [tile, tile === told.tile ? kit.place(`tile-${tile}`, handOf(told.from)) : handOf(told.seat, 1.6 + i * 0.3)])), { beats } = look, last = beats[order.length - 1], word = wordAt(told.seat);
  const run = cues(order.map((tile, i): [number, () => void] => [beats[i], () => { const end = i === order.length - 1; lint(kit, kit.goal(`tile-${tile}`, v3()), (end ? 1.5 : 0.7) * look.hard); kit.hit((end ? 0.05 : 0.014) * look.hard); }]));
  return { length: look.long / 1000, kind: "call", draw(t: number) {
    run(t); const home = middle(kit, told.tiles, told.seat), on = flash(t, last, 0.5);
    kit.dark(held(t, 0, 0.35, look.long / 1000 - 0.55, look.long / 1000) * 0.26, home, 2.7, look.shade);
    order.forEach((tile, i) => carry(kit, `tile-${tile}`, t, start.get(tile)!, tile === told.tile ? told.from : told.seat, { land: beats[i], from: Math.max(0, beats[i] - 0.4), high: tile === told.tile ? 0.42 : 0.3, lean: tile === told.tile ? 0.2 : 1.3, twist: tile === told.tile ? 0.35 : 0, hard: i === order.length - 1 ? look.hard : 0.5 }));
    gleam(kit, order, t, last - 0.05, 0.62, look.tone, 0.9);
    kit.brush.draw(kit.cue().words[look.word], look.ink, { at: word, high: look.high * (1 + on * 0.04), turn: kit.facing, lean: -0.04, shown: part(t, look.at, look.at + 0.3), gone: smooth(part(t, look.long / 1000 - 0.4, look.long / 1000 - 0.03)), sweep: part(t, look.at + 0.28, look.at + 0.7), glow: 0.15 + on * 0.25 });
    more?.(t);
  } };
}
/** Three tiles are laid side by side, one after the other, and a cool light passes under them. */
export const chi: MakeShow<Call> = (kit, told) => group(kit, told, { beats: BEATS.chi, word: "chi", ink: "teal", tone: "#7cc4ea", shade: "#04101a", at: 0.38, high: 1.75, long: TIMES.chi, hard: 0.75 }, inLine(kit, told));
/** Shorter and firmer: the last of three equal tiles closes the group, and their rims catch a light like gold. */
export const pon: MakeShow<Call> = (kit, told) => group(kit, told, { beats: BEATS.pon, word: "pon", ink: "orange", tone: "#ffc66e", shade: "#120b04", at: 0.42, high: 1.95, long: TIMES.pon, hard: 1.1 }, inLine(kit, told));

/** What the weight of four tiles does to the mat: one low wave through the cloth, and its dust rises. */
function weight(kit: TableKit, home: () => THREE.Vector3, at: number, much: number) {
  const run = cues([[at, () => { const ground = home().setY(FELT + 0.04); kit.hit(0.085 * much); kit.stop(0.05); lint(kit, ground, 2.4 * much); burst(kit, ground, Math.round(20 * much), [0.9, 2.8], (one) => { smoky(one, 0.42, "#9a917c", 0.15); one.life = 0.7 + Math.random() * 0.6; }, { flat: 0.97, turn: flat() }); burst(kit, ground, Math.round(14 * much), [0.6, 2.2], (one) => { dust(one, "#f0dfb8", "#8d7a50", 0.02); one.vy += 0.9; one.gravity = 3; one.power = 1; }, { flat: 0.7, turn: flat() }); }]]);
  return (t: number) => { run(t); const s = t - at; if (s < 0) return; const u = part(s, 0, 0.6), ground = home(); kit.wave(ground, 0.3 + out(u) * 2.6 * much, (1 - u) * 0.024 * much); kit.sheets.draw("ring", ground.clone().setY(FELT + 0.02), { size: 0.5 + out(u) * 2.7 * much, color: col("#d8c9a0"), alpha: (1 - u) * 0.13, power: 0.8, more: [0.55, 0.42, 0.7] }); kit.sheets.draw("shade", ground.clone().setY(FELT + 0.011), { size: 1.7, color: col("#000"), alpha: flash(s, 0, 0.5) * 0.5, dark: true, more: [0.5] }); };
}
/** Three tiles come, there is a breath, and the fourth one falls with the weight of all. */
export const kan: MakeShow<Call> = (kit, told) => {
  const order = [...inLine(kit, told).filter((tile) => tile !== told.tile), ...told.tiles.filter((tile) => tile === told.tile)], heavy = weight(kit, () => middle(kit, told.tiles, told.seat), BEATS.kan[3], 1);
  return group(kit, told, { beats: BEATS.kan, word: "kan", ink: "gold", tone: "#ffd27a", shade: "#0c0904", at: 0.95, high: 2.25, long: TIMES.kan, hard: 1.5 }, order, (t) => { heavy(t); shiver(kit, order.slice(0, 3), t - BEATS.kan[3]); });
};
/** The others jump a little when something heavy falls beside them. */
const shiver = (kit: TableKit, tiles: readonly number[], s: number) => { if (s > 0 && s < 0.5) tiles.forEach((tile, i) => kit.move(`tile-${tile}`, v3(0, Math.abs(Math.sin(s * 25 + i * 0.7)) * 0.07 * Math.exp(-s * 10), 0))); };

/** A quad that stays closed: all four are shown once, then the outer ones are turned over. */
export const ankan: MakeShow<Call> = (kit, told) => {
  const order = inLine(kit, told), last = BEATS.kan[3], heavy = weight(kit, () => middle(kit, told.tiles, told.seat), last, 0.9), outer = [order[0], order.at(-1)!];
  const base = group(kit, { ...told, tile: -1 }, { beats: [0.34, 0.46, 0.58, 0.7], word: "kan", ink: "gold", tone: "#ffd27a", shade: "#07060c", at: 0.95, high: 2.2, long: TIMES.kan, hard: 0.7 }, order, (t) => {
    heavy(t); const u = smooth(part(t, 0.74, last)); if (t < last + 0.02) for (const tile of outer) kit.move(`tile-${tile}`, v3(0, Math.sin(Math.PI * u) * 0.5, 0), tip(told.seat, -(1 - u) * Math.PI)); shiver(kit, order.slice(1, 3), t - last);
  });
  return base;
};
/** The fourth tile comes down on a triplet, slowly at first and then with all of its weight. */
export const kakan: MakeShow<Call> = (kit, told) => {
  const fourth = told.tile, HIT = 0.5, id = `tile-${fourth}`, start = handOf(told.seat, 2), home = () => kit.goal(id, spot(told.seat, 3.4, 4)), heavy = weight(kit, home, HIT, 1), word = wordAt(told.seat), long = 1.5;
  return { length: long, kind: "call", draw(t) {
    kit.dark(held(t, 0, 0.3, long - 0.5, long) * 0.28, home(), 2.5, "#0c0904"); carry(kit, id, t, start, told.seat, { land: HIT, high: 0.95, lean: 1.2, hard: 1.5 }); heavy(t); shiver(kit, told.tiles.filter((tile) => tile !== fourth), t - HIT); gleam(kit, told.tiles, t, HIT, 0.6, "#ffd27a", 0.9);
    const on = flash(t, HIT, 0.5); kit.brush.draw(kit.cue().words.kan, "gold", { at: word, high: mix(2.1, 2.25, on), turn: kit.facing, lean: -0.05, shown: part(t, HIT - 0.06, HIT + 0.22), gone: smooth(part(t, long - 0.4, long - 0.03)), sweep: part(t, HIT + 0.25, HIT + 0.7), glow: 0.15 + on * 0.25 });
  } };
};
export const CALLS = { chi, pon, kan, ankan, kakan } satisfies Record<CallName, MakeShow<Call>>;
