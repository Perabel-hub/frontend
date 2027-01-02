import * as THREE from "three";
import { easeIn, easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, lean, ribbon, v3, X, Y, type Coming, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import type { Strip } from "@/features/perabel/games/skullking/effects/core/strips";

export type Pose = { at: THREE.Vector3; turn: THREE.Quaternion; size: number };
const white = new THREE.Color(1, 1, 1), off = v3(), axis = v3(), turn = new THREE.Quaternion();
/** What the blow does to the card itself: it leaps a little, rocks and comes to rest. */
export function recoil(t: number, { rock }: Coming, hit: number, much: number, towards = 0, ms = 340) {
  const u = part(t, hit, hit + ms);
  if (t < hit) return;
  if (u >= 1) { rock(null); return; }
  const left = (1 - u) ** 2;
  off.set(Math.cos(towards) * much * 0.35 * Math.sin(u * 9) * left, much * Math.abs(Math.sin(u * Math.PI * 2)) * left, Math.sin(towards) * much * 0.35 * Math.sin(u * 9) * left);
  turn.setFromAxisAngle(axis.set(Math.sin(towards), 0, -Math.cos(towards)), much * 0.9 * Math.sin(u * 15) * left);
  rock({ off, turn, size: 1 });
}
/** From the hand up into the air and down onto its place, which is reached at `hit`. */
export function slam(t: number, { from, at }: Coming, to: Pose, { hit, high, rise = 0.55, big = 0.16, tip = 0.5, spin = 0, hard = 3 }: { hit: number; high: number; rise?: number; big?: number; tip?: number; spin?: number; hard?: number }) {
  const u = part(t, 0, hit), up = easeOut(part(u, 0, rise), 2.4), down = easeIn(part(u, rise + 0.06, 1), hard);
  to.at.lerpVectors(from, at, smooth(Math.min(1, u * 1.35)));
  to.at.y = at.y + mix(from.y - at.y, high, up) * (1 - down);
  lean(to.turn, X, tip * up * (1 - down));
  to.turn.multiply(turn.setFromAxisAngle(Y, spin * (1 - down)));
  to.size = 1 + big * up * (1 - down);
}
/** A stroke along a part of a circle, from one direction to another, that is drawn between two moments and fades behind its head. */
export function stroke(kit: Kit, t: number, { at, r, from, to, start, end, fade = 170, high = 1, low = 0.12, tail = 0.75, squash = 1, ...strip }: { at: { x: number; z: number }; r: number; from: number; to: number; start: number; end: number; fade?: number; high?: number; low?: number; tail?: number; squash?: number } & Strip) {
  const head = easeIn(part(t, start, end), 1.6);
  if (t < start || t > end + fade) return;
  const back = Math.max(0, head - tail) + tail * 0.6 * part(t, end, end + fade), { width, alpha = 1 } = strip, left = 1 - part(t, end, end + fade);
  ribbon(kit, 30, (u, p) => { const k = back + (head - back) * u, a = from + (to - from) * k; p.set(at.x + Math.cos(a) * r, mix(high, low, k), at.z + Math.sin(a) * r * squash); }, { ...strip, alpha: alpha * left ** 1.5, width: (u) => (typeof width === "number" ? width : width(u)) * Math.sin(Math.PI * Math.min(1, u * 0.52 + 0.02)) * (0.4 + 0.6 * left) });
}
/** A straight cut over the table. */
export function slash(kit: Kit, t: number, { at, way, long, start, ms = 90, fade = 200, width = 0.12, high = 0.2, ...strip }: { at: { x: number; z: number }; way: number; long: number; start: number; ms?: number; fade?: number; high?: number; width?: number } & Omit<Strip, "width">) {
  const head = easeOut(part(t, start, start + ms), 2), gone = part(t, start + ms, start + ms + fade);
  if (t < start || gone >= 1) return;
  ribbon(kit, 16, (u, p) => { const k = mix(gone * 0.7, head, u) * 2 - 1; p.set(at.x + Math.cos(way) * k * long, high, at.z + Math.sin(way) * k * long); }, { flat: true, ...strip, alpha: (strip.alpha ?? 1) * (1 - gone), width: (u) => width * Math.sin(Math.PI * Math.min(0.995, u * 0.9 + 0.08)) * (1 - gone * 0.6) });
}
/** A bright light in the middle of a blow. */
export function flash(kit: Kit, t: number, hit: number, at: { x: number; z: number }, color: string, size: number, ms = 260, power = 1.6) {
  const left = 1 - part(t, hit, hit + ms);
  if (t < hit || left <= 0) return;
  kit.fields.draw("glow", { x: at.x, y: 0.5, z: at.z }, { size: size * (1 + 0.4 * (1 - left)), a: col("#fff6e2"), b: col(color), power, alpha: left ** 1.6, k: [0.02], over: true });
}
export function wave(kit: Kit, t: number, hit: number, at: { x: number; z: number }, reach: number, { ms = 420, strength = 1, color, thick = 0.09, ragged = 0.08, seed = 1, power = 1.2 }: { ms?: number; strength?: number; color?: string; thick?: number; ragged?: number; seed?: number; power?: number } = {}) {
  const u = part(t, hit, hit + ms);
  if (t < hit || u >= 1) return;
  const r = reach * easeOut(u, 2.2);
  kit.bend.wave({ x: at.x, y: 0, z: at.z }, r, strength * (1 - u));
  if (color) kit.fields.draw("ring", { x: at.x, y: GROUND + 0.02, z: at.z }, { size: reach * 1.25, a: col(color).lerp(white, 0.25), b: col(color), power, alpha: (1 - u) ** 1.5, k: [r, thick * (1 + u), ragged], seed });
}
/** The shadow of something in the air. */
export function shade(kit: Kit, at: { x: number; z: number }, high: number, { w, d }: Coming, alpha = 0.5) {
  const wide = 1 + high * 0.35;
  kit.fields.draw("shade", { x: at.x + high * 0.12, y: GROUND, z: at.z + high * 0.1 }, { size: w * 0.62 * wide, tall: d * 0.6 * wide, a: col("#000000"), alpha: alpha / (1 + high * 0.5), k: [0.5 + Math.min(0.45, high * 0.3)] });
}
/** How clear a mark on the table is: it stays a while and then goes. */
export const mark = (t: number, hit: number, stay: number, gone = 500) => held(t, hit, hit + 30, hit + stay, hit + stay + gone);
