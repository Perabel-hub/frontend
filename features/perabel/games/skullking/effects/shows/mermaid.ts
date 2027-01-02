import { easeIn, easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, ground, lean, X, Y, type Coming, type Kit, type Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import { bubbles, drops, ripple, spray } from "@/features/perabel/games/skullking/effects/core/spray";
import { recoil, shade, wave } from "@/features/perabel/games/skullking/effects/shows/common";
import { DUSK, helix, LAGOON, pearls } from "@/features/perabel/games/skullking/effects/shows/water";
import { ENTRY_MS } from "@/features/perabel/games/skullking/effects/timings";

/** The table turns into a lagoon, its surface bulges and bursts, and she leaps out of it with her pearls. Two of them share a picture, so their light, their pearls and the way they turn differ. */
export function mermaid(kit: Kit, c: Coming, card: number): Moves {
  const { at, size: s } = c, LAND = ENTRY_MS.splash, OUT = 300, first = card === 67, sea = first ? LAGOON : DUSK, turn = first ? 1 : -1, spot = ground(at, 0.08);
  return { land: LAND, pose(t, to) {
    const rise = easeOut(part(t, OUT - 40, 590), 2.3), fall = easeIn(part(t, 610, LAND), 2.2);
    to.at.x = at.x; to.at.z = at.z;
    to.at.y = t < OUT - 40 ? -3 : mix(mix(-0.9, 1.75, rise), at.y, fall);
    to.turn.copy(c.turn); lean(to.turn, X, (1.15 * (1 - rise) - 0.2 * rise) * (1 - fall)); lean(to.turn, Y, turn * (1 - part(t, OUT, LAND)) * 2.2);
    to.size = 1 + 0.16 * rise * (1 - fall);
  }, show: { length: 3300, cues: [
    [90, () => bubbles(kit, spot, 20, { up: 0.5, size: 1.1 * s }, 0.8 * s, sea.light)],
    [OUT, () => { drops(kit, { ...spot, y: 0.2 }, 90, { out: 2.1, up: 4.6, size: 1.05 * s }, sea.light, 0.22, 0.6 * s); drops(kit, { ...spot, y: 0.3 }, 30, { out: 0.7, up: 5.6, size: 0.8 * s }, sea.foam, 0.1, 0.25 * s); spray(kit, spot, 12, { out: 1.4, up: 1.9, size: s }, sea.foam, 0.16); kit.shake(0.04, 260); pearls(kit, ground(at, 0.15), first ? 20 : 26, { r: 0.95 * s, turn: turn * 4.4, up: 1.15, size: s, rings: first ? 1 : 2, life: 1.7 }, first ? "#fff1e8" : "#efe4ff"); }],
    [LAND, () => { drops(kit, spot, 26, { out: 1.9, up: 1.7, size: 0.8 * s }, sea.light, 0.5, 0.6 * s); ripple(kit, at, 1.3 * s, 0, sea.light, 0.7); ripple(kit, at, 1.9 * s, 0.22, sea.light, 0.9); kit.shake(0.035, 200); }],
    [LAND + 520, () => { ripple(kit, { x: at.x + 0.5 * s, z: at.z + 0.7 * s }, 0.4 * s, 0, sea.light, 0.8); drops(kit, { ...spot, y: 0.1 }, 4, { out: 0.5, up: 0.9, size: 0.6 }, sea.light, 1); }],
  ], draw(t) {
    const open = easeOut(part(t, 0, OUT + 60), 2), gone = smooth(part(t, LAND + 700, LAND + 2200)), bulge = held(t, 60, 220, OUT, OUT + 90);
    kit.fields.draw("pool", ground(at), { size: 3 * s, a: col(sea.deep), b: col(sea.light), alpha: 1 - part(t, LAND + 1900, LAND + 2350), k: [(0.25 + 1.55 * open - 0.25 * gone) * s, turn * 1.2, 0.35 + 0.9 * held(t, OUT - 60, OUT + 20, LAND + 150, LAND + 900), gone], seed: c.seed });
    kit.fields.draw("caustics", ground(at, GROUND + 0.01), { size: 2.9 * s, a: col("#ffffff"), b: col(sea.light), power: 0.55, alpha: held(t, 120, 340, LAND + 500, LAND + 1500), k: [2.4 * s, 0.8] });
    // The water swells before it breaks.
    kit.fields.draw("glow", ground(at, 0.1 + bulge * 0.2), { size: (0.9 + bulge * 0.5) * s, a: col(sea.foam), b: col(sea.light), power: 0.7, alpha: bulge * 0.9, k: [0.1], over: true });
    const stand = easeOut(part(t, OUT - 20, OUT + 210), 2) * (1 - 0.55 * easeIn(part(t, OUT + 230, LAND + 60), 2)), torn = part(t, OUT + 130, LAND + 110), tone = col(sea.jet), foam = col(sea.foam);
    if (t > OUT - 20 && torn < 1) { kit.models.splashes.draw(ground(at), { size: (0.62 + 0.42 * part(t, OUT, LAND)) * s, high: 1.9 * stand * s, out: (0.55 + 0.65 * part(t, OUT, LAND)) * s, torn, color: tone, foam, seed: c.seed }); if (kit.level.tier !== "low") kit.models.splashes.draw(ground(at), { size: 0.42 * s, high: 2.5 * stand * s, out: 0.3 * s, torn: Math.min(1, torn * 1.15), color: col(sea.light), foam, alpha: 0.7, seed: c.seed + 4 }); }
    for (let i = 0; i < 2; i++) helix(kit, at, { r: 1.05 * s, high: 2 * s, turns: turn * 0.9, phase: i * 3.1416 + turn * t / 170, width: 0.15 * s, color: tone, edge: foam, alpha: held(t, OUT, OUT + 90, LAND - 90, LAND + 120) * 0.95, grow: part(t, OUT, OUT + 260), thin: 0.55, seed: i * 0.4 + 0.1 });
    if (t > 520 && t < LAND) shade(kit, at, 1.5 * (1 - part(t, 640, LAND)), c, 0.3);
    const again = part(t, LAND, LAND + 260);
    if (t >= LAND) kit.models.splashes.draw(ground(at), { size: 0.72 * s, high: 0.55 * Math.sin(Math.PI * Math.sqrt(again)) * s, out: 0.8 * s, torn: again, color: tone, foam, seed: c.seed + 2 });
    kit.lamp({ x: at.x, y: 1.1, z: at.z }, col(sea.light), 17 * held(t, 80, OUT, LAND, LAND + 900));
    wave(kit, t, OUT, at, 2.6 * s, { ms: 460, strength: 0.8 });
    kit.bend.water({ x: at.x, y: 0, z: at.z }, 1.5 * s, held(t, 60, OUT, LAND + 100, LAND + 800) * 0.8);
    recoil(t, c, LAND, 0.09, turn, 420);
  } } };
}
