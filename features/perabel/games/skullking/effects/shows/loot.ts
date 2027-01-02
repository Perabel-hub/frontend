import { easeOut, held, part, smooth, spring } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, some, type Coming, type Kit, type Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import { coins, dust, glints } from "@/features/perabel/games/skullking/effects/core/spray";
import { recoil, shade } from "@/features/perabel/games/skullking/effects/shows/common";
import { ENTRY_MS } from "@/features/perabel/games/skullking/effects/timings";

const STONES = ["#ff2038", "#1fd07c", "#2f7dff", "#c65cff"];
/** Stones of glass that are thrown out of a chest. */
export function gems(kit: Kit, at: { x: number; y: number; z: number }, count: number, out = 1.5, up = 3.8, life = 1.8) {
  for (let i = 0, n = kit.level.much(count, 2); i < n; i++) { const a = i / n * 6.283 + some(-0.5, 0.5), f = out * some(0.4, 1); kit.debris.send("gem", at.x, at.y, at.z, { size: some(0.13, 0.2), life: life * some(0.8, 1.1), bounce: 0.4, rub: 0.4, color: col(STONES[i % STONES.length]) }).way.set(Math.cos(a) * f, up * some(0.65, 1), Math.sin(a) * f); }
}
/** The lock springs open, the lid flies up, and light and gold come out. */
export function entry(kit: Kit, c: Coming): Moves {
  const { at, from, size: s } = c, LAND = ENTRY_MS.chest, LOCK = LAND + 190, OPEN = LAND + 300, GONE = LAND + 1750, x = at.x, z = at.z + 0.12 * s;
  return { land: LAND, pose(t, to) { const u = smooth(part(t, 0, LAND)); to.at.lerpVectors(from, at, u); to.at.y = from.y + (at.y - from.y) * u + Math.sin(Math.PI * u) * 0.9; }, show: { length: 3300, cues: [
    [LAND, () => { dust(kit, at, 10, { out: 1.3, size: 0.8 }); kit.shake(0.03, 180); }],
    [LOCK, () => { kit.debris.send("iron", x, 0.5 * s, z + 0.45 * s, { size: 0.12, life: 1.1 }).way.set(some(-0.8, 0.8), 1.8, 2.2); glints(kit, { x, y: 0.5, z: z + 0.4 * s }, 5, { out: 0.8 }, 0.15, "#ffe7a8", 0.05); }],
    [OPEN + 60, () => { coins(kit, { x, y: 0.55 * s, z }, 20, { out: 1.9, up: 4.4, size: s }, 1.9); gems(kit, { x, y: 0.6 * s, z }, 6); glints(kit, { x, y: 0.7, z }, 22, { out: 1.3, up: 1.5, size: s }, 0.5 * s, "#ffd25e", 0.8); }],
    [OPEN + 260, () => coins(kit, { x, y: 0.55 * s, z }, 9, { out: 1.4, up: 3.6, size: s }, 1.7)],
  ], draw(t) {
    if (t < LAND) shade(kit, at, 0.8 * Math.sin(Math.PI * part(t, 0, LAND)), c, 0.35);
    const size = spring(part(t, LAND - 30, LAND + 240), 2, 5) * (1 - smooth(part(t, GONE - 260, GONE))), open = spring(part(t, OPEN, OPEN + 420), 2.4, 4.5), lit = held(t, OPEN, OPEN + 160, GONE - 500, GONE - 120);
    if (t > LAND - 30) kit.models.chest.draw(x, GROUND, z, 1.25 * s * size, Math.sin(t / 24) * 0.05 * held(t, LAND + 90, LAND + 130, LOCK, OPEN), open, 1 - smooth(part(t, LOCK, LOCK + 170)));
    kit.fields.draw("glow", { x, y: 0.62 * s, z: z - 0.05 }, { size: 1.5 * s, a: col("#fff3c8"), b: col("#ffae28"), power: 0.42, alpha: lit, k: [0.05], over: true });
    kit.fields.draw("rays", { x, y: 0.75 * s, z: z - 0.1 }, { size: 2.3 * s * (0.5 + 0.5 * easeOut(part(t, OPEN, OPEN + 300))), a: col("#ffe9b0"), b: col("#e0901c"), power: 0.42, alpha: lit * 0.8, k: [11, t / 2400, 0.28], seed: 4, over: true });
    kit.lamp({ x, y: 1.1, z }, col("#ffc45a"), 12 * lit);
    recoil(t, c, LAND, 0.05, 1, 220);
  } } };
}
