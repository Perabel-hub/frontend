import { easeIn, easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { bolt, col, GROUND, ground, lean, ribbon, some, v3, X, Z, type Coming, type Kit, type Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import { embers, smoke, souls, splinters } from "@/features/perabel/games/skullking/effects/core/spray";
import { flash, mark, recoil, shade, wave } from "@/features/perabel/games/skullking/effects/shows/common";
import { ENTRY_MS } from "@/features/perabel/games/skullking/effects/timings";

const SOUL = "#35f29a", DEEP = "#0a6a58", VIOLET = "#7a4dff";
const tip = v3(), root = v3();
/** The room darkens, the middle of the table falls away, two eyes open in it, and then the king himself comes up, hangs over everybody and falls. */
export function king(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, LAND = ENTRY_MS.abyss, HIT = LAND - 55, UP = 850, TOP = 1200, FALL = 1450, spot = ground(at, 0.1);
  /** Nothing of the hole may run over the edge of the table unseen, so it is as large as the table allows. */
  const wide = 1.95 * s;
  return { land: LAND, stop: [HIT, 55], pose(t, to) {
    const rise = easeOut(part(t, UP, TOP), 2.6), fall = easeIn(part(t, FALL, HIT), 3.2), hang = part(t, TOP, FALL);
    to.at.x = at.x; to.at.z = at.z;
    to.at.y = t < UP ? -4 : mix(mix(-1.2, 2.45 + 0.12 * Math.sin(hang * 3.14), rise), at.y, fall);
    to.turn.copy(c.turn); lean(to.turn, X, (1 - rise) * 1.25 - 0.16 * rise * (1 - fall)); lean(to.turn, Z, Math.sin(t / 90) * 0.035 * rise * (1 - fall));
    to.size = 1 + 0.34 * rise * (1 - fall);
  }, show: { length: 4200, cues: [
    // Dust and light of the whole table are drawn into the middle.
    ...[0, 140, 280, 420].map((ms): [number, () => void] => [ms, () => { for (let i = 0, n = kit.level.much(20, 6); i < n; i++) { const a = some(0, 6.283), r = some(1.8, 3.6) * s; kit.send(i % 3 ? "mote" : "ember", { x: at.x + Math.cos(a) * r, y: some(0.06, 0.7), z: at.z + Math.sin(a) * r }, { to: { x: at.x, y: 0.02, z: at.z }, pull: 2.4, swirl: 2.6, life: some(0.6, 1), size: some(0.02, 0.05), color: col(i % 2 ? "#a9c7b8" : SOUL), fade: col(SOUL), power: 1.3, curve: "drawn" }); } }]),
    [520, () => smoke(kit, spot, 12, { out: 1, up: 0.5, size: 1.1 * s }, "#0c1a18", "#030606", 0.55)],
    [UP, () => { kit.shake(0.035, 500); souls(kit, spot, 20, { out: 1.1, up: 2, size: 1.3 * s }, 0.9 * s, SOUL, DEEP); smoke(kit, spot, 14, { out: 1.7, up: 1.2, size: 1.3 * s }, "#12211f", "#040707", 0.6); }],
    [1010, () => souls(kit, { ...spot, y: 0.8 }, 9, { out: 1.4, up: 1.2, size: s }, 0.6 * s, SOUL, DEEP)],
    [HIT, () => {
      kit.shake(0.24, 640); kit.freeze(55);
      embers(kit, spot, 90, { out: 5, up: 3, size: 1.1 * s }, "#a8ffd0", "#0b7a60"); souls(kit, spot, 22, { out: 2.9, up: 1.6, size: 1.35 * s }, 0.7 * s, SOUL, DEEP); splinters(kit, spot, 26, { out: 3.9, up: 4, size: 1.2 }, "#3d3026"); smoke(kit, spot, 18, { out: 3, up: 0.7, size: 1.35 * s }, "#1a2b28", "#050808", 0.6);
      for (let i = 0, n = kit.level.much(20, 7); i < n; i++) { const a = i / n * 6.283; kit.debris.send("iron", at.x + Math.cos(a) * 0.8, 0.25, at.z + Math.sin(a) * 0.8, { size: some(0.1, 0.19), life: some(1, 1.9), bounce: 0.35 }).way.set(Math.cos(a) * some(2, 4.6), some(1.8, 4), Math.sin(a) * some(2, 4.6)); }
    }],
    [HIT + 500, () => souls(kit, spot, 6, { out: 0.5, up: 0.9, size: 0.9 * s }, 0.9 * s, SOUL, DEEP)],
  ], draw(t) {
    const open = easeOut(part(t, 130, 760), 2.2), shut = smooth(part(t, HIT, HIT + 520)), lit = held(t, 260, 620, HIT + 300, HIT + 2000);
    kit.dim(held(t, 0, 520, HIT + 150, HIT + 1100) * 0.85);
    kit.fields.draw("abyss", ground(at, GROUND + 0.004), { size: 3.4 * s, a: col("#1fbf86"), b: col(VIOLET), alpha: 1 - shut, k: [wide * open * (1 + 0.16 * shut), 0, 1.5], seed: c.seed });
    kit.fields.draw("rim", ground(at, GROUND + 0.012), { size: 3.5 * s, a: col(SOUL), b: col(VIOLET), power: 1.15, alpha: held(t, 200, 560, HIT, HIT + 420), k: [wide * open, 1.1], seed: c.seed });
    // First of all he looks at everybody.
    const looks = held(t, 540, 660, 860, 960), blink = Math.min(1, part(t, 540, 620) * 1.2);
    kit.fields.draw("eyes", { x: at.x, y: GROUND + 0.05, z: at.z - 0.15 * s }, { size: 1.15 * s, a: col("#ffb061"), b: col("#ff2a0c"), power: 2, alpha: looks, k: [blink, 1], over: true });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + Math.sin(i * 7) * 0.2, high = (0.75 + 0.35 * Math.sin(i * 2.7)) * s; ribbon(kit, 10, (u, p) => { const r = wide * open * (0.98 - 0.25 * u), b = a + u * 0.5 + t / 2600; p.set(at.x + Math.cos(b) * r, 0.05 + u * high, at.z + Math.sin(b) * r); }, { look: "flame", color: col("#8dffc4"), edge: col(i % 3 ? "#0d8f68" : "#5a3ad0"), width: (u) => 0.24 * s * (1 - u * 0.75), alpha: held(t, 320 + i * 22, 620, HIT - 60, HIT + 160) * 0.75, power: 1.05, seed: i * 0.13 }); }
    // Chains that held him are torn out of the deep and burst when he falls.
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.5, on = held(t, 760 + i * 30, 900, HIT - 20, HIT + 60), y = mix(0.1, 2.2, easeOut(part(t, UP, TOP), 2.6)) * (1 - easeIn(part(t, FALL, HIT), 3.2)); if (on > 0) ribbon(kit, 24, (u, p) => { const r = mix(wide * 1.25, 0.5 * s, u), b = a + Math.sin(u * 4 + t / 130) * 0.1; p.set(at.x + Math.cos(b) * r, 0.05 + y * u - Math.sin(Math.PI * u) * 0.25 * (1 - part(t, TOP, FALL)) + Math.sin(t / 26 + u * 11) * 0.02, at.z + Math.sin(b) * r); }, { look: "chain", color: col("#7c8a86"), edge: col("#1e8a63"), width: 0.095 * s, alpha: on, seed: 0.2 }); }
    const storm = held(t, 700, 860, FALL, HIT) + 1.2 * held(t, HIT, HIT + 10, HIT + 120, HIT + 320);
    if (storm > 0.05) for (let i = 0; i < 3; i++) { const a = i * 2.1 + Math.floor(t / 130) * 1.9, r = (1.9 + 0.7 * Math.sin(i * 5 + Math.floor(t / 130))) * s; root.set(at.x, 0.15 + Number(t > UP && t < HIT) * 0.8, at.z); tip.set(at.x + Math.cos(a) * r, 0.06, at.z + Math.sin(a) * r); bolt(kit, root, tip, { color: col("#d8ffe8"), edge: col(i % 2 ? VIOLET : SOUL), width: 0.13 * s, alpha: storm * 0.9 * Number(t % 130 < 95), seed: i + 1 }); }
    if (t > UP && t < HIT) { shade(kit, at, 2.2 * (1 - part(t, FALL, HIT)), c, 0.3); kit.fields.draw("glow", { x: at.x, y: 1.1, z: at.z }, { size: 2.3 * s, a: col(SOUL), b: col(DEEP), power: 0.65, alpha: held(t, UP, TOP, FALL, HIT), k: [0.1] }); kit.fields.draw("rays", { x: at.x, y: 0.7, z: at.z }, { size: 3.1 * s, a: col("#b8ffd8"), b: col(DEEP), power: 0.55, alpha: held(t, 980, 1150, FALL, HIT), k: [9, t / 1700, 0.3], seed: 2 }); }
    flash(kit, t, HIT, at, SOUL, 3.5 * s, 330, 1.9);
    kit.lamp({ x: at.x, y: 1.5, z: at.z }, col(SOUL), 20 * lit + 95 * Number(t >= HIT) * (1 - part(t, HIT, HIT + 480)) ** 2);
    kit.lamp({ x: at.x, y: 0.5, z: at.z }, col(VIOLET), 14 * held(t, 300, 620, HIT, HIT + 400), 1);
    wave(kit, t, HIT, at, 5 * s, { ms: 640, strength: 2, color: SOUL, thick: 0.16, ragged: 0.05, power: 0.5 }); wave(kit, t, HIT + 90, at, 3.4 * s, { ms: 560, strength: 0.9 });
    kit.bend.pull({ x: at.x, y: 0, z: at.z }, 3.1 * s, held(t, 120, 700, FALL, HIT) * 0.55); kit.bend.split(held(t, HIT, HIT + 10, HIT + 40, HIT + 220) * 1.3);
    kit.fields.draw("crack", ground(at), { size: 3.4 * s, a: col("#020504"), b: col("#4d8a70"), alpha: mark(t, HIT, 1900, 600), k: [easeOut(part(t, HIT, HIT + 130), 2), 1.35, 2.6 * s, 1], seed: c.seed });
    kit.fields.draw("sigil", ground(at, GROUND + 0.01), { size: 2.15 * s, a: col("#a6ffd0"), b: col("#12b071"), power: 0.55, alpha: part(t, HIT + 30, HIT + 60) * (1 - part(t, HIT + 300, HIT + 2300)) ** 1.4, k: [part(t, HIT + 20, HIT + 420), 1, t / 5200, held(t, HIT, HIT + 20, HIT + 80, HIT + 620) * 0.8], seed: 5 });
    recoil(t, c, HIT, 0.16, 0.7, 380);
  } } };
}
