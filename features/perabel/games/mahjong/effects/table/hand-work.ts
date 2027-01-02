import * as THREE from "three";
import { between, burst, col, dust, into, mix, part, smooth, smoky, v3, type Kit } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { FELT, flat, spot, TILE, type TableKit } from "@/features/perabel/games/mahjong/effects/table/table-kit";

/** Tips a tile over the long edge that its owner sees: at 90 degrees one that lies face up shows them its face. */
export function tip(seat: number, angle: number, twist = 0) { const way = spot(seat, 1, 0, 0), half = Math.sin(angle / 2); return new THREE.Quaternion(way.x * half, 0, way.z * half, Math.cos(angle / 2)).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), twist)); }
/** Where the hand of a seat is held. The player's own one is below the picture. */
export const handOf = (seat: number, x = 0) => seat ? spot(seat, x, 3.75, 0.42) : v3(x * 1.3, 0.75, 5.7);
type Way = { /** Seconds until it lies. */ land: number; /** Seconds of the show when it sets out. */ from?: number; high?: number; /** How far it is turned towards its owner at the start. */ lean?: number; twist?: number; /** How hard it is put down, from 0 to 1. */ hard?: number };
/**
 * A hand takes a tile up, carries it over and sets it down: a short lift, a bow through the air, and a firm last piece straight down.
 * After that the tile gives back a little of the blow and settles. Returns how far it is, 1 when it lies.
 */
export function carry(kit: TableKit, id: string, t: number, start: THREE.Vector3, seat: number, { land, from = 0, high = 0.5, lean = 1.25, twist = 0, hard = 0.6 }: Way) {
  const goal = kit.goal(id, start), u = part(t, from, land), s = t - land;
  if (s < 0) {
    const lift = smooth(part(u, 0, 0.22)), over = smooth(part(u, 0.08, 0.86)), fall = into(part(u, 0.62, 1), 1.9), top = Math.max(goal.y + high, start.y * 0.55 + high * 0.75);
    const at = start.clone().lerp(goal, over); at.y = mix(mix(start.y, top, lift), goal.y + 0.16, smooth(part(u, 0.3, 0.72))) ; at.y = mix(at.y, goal.y, fall);
    // It comes down with its far edge first and is pressed flat by the blow.
    kit.carry(id, at, tip(seat, mix(lean, 0.16, smooth(part(u, 0.05, 0.7))) * (1 - into(part(u, 0.9, 1), 2)), (1 - over) * twist));
  } else if (s < 0.34) kit.move(id, v3(0, Math.abs(Math.sin(s * 27)) * 0.055 * hard * Math.exp(-s * 17), 0), tip(seat, Math.sin(s * 34) * 0.05 * hard * Math.exp(-s * 15)));
  // What touches the cloth has a dark edge around it, and what is above it a wide and soft one.
  const here = s < 0 ? kit.now(id) : goal, above = Math.max(0, here.y - goal.y), near = Math.exp(-above * 3.2);
  if (s < 0.5) kit.sheets.draw("shade", v3(here.x, FELT + 0.012, here.z), { size: 0.46 + above * 0.5, color: col("#000"), alpha: (0.16 + 0.5 * near) * (s > 0 ? 1 - part(s, 0.1, 0.5) : 1), dark: true, more: [0.5] });
  return u;
}
/** A blow on the mat: lint and the finest dust lie down around it. Nothing glows. */
export function lint(kit: Kit, at: THREE.Vector3, much = 1) {
  const ground = at.clone().setY(FELT + 0.04);
  burst(kit, ground, Math.round(12 * much), [0.3, 1.2 + much * 0.5], (spark, i) => { if (i % 3) { smoky(spark, 0.12 + 0.05 * much, "#8fa79d", 0.13); spark.life = between(0.3, 0.65); } else { dust(spark, "#e9dfc6", "#8a8068", 0.016); spark.power = 0.9; spark.life = between(0.25, 0.5); } }, { flat: 0.94, turn: flat() });
}
/** The rim of the tiles of a group catches a light that passes over them. */
export function gleam(kit: TableKit, tiles: readonly number[], t: number, from: number, long: number, tone: string, strong = 1) {
  const spots = tiles.map((tile) => kit.goal(`tile-${tile}`, v3())), u = part(t, from, from + long); if (u <= 0 || u >= 1 || !spots.length) return;
  const first = spots[0], last = spots.at(-1)!, on = Math.sin(Math.PI * u) * strong, along = first.clone().lerp(last, smooth(u) * 1.5 - 0.25);
  kit.lamp(along.clone().setY(TILE + 0.55), tone, on * 5);
  spots.forEach((at) => { const close = Math.exp(-(at.distanceTo(along) ** 2) * 5); kit.sheets.draw("glow", at.clone().setY(FELT + 0.02), { size: 0.86, color: col(tone), alpha: on * (0.12 + close * 0.5) }); });
}
