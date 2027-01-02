import * as THREE from "three";
import type { Model } from "@/features/perabel/games/mahjong/effects/engine/beasts";
import type { Act, Cine } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import type { Ink } from "@/features/perabel/games/mahjong/effects/engine/brush";
import { clamp, col, goldLeaf, burst, held, out, part, smooth, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import type { Spark } from "@/features/perabel/games/mahjong/effects/engine/sparks";

/** All thirteen keep the same time: an omen, the main part, the name with its blow, the height of it all, and an afterglow. */
export const SHOW = 3.9, NAME_AT = 1.45, PEAK = 2.3, AFTER = 3.3;
export type Hand = { label: string; /** The tiles of the hand. */ tiles: number[]; /** What the hand is made of, and the han of each, for a counted one. */ yaku: { name: string; han: number }[]; han: number };
export type Shapes = Partial<Record<Model, THREE.BufferGeometry>>;
export type Yakuman = { models?: Model[]; make: (cine: Cine, hand: Hand, shapes: Shapes) => Act };
/** The picture comes out of the dark table and goes back into it. */
export const veil = (t: number) => smooth(part(t, 0, 0.32)) * (1 - smooth(part(t, SHOW - 0.36, SHOW)));

/** A way through space that is walked at an even pace, whatever its shape. */
export function rail(path: (s: number, to: THREE.Vector3) => void, from: number, to: number, steps = 240) {
  const spots = Array.from({ length: steps + 1 }, (_, i) => { const at = v3(); path(from + (to - from) * i / steps, at); return at; }), far = new Float32Array(steps + 1);
  for (let i = 1; i <= steps; i++) far[i] = far[i - 1] + spots[i].distanceTo(spots[i - 1]);
  const length = far[steps];
  return { length, at(way: number, into: THREE.Vector3) {
    if (way <= 0) return into.copy(spots[0]).addScaledVector(into.clone().subVectors(spots[0], spots[1]).normalize(), -way);
    if (way >= length) return into.copy(spots[steps]);
    let low = 0, high = steps; while (high - low > 1) { const mid = (low + high) >> 1; if (far[mid] <= way) low = mid; else high = mid; }
    return into.lerpVectors(spots[low], spots[high], (way - far[low]) / (far[high] - far[low] || 1));
  } };
}
/** Sends so many pieces each second, as long as it is called. */
export function stream({ sparks, much }: Cine) {
  const left = new Map<string, { rest: number; last: number }>();
  return (name: string, t: number, rate: number, make: (spark: Spark, i: number) => void) => {
    let one = left.get(name); if (!one) left.set(name, one = { rest: 0, last: t });
    one.rest += much(1000) / 1000 * rate * clamp(t - one.last, 0, 0.1); one.last = t;
    const count = Math.floor(one.rest); if (count) { one.rest -= count; sparks.emit(count, make); }
  };
}
const NEAR = 1.6;
/** The name of the hand in three large signs or more, and what it is called in the language of the player. */
export function createName(cine: Cine, signs: string, label: string, ink: Ink, { small = "ivory" as Ink, y = 0.14, from = NAME_AT, smash = true, leaf = 90 } = {}) {
  const stack = cine.camera.aspect < 0.72, count = [...signs].length; cine.brush.write(signs, ink, { stack }); const { wide } = cine.brush.write(label, small);
  const at = v3(), under = v3(); let blown = false;
  return (t: number) => {
    const room = cine.high * 0.94 - cine.floor, high = stack ? Math.min(cine.wide * 1.1, room * 0.9 / (count + 0.45)) : Math.min(cine.high * 0.66, cine.wide * 1.78 / (count + 0.5)), come = part(t, from, from + 0.13), gone = part(t, AFTER + 0.1, SHOW - 0.04);
    if (come <= 0) return;
    // A name that stands on its end is so long that somebody would fly through it, so it stands nearer and is made smaller for that.
    const near = stack ? 1 - NEAR / cine.camera.position.z : 1; at.set(0, (stack ? cine.floor + room * 0.05 + high * (0.45 + count / 2) : cine.high * y) * near, stack ? NEAR : 0); const size = high * near * (smash ? 1 + 1.5 * (1 - out(come, 2)) : 1) * (1 + 0.035 * smooth(part(t, from, SHOW)));
    cine.brush.draw(signs, ink, { at, high: size, shown: smash ? 1 : part(t, from, from + 0.6), sweep: part(t, from + 0.5, from + 1.25), gone, glow: 0.35 + 0.9 * Math.exp(-(t - from) * 4), alpha: come, lean: smash ? 0.05 * (1 - come) : 0 }, { stack });
    const low = Math.min(high * (stack ? 0.36 : 0.3), cine.wide * 1.7 / wide, cine.high * 0.2), shown = part(t, from + 0.28, from + 0.62); under.set(0, at.y - (stack ? high * count * 0.5 + low * 0.5 : high * 0.5 + low * 0.95) * near, at.z + 0.1);
    if (stack) cine.sheets.draw("shade", at, { size: high * 1.5, tall: high * count * 1.25, color: col("#000000"), alpha: 0.42 * come * (1 - gone), dark: true });
    cine.brush.draw(label, small, { at: under, high: low * near, shown: shown * 1.1, gone, glow: 0.2, alpha: smooth(shown) });
    if (!blown && come >= 1) { blown = true; if (smash) cine.hit(0.13); if (leaf) { burst(cine, at, leaf, [1.5, 8], (spark, i) => { goldLeaf(spark, i, 0.075); spark.x += (chanceOf(i) - 0.5) * high * count * 0.8; }, { flat: 0.5 }); } }
    const since = t - from - 0.13; if (since > 0 && smash) { cine.wave(at, out(part(since, 0, 0.7)) * cine.wide * 1.5, 0.05 * (1 - part(since, 0, 0.7))); cine.split(1.6 * Math.exp(-since * 9)); }
  };
}
const chanceOf = (i: number) => (i * 0.61803) % 1;
export { held };
