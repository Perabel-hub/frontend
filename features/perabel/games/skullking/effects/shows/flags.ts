import { easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, GROUND, ground, lean, ribbon, some, Y, Z, type Coming, type Kit, type Moves } from "@/features/perabel/games/skullking/effects/core/kit";
import { glints } from "@/features/perabel/games/skullking/effects/core/spray";
import { shade } from "@/features/perabel/games/skullking/effects/shows/common";
import { BURN, ENTRY_MS } from "@/features/perabel/games/skullking/effects/timings";

function feathers(kit: Kit, at: { x: number; y: number; z: number }, count: number, s: number, wide = 0.7) {
  for (let i = 0, n = kit.level.much(count, 3); i < n; i++) { const a = some(0, 6.283); kit.send("feather", { x: at.x + Math.cos(a) * wide * s * some(0.2, 1), y: at.y + some(0, 0.5), z: at.z + Math.sin(a) * wide * s * some(0.2, 1) }, { way: { x: Math.cos(a) * some(0.3, 1.4), y: some(0.3, 1.3), z: Math.sin(a) * some(0.3, 1.1) }, life: some(1.3, 2.3), wait: some(0, 0.2), size: some(0.12, 0.21) * s, color: col("#fbfaf4"), fade: col("#d8e2ee"), curve: "solid", fall: 0.9, drag: 1.9, rough: 0.5, spin: some(-1.6, 1.6), wind: [0.5, -0.1], bounce: 0, solid: true }); }
}
/** Air that is only seen by the light lines in it. */
function breeze(kit: Kit, at: { x: number; z: number }, t: number, from: number, to: number, s: number, tone = "#dfeaf6") {
  for (let i = 0; i < 4; i++) { const u0 = part(t, from + i * 70, to), on = held(t, from + i * 70, from + i * 70 + 120, to - 160, to); ribbon(kit, 16, (u, p) => { const k = (u0 * 1.5 - 0.5 + u * 0.5) * 3.6 - 1.8; p.set(at.x + k * s, 0.3 + i * 0.32 + Math.sin(k * 2 + i) * 0.14, at.z + (i - 1.5) * 0.42 * s + Math.sin(k * 1.7 + i * 2) * 0.16); }, { look: "comet", color: col(tone), edge: col("#8da6c4"), width: 0.045, alpha: on * 0.35, power: 0.7, seed: i * 0.2 }); }
}
function wave(kit: Kit, at: { x: number; z: number }, t: number, from: number, to: number, s: number) {
  const up = smooth(part(t, from, from + 260)) * (1 - smooth(part(t, to - 260, to)));
  if (up < 0.01) return;
  const { all, uniforms } = kit.models.flag;
  all.visible = true;
  all.position.set(at.x - 0.62 * s, GROUND - (1 - up) * 1.4, at.z + 0.35 * s); all.scale.setScalar(s * (0.75 + 0.3 * up));
  // Leant far back, so that somebody who looks from above sees the cloth and not only its edge.
  all.rotation.set(-0.98, 0, Math.sin(t / 210) * 0.1 - 0.06);
  uniforms.wind.value = 0.75 + 0.3 * Math.sin(t / 260); uniforms.black.value = 0; uniforms.hang.value = 0.3 * (1 - up);
}
/** Somebody gives up: the card comes down like a leaf, and a white cloth is waved over it. */
export function flag(kit: Kit, c: Coming): Moves {
  const { at, from, size: s } = c, LAND = ENTRY_MS.flag;
  return { land: LAND, pose(t, to) {
    const u = part(t, 0, LAND), air = 1 - smooth(u), sway = Math.sin(u * Math.PI * 3) * air;
    to.at.lerpVectors(from, at, smooth(Math.min(1, u * 1.5)));
    to.at.y = at.y + air * 1.7 + Math.sin(Math.PI * u) * 0.35; to.at.x += sway * 0.7;
    lean(to.turn, Z, -sway * 0.75); lean(to.turn, Y, sway * 0.45);
  }, show: { length: 2700, cues: [[LAND - 30, () => feathers(kit, ground(at, 0.25), 9, s)], [LAND, () => { for (let i = 0, n = kit.level.much(8, 3); i < n; i++) kit.send("dust", ground(at, 0.1), { way: { x: some(-1, 1), y: some(0.1, 0.4), z: some(-1, 1) }, life: some(0.5, 0.9), size: some(0.15, 0.3), color: col("#e6ecf4"), alpha: 0.16, curve: "smoke", drag: 2.5, solid: true }); }]], draw(t) {
    if (t < LAND) shade(kit, at, 1.5 * (1 - part(t, 100, LAND)), c, part(t, 60, 260) * 0.32);
    breeze(kit, at, t, 120, LAND + 900, s);
    wave(kit, at, t, LAND - 160, LAND + 1750, s);
  } } };
}
/** The Tigress lets go of her hat and her colours: they come apart into cloth and feathers, and a white card floats down. */
export function furl(kit: Kit, c: Coming): Moves {
  const { at, size: s } = c, LAND = ENTRY_MS.furl, high = 1.2, done = BURN.wait + BURN.ms;
  return { land: LAND, pose(t, to) {
    const come = smooth(part(t, 0, 330)), down = smooth(part(t, done, LAND)), sway = Math.sin(part(t, done - 120, LAND) * 9) * (1 - down);
    to.at.lerpVectors(c.from, at, come);
    to.at.y = mix(c.from.y, at.y + high, come) * (1 - down) + at.y * down; to.at.x += sway * 0.3;
    lean(to.turn, Z, -sway * 0.35 + Math.sin(t / 160) * 0.05 * (1 - down)); to.size = 1 + 0.14 * come * (1 - down);
  }, show: { length: 3200, cues: [
    ...Array.from({ length: 6 }, (_, i): [number, () => void] => [BURN.wait + i * 95, () => { feathers(kit, { x: at.x, y: high, z: at.z }, 5, s, 0.85); glints(kit, { x: at.x, y: high + 0.1, z: at.z }, 5, { out: 0.7, up: 0.5, size: 0.9 * s }, 0.75 * s, "#a9d8ff", 0.1); }]),
    [LAND, () => feathers(kit, ground(at, 0.15), 5, s)],
  ], draw(t) {
    if (t < LAND) shade(kit, at, 1.2 * (1 - part(t, done, LAND)), c, part(t, 60, 300) * 0.42);
    breeze(kit, at, t, BURN.wait - 60, LAND + 700, s, "#cfe6ff");
    // Bands of white cloth that unwind from the card.
    for (let i = 0; i < 4; i++) { const a = i * 1.5708, on = held(t, BURN.wait + i * 60, BURN.wait + 200 + i * 60, done, LAND + 160), far = easeOut(part(t, BURN.wait + i * 60, LAND + 150), 2); ribbon(kit, 20, (u, p) => { const b = a + u * 1.9 + t / 420, r = (0.45 + u * (0.5 + 0.9 * far)) * s; p.set(at.x + Math.cos(b) * r, high * (1 - part(t, done, LAND + 150) * 0.9) + 0.12 - u * 0.4 + Math.sin(u * 6 - t / 90) * 0.1, at.z + Math.sin(b) * r); }, { look: "silk", color: col("#f4f3ec"), edge: col("#a9bdd4"), width: (u) => 0.16 * s * (0.5 + 0.5 * Math.sin(Math.PI * u)), alpha: on * 0.92, seed: i * 0.2 }); }
    kit.fields.draw("glow", { x: at.x, y: high - 0.2, z: at.z }, { size: 1.7 * s, a: col("#eaf6ff"), b: col("#5d9fe0"), power: 0.55, alpha: held(t, BURN.wait, BURN.wait + 200, done, LAND) * 0.8, k: [0.1] });
    wave(kit, at, t, LAND - 100, LAND + 1650, s);
  } } };
}
