import { col, GROUND, some, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import type { Curve } from "@/features/perabel/games/skullking/effects/core/curves";
import type { Spot3 } from "@/features/perabel/games/skullking/effects/core/particles";

/** Matter that many shows are made of. Each tells how it is thrown, how heavy it is and how it ends. Counts are for a strong device. */
const round = (i: number, count: number) => i / count * 6.2832 + some(-0.25, 0.25);
type Way = { /** Radians towards which it is thrown, and how far it spreads to both sides. Without them it goes all around. */ to?: number; wide?: number; size?: number; out?: number; up?: number };
const aim = ({ to, wide = 0.6 }: Way, i: number, count: number) => to === undefined ? round(i, count) : to + some(-wide, wide);

/** Glowing bits of powder: fast, white and yellow at first, then red, and carried by hot air. */
export function embers(kit: Kit, at: Spot3, count: number, { size = 1, out = 2.6, up = 2.2, ...way }: Way = {}, color = "#ffb648", fade = "#c41f08") {
  for (let i = 0, n = kit.level.much(count, 4); i < n; i++) { const a = aim(way, i, n), f = out * some(0.25, 1) ** 1.2; kit.send("ember", { x: at.x + Math.cos(a) * 0.1, y: at.y + 0.05, z: at.z + Math.sin(a) * 0.1 }, { way: { x: Math.cos(a) * f, y: some(0.3, 1) * up, z: Math.sin(a) * f }, life: some(0.5, 1.5), size: some(0.03, 0.075) * size, color: col(color), fade: col(fade), power: 2.2, curve: "ember", fall: 2.6, drag: 1.7, rough: 0.5, long: 0.1, bounce: 0.3 }); }
}
/** Sparks off steel: thin, very fast, falling in arcs and leaping off the table. */
export function sparks(kit: Kit, at: Spot3, count: number, { size = 1, out = 5, up = 3.2, ...way }: Way = {}, color = "#fff0c4", fade = "#ff7a18") {
  for (let i = 0, n = kit.level.much(count, 4); i < n; i++) { const a = aim(way, i, n), f = out * some(0.3, 1); kit.send("streak", at, { way: { x: Math.cos(a) * f, y: some(0.15, 1) * up, z: Math.sin(a) * f }, life: some(0.25, 0.75), size: some(0.022, 0.05) * size, color: col(color), fade: col(fade), power: 2, curve: "spark", fall: 10, drag: 0.9, long: 0.75, bounce: 0.38 }); }
}
/** Heavy smoke that rolls outwards and up. */
export function smoke(kit: Kit, at: Spot3, count: number, { size = 1, out = 1.2, up = 0.7, ...way }: Way = {}, color = "#4b443f", fade = "#1d1a1a", alpha = 0.5) {
  for (let i = 0, n = kit.level.much(count, 2); i < n; i++) { const a = aim(way, i, n), f = out * some(0.4, 1); kit.send("smoke", { x: at.x + Math.cos(a) * 0.18, y: at.y + some(0.02, 0.15), z: at.z + Math.sin(a) * 0.18 }, { way: { x: Math.cos(a) * f, y: some(0.3, 1) * up, z: Math.sin(a) * f }, life: some(0.8, 1.7), size: some(0.3, 0.55) * size, color: col(color), fade: col(fade), alpha, curve: "smoke", drag: 2.3, rough: 0.28, spin: some(-0.9, 0.9), solid: true }); }
}
/** Pieces of the table that splinter off. */
export function splinters(kit: Kit, at: Spot3, count: number, { size = 1, out = 2.6, up = 3.4, ...way }: Way = {}, color = "#8a5a2c") {
  for (let i = 0, n = kit.level.much(count, 2); i < n; i++) { const a = aim(way, i, n), f = out * some(0.3, 1); kit.debris.send("splinter", at.x + Math.cos(a) * 0.3, GROUND + 0.05, at.z + Math.sin(a) * 0.3, { size: some(0.1, 0.2) * size, long: some(1, 2.1), life: some(0.8, 1.6), bounce: 0.3, rub: 0.45 }).way.set(Math.cos(a) * f, some(0.4, 1) * up, Math.sin(a) * f); }
  for (let i = 0, n = kit.level.much(count, 3); i < n; i++) { const a = aim(way, i, n), f = out * some(0.3, 1.2); kit.send("wood", { x: at.x + Math.cos(a) * 0.25, y: 0.06, z: at.z + Math.sin(a) * 0.25 }, { way: { x: Math.cos(a) * f, y: some(0.3, 0.9) * up, z: Math.sin(a) * f }, life: some(0.6, 1.3), size: some(0.035, 0.08) * size, color: col(color), fade: col("#3c2411"), curve: "solid", fall: 9, drag: 0.6, spin: some(-14, 14), bounce: 0.28, solid: true }); }
}
/** Dust that is pushed out flat over the table. */
export function dust(kit: Kit, at: Spot3, count: number, { size = 1, out = 2, up = 0.35, ...way }: Way = {}, color = "#a98f72", alpha = 0.3) {
  for (let i = 0, n = kit.level.much(count, 3); i < n; i++) { const a = aim(way, i, n), f = out * some(0.6, 1); kit.send("smoke", { x: at.x + Math.cos(a) * 0.4, y: 0.08, z: at.z + Math.sin(a) * 0.4 }, { way: { x: Math.cos(a) * f, y: some(0.2, 1) * up, z: Math.sin(a) * f }, life: some(0.5, 1.1), size: some(0.16, 0.34) * size, color: col(color), fade: col("#4e4238"), alpha, curve: "smoke", drag: 3.2, rough: 0.12, spin: some(-1, 1), solid: true }); }
}
/** Drops of water. Where the larger ones come down, they make a small ring of their own. */
export function drops(kit: Kit, at: Spot3, count: number, { size = 1, out = 1.8, up = 3.6, ...way }: Way = {}, color = "#8fd6ea", ring = 0.25, from = 0.35) {
  const FALL = 9.5;
  for (let i = 0, n = kit.level.much(count, 4); i < n; i++) {
    const a = aim(way, i, n), f = out * some(0.35, 1), big = some(0, 1) ** 3, x = at.x + Math.cos(a) * from, z = at.z + Math.sin(a) * from, vy = some(0.35, 1) * up, s = (0.028 + 0.07 * big) * size, drag = 0.35;
    kit.send("drop", { x, y: at.y, z }, { way: { x: Math.cos(a) * f, y: vy, z: Math.sin(a) * f }, life: 2, size: s, color: col(color), fade: col("#d9f6ff"), curve: "drop", fall: FALL, drag, long: 0.09, bounce: 0, solid: true });
    if (i / n > ring) continue;
    const when = (vy + Math.sqrt(vy * vy + 2 * FALL * at.y)) / FALL, far = (1 - Math.exp(-drag * when)) / drag;
    ripple(kit, { x: x + Math.cos(a) * f * far, z: z + Math.sin(a) * f * far }, 0.12 + s * 2.4, when);
  }
}
export function ripple(kit: Kit, { x, z }: { x: number; z: number }, size: number, wait = 0, color = "#9fdcec", life = 0.55) {
  kit.send("ripple", { x, y: GROUND + 0.01, z }, { life, size, wait, color: col(color), power: 0.7, curve: "ring", flat: true });
}
/** Fine water in the air. */
export function spray(kit: Kit, at: Spot3, count: number, { size = 1, out = 1, up = 1.4, ...way }: Way = {}, color = "#cfeef7", alpha = 0.2) {
  for (let i = 0, n = kit.level.much(count, 2); i < n; i++) { const a = aim(way, i, n), f = out * some(0.3, 1); kit.send("smoke", { x: at.x + Math.cos(a) * 0.3, y: at.y + some(0, 0.3), z: at.z + Math.sin(a) * 0.3 }, { way: { x: Math.cos(a) * f, y: some(0.3, 1) * up, z: Math.sin(a) * f }, life: some(0.5, 1.1), size: some(0.25, 0.5) * size, color: col(color), fade: col("#8fb9c9"), alpha, curve: "smoke", drag: 2.4, rough: 0.15, spin: some(-0.6, 0.6), solid: true }); }
}
export function bubbles(kit: Kit, at: Spot3, count: number, { size = 1, out = 0.4, up = 1.1, ...way }: Way = {}, spread = 0.6, color = "#a8e4f0") {
  for (let i = 0, n = kit.level.much(count, 2); i < n; i++) { const a = aim(way, i, n), r = spread * Math.sqrt(some(0, 1)); kit.send("bubble", { x: at.x + Math.cos(a) * r, y: at.y, z: at.z + Math.sin(a) * r }, { way: { x: Math.cos(a) * out, y: some(0.4, 1) * up, z: Math.sin(a) * out }, life: some(0.5, 1.2), wait: some(0, 0.3), size: some(0.03, 0.1) * size, color: col(color), curve: "solid", drag: 0.8, rough: 0.25, solid: true }); }
}
/** Specks of gold that hang in the air and flash one after the other. */
export function glints(kit: Kit, at: Spot3, count: number, { size = 1, out = 0.5, up = 0.6, ...way }: Way = {}, spread = 0.6, color = "#ffd36a", late = 0.5, curve: Curve = "flash") {
  for (let i = 0, n = kit.level.much(count, 3); i < n; i++) { const a = aim(way, i, n), r = spread * Math.sqrt(some(0, 1)), star = i % 3 === 0; kit.send(star ? "glint" : "mote", { x: at.x + Math.cos(a) * r, y: at.y + some(0, 0.25), z: at.z + Math.sin(a) * r }, { way: { x: Math.cos(a) * out * some(0.2, 1), y: some(0.2, 1) * up, z: Math.sin(a) * out * some(0.2, 1) }, life: some(0.5, 1.1), wait: some(0, late), size: (star ? some(0.09, 0.17) : some(0.018, 0.04)) * size, color: col(color), fade: col("#fff3cf"), power: 1.6, curve, drag: 1.2, rough: 0.2, fall: 0.4 }); }
}
/** Spirits: flames with a head and a tail that drift upwards. */
export function souls(kit: Kit, at: Spot3, count: number, { size = 1, out = 0.6, up = 1.1, ...way }: Way = {}, spread = 0.5, color = "#3dff9a", fade = "#0a7a5a") {
  for (let i = 0, n = kit.level.much(count, 2); i < n; i++) { const a = aim(way, i, n); kit.send("soul", { x: at.x + Math.cos(a) * spread * some(0.5, 1), y: at.y, z: at.z + Math.sin(a) * spread * some(0.5, 1) }, { way: { x: Math.cos(a) * out, y: some(0.4, 1) * up, z: Math.sin(a) * out }, life: some(0.7, 1.5), wait: some(0, 0.15), size: some(0.18, 0.34) * size, color: col(color), fade: col(fade), power: 1.1, alpha: 0.8, curve: "flame", drag: 1, rough: 0.45 }); }
}
/** Coins that are thrown up, turn, come down and leap once or twice. */
export function coins(kit: Kit, at: Spot3, count: number, { size = 1, out = 1.6, up = 4, ...way }: Way = {}, life = 1.6) {
  const made = [];
  for (let i = 0, n = kit.level.much(count, 3); i < n; i++) { const a = aim(way, i, n), f = out * some(0.25, 1), one = kit.debris.send("coin", at.x + some(-0.1, 0.1), at.y + 0.05, at.z + some(-0.1, 0.1), { size: some(0.15, 0.2) * size, life: life * some(0.8, 1.15), rolls: i % 6 === 5, bounce: some(0.32, 0.48), rub: 0.28 }); one.way.set(Math.cos(a) * f, some(0.6, 1) * up, Math.sin(a) * f); made.push(one); }
  return made;
}
export type { Way };
