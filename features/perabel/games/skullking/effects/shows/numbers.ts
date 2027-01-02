import { easeOut, held, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, ground, ribbon, some, type Coming, type Kit, type Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import { drops, embers, glints, ripple, smoke, sparks } from "@/features/perabel/games/skullking/effects/core/spray";
import { flash, mark, recoil, shade, slash, type Pose } from "@/features/perabel/games/skullking/effects/shows/common";
import { ENTRY_MS } from "@/features/perabel/games/skullking/effects/timings";

const HIT = ENTRY_MS.number;
/** It flies in an arc, leaning into its way, and is put down with a little pressure. */
function fly(t: number, { from, at }: Coming, to: Pose, high = 0.85) {
  const u = part(t, 0, HIT), e = smooth(u);
  to.at.lerpVectors(from, at, e);
  to.at.y = from.y + (at.y - from.y) * e + Math.sin(Math.PI * e) * high;
  to.size = 1 + 0.06 * Math.sin(Math.PI * u);
}
/** Where the card was a moment ago, for a trail behind it. */
function trail(kit: Kit, t: number, c: Coming, strip: Omit<Parameters<typeof ribbon>[3], "width" | "alpha">, width: number, long = 150) {
  if (t > HIT + long) return;
  const pose: Pose = { at: c.at.clone(), turn: c.turn.clone(), size: 1 };
  ribbon(kit, 14, (u, p) => { fly(Math.min(HIT, Math.max(0, t - long * (1 - u))), c, pose, 0.85); p.copy(pose.at); p.y -= 0.03; }, { ...strip, width: (u) => width * u, alpha: 0.8 * part(t, 20, 120) * (1 - part(t, HIT, HIT + long)) });
}
/** Four suits that arrive in the same time and are made of four different things. All stay below what a character does. */
export function numbers(kit: Kit, c: Coming, card: number): Moves {
  const { at, size: s } = c, suit = Math.floor(card / 14), rank = card % 14 + 1, more = 0.8 + rank / 14 * 0.45, spot = ground(at, 0.08);
  const base = { land: HIT, pose: (t: number, to: Pose) => fly(t, c, to) };
  if (suit === 0) return { ...base, show: { length: 1500, cues: [
    [HIT, () => { embers(kit, spot, 26 * more, { out: 2, up: 1.7, size: s }); smoke(kit, spot, 5, { size: 0.55 * s, out: 0.8, up: 0.4 }, "#57423a", "#241a18", 0.35); sparks(kit, spot, 7, { out: 2.4, up: 1.4, size: 0.8 * s }, "#ffd28a", "#ff3c0c"); }],
    ...[90, 170, 260].map((ms): [number, () => void] => [ms, () => { const u = smooth(ms / HIT); kit.send("ember", { x: c.from.x + (at.x - c.from.x) * u, y: 0.8, z: c.from.z + (at.z - c.from.z) * u }, { way: { x: some(-0.4, 0.4), y: 0.3, z: some(-0.4, 0.4) }, life: 0.6, size: 0.045, color: col("#ffb648"), fade: col("#c41f08"), power: 2, curve: "ember", fall: 1.5, rough: 0.4 }); }]),
  ], draw(t) {
    trail(kit, t, c, { look: "flame", color: col("#ff8a2e"), edge: col("#a3140a"), power: 1.3, seed: 0.2 }, 0.22 * s);
    kit.fields.draw("scorch", ground(at), { size: 1.25 * s, a: col("#0d0605"), b: col("#3b1810"), alpha: mark(t, HIT, 500, 500) * 0.65, k: [1, 0], seed: c.seed });
    flash(kit, t, HIT, at, "#ff5a1c", 1.3 * s, 200, 0.9);
    // The rim of the burnt place still glows and cools down.
    kit.fields.draw("ring", ground(at, GROUND + 0.01), { size: 1.4 * s, a: col("#ffc46a"), b: col("#d8260a"), alpha: held(t, HIT, HIT + 20, HIT + 60, HIT + 620) * 0.8, k: [(0.72 + 0.12 * part(t, HIT, HIT + 300)) * s, 0.035, 0.16], seed: c.seed });
  } } };
  if (suit === 1) return { ...base, show: { length: 1500, cues: [[HIT, () => { drops(kit, spot, 24 * more, { out: 1.9, up: 2.5, size: 0.85 * s }, "#7cc9ee", 0.5, 0.55 * s); ripple(kit, at, 1.1 * s, 0.05); ripple(kit, at, 1.5 * s, 0.22); }]], draw(t) {
    trail(kit, t, c, { look: "water", color: col("#2a86c8"), edge: col("#d6f3ff"), seed: 0.4 }, 0.2 * s);
    const u = part(t, HIT, HIT + 950), up = Math.sin(Math.PI * Math.min(1, part(t, HIT, HIT + 330)));
    kit.fields.draw("pool", ground(at), { size: 1.9 * s, a: col("#14609c"), b: col("#8fdcff"), alpha: held(t, HIT, HIT + 60, HIT + 420, HIT + 1000) * 0.9, k: [(0.35 + 0.75 * easeOut(part(t, HIT, HIT + 320))) * s, 0, 0.55 * (1 - u), 0.25 + u * 0.75], seed: c.seed });
    kit.models.splashes.draw(ground(at), { size: 0.62 * s, high: 0.42 * up * s, out: 0.5 * s, torn: part(t, HIT + 60, HIT + 330), color: col("#2f8fca"), foam: col("#e8f9ff"), seed: c.seed });
  } } };
  if (suit === 2) return { ...base, show: { length: 1700, cues: [[HIT, () => { glints(kit, { ...spot, y: 0.16 }, 30 * more, { out: 1.1, up: 0.9, size: s }, 0.62 * s, "#ffc93f", 0.65); for (let i = 0, n = kit.level.much(16, 6); i < n; i++) { const a = i / n * 6.28; kit.send("flake", { x: at.x + Math.cos(a) * 0.5 * s, y: 0.1, z: at.z + Math.sin(a) * 0.65 * s }, { way: { x: Math.cos(a) * some(0.4, 1.5), y: some(0.8, 2.1), z: Math.sin(a) * some(0.4, 1.5) }, life: some(0.8, 1.5), size: some(0.022, 0.05) * s, color: col("#ffce4a"), fade: col("#b87514"), power: 1.5, curve: "solid", fall: 2.4, drag: 2, rough: 0.5, spin: some(3, 9), bounce: 0.1, solid: true }); } }]], draw(t) {
    trail(kit, t, c, { look: "gold", color: col("#ffdf86"), edge: col("#c47e12"), power: 1.1, seed: 0.6 }, 0.12 * s);
    kit.fields.draw("glow", ground(at), { size: 1.7 * s, a: col("#ffe7a0"), b: col("#d98a12"), power: 0.7, alpha: held(t, HIT, HIT + 90, HIT + 260, HIT + 800), k: [0.3] });
    kit.fields.draw("sweep", { x: at.x, y: at.y + 0.05, z: at.z }, { size: c.w / 2, tall: c.d / 2, a: col("#fff6d2"), b: col("#ffc23a"), alpha: held(t, HIT + 40, HIT + 110, HIT + 520, HIT + 640) * 0.9, k: [part(t, HIT + 40, HIT + 620), c.w / 2, c.d / 2], over: true });
  } } };
  return { ...base, show: { length: 1500, cues: [[HIT, () => { smoke(kit, spot, 9 * more, { size: 0.62 * s, out: 1.3, up: 0.35 }, "#1b1c24", "#08080c", 0.62); sparks(kit, spot, 9, { to: -0.62, wide: 0.25, out: 3.4, up: 1, size: 0.8 * s }, "#f4f8ff", "#8ea4c8"); }]], draw(t) {
    trail(kit, t, c, { look: "smoke", color: col("#14151c") }, 0.34 * s, 190);
    shade(kit, at, 0, { ...c, w: c.w * 1.25, d: c.d * 1.2 }, held(t, HIT, HIT + 40, HIT + 300, HIT + 800) * 0.8);
    slash(kit, t, { at, way: -0.62, long: 1.35 * s, start: HIT - 10, ms: 70, fade: 260, width: 0.09 * s, high: at.y + 0.12, look: "blade", color: col("#e8f0ff"), edge: col("#6f86b4"), power: 1.3 });
    kit.fields.draw("scratch", ground(at), { size: 1.45 * s, tall: 0.3, turn: 0.62, a: col("#05060a"), b: col("#aab6cc"), alpha: mark(t, HIT, 450, 450) * 0.8, k: [easeOut(part(t, HIT, HIT + 70)), 1.35 * s, 0.03], seed: c.seed });
    recoil(t, c, HIT, 0.05, 0.9, 220);
  } } };
}
