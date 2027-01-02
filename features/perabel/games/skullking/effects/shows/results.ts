import type * as THREE from "three";
import { easeIn, easeOut, held, mix, part, smooth, spring } from "@/features/perabel/games/skullking/effects/core/ease";
import { col, ribbon, some, v3, type Cue, type Kit } from "@/features/perabel/games/skullking/effects/core/kit";
import { coins, glints, ripple, sparks } from "@/features/perabel/games/skullking/effects/core/spray";
import type { Scene } from "@/features/perabel/games/skullking/effects/scenes";
import { flash } from "@/features/perabel/games/skullking/effects/shows/common";

type Of<K extends Scene["kind"]> = Extract<Scene, { kind: K }>;
/** Where the numbers of a plate stand, and where its seal is pressed. */
export const NUMBERS = { x: 0.82, z: -0.27 }, CORNER = { x: 1.12, z: -0.5 }, POINTS = { x: 0.85, z: 0.24 };
const shred = (kit: Kit, x: number, z: number, count: number) => { for (let i = 0, n = kit.level.much(count, 3); i < n; i++) kit.send(i % 3 ? "dust" : "paper", { x: x + some(-0.5, 0.5), y: 0.7, z: z + some(-0.25, 0.25) }, { way: { x: some(-1, 1), y: some(0.4, 1.3), z: some(-0.8, 0.8) }, life: some(0.5, 1), size: some(0.025, 0.06), color: col("#f0dfb8"), fade: col("#b89a66"), alpha: 0.8, curve: "smoke", drag: 2, fall: 1.4, spin: some(-5, 5), rough: 0.3, solid: true }); };
/** Gold that leaves the seal and goes to the points of the player. */
const paid = (kit: Kit, x: number, z: number, count: number) => { for (let i = 0, n = kit.level.much(count, 6); i < n; i++) kit.send(i % 5 ? "mote" : "glint", { x: x + some(-0.9, 0.9), y: 0.75, z: z + some(-0.5, 0.3) }, { way: { x: some(-0.8, 0.8), y: some(0.5, 1.6), z: some(-0.9, 0.3) }, to: { x: x + POINTS.x, y: 0.6, z: z + POINTS.z }, pull: 2.2, life: some(0.6, 1.1), wait: i * 0.012, size: i % 5 ? some(0.02, 0.045) : 0.12, color: col("#ffe08a"), fade: col("#ff9d1e"), power: 1.6, curve: "drawn" }); };

/** What became of a bid, on the plate of its player. */
export function bid(kit: Kit, { at: [x, z], result }: Of<"bid">) {
  const seal = { x: x + CORNER.x, y: 0.72, z: z + CORNER.z }, number = { x: x + NUMBERS.x, z: z + NUMBERS.z }, points = { x: x + POINTS.x, z: z + POINTS.z };
  if (result === "miss") {
    // The wax tears, its pieces fall off, and the gold that was waiting goes out.
    kit.play({ length: 1500, cues: [[330, () => { for (let i = 0, n = kit.level.much(13, 5); i < n; i++) { const a = some(0, 6.28); kit.debris.send("wax", seal.x + Math.cos(a) * 0.15, 0.75, seal.z + Math.sin(a) * 0.15, { size: some(0.06, 0.13), life: some(0.8, 1.3), bounce: 0.25, rub: 0.5 }).way.set(Math.cos(a) * some(0.3, 1.1), some(0.6, 1.8), Math.sin(a) * some(0.3, 1) + 0.4); } }], [380, () => shred(kit, seal.x, seal.z, 8)]], draw(t) {
      const broken = easeOut(part(t, 200, 620), 2), gone = smooth(part(t, 950, 1450));
      kit.fields.draw("glow", { x: number.x, y: 0.68, z: number.z }, { size: 0.75, a: col("#ffdf9a"), b: col("#c8741a"), power: 0.4, alpha: held(t, 0, 90, 200, 600) * (0.8 + 0.2 * Math.sin(t / 19)), k: [0.1], over: true });
      kit.fields.draw("seal", seal, { size: 0.36, a: col("#a8101c"), b: col("#ff6a5c"), alpha: held(t, 0, 90, 99999, 999999) * (1 - gone), k: [1, broken, 0], seed: Math.round(x * 7 + z * 3 + 40), over: true });
    } });
    return;
  }
  const zero = result === "zero", GOLD = zero ? 950 : 430;
  const cues: Cue[] = [
    [GOLD, () => { kit.debris.send("iron", seal.x, 0.8, seal.z, { size: 0.05, life: 0.4 }); sparks(kit, seal, 13, { out: 2.6, up: 1.5, size: 0.8 }, "#fff3c0", "#ffab2a"); shred(kit, seal.x, seal.z, 10); }],
    [GOLD + 30, () => glints(kit, { x, y: 0.7, z }, 34, { out: 1.1, up: 0.9 }, 1.1, "#ffd25e", 0.5)],
    [GOLD + 380, () => paid(kit, x, z, 30)], [GOLD + 520, () => coins(kit, { ...points, y: 0.6 }, 5, { out: 0.9, up: 2.4, size: 0.85 }, 1)],
  ];
  if (zero) cues.push([GOLD + 120, () => { ripple(kit, { x, z }, 1.5, 0, "#ffd88a", 0.9); ripple(kit, { x, z }, 2, 0.2, "#ffcf6a", 0.9); }]);
  kit.play({ length: GOLD + 1500, cues, draw(t) {
    if (zero) {
      // A small ship passes through the fog without touching a rock.
      const clear = held(t, 0, 200, 820, 1250);
      kit.fields.draw("fog", { x, y: 0.62, z: z - 0.15 }, { size: 1.9, tall: 1.15, a: col("#7f98ac"), b: col("#d6e6ee"), alpha: clear * 0.85, k: [1, 0.25, 0.02, 0.1 + 0.9 * smooth(part(t, 720, 1200))], seed: 1, over: true });
      kit.fields.draw("ship", { x, y: 0.7, z: z - 0.28 }, { size: 1.3, tall: 0.75, a: col("#0e1c2a"), b: col("#ffcf7a"), alpha: held(t, 80, 260, 800, 1050), k: [mix(-1.05, 1.05, smooth(part(t, 60, 1050))), 1, 0.05 * Math.sin(t / 150)], over: true });
      kit.fields.draw("compass", { x, y: 0.78, z: z - 0.1 }, { size: 0.58, a: col("#f0b64a"), b: col("#4a2708"), alpha: held(t, GOLD - 120, GOLD + 60, GOLD + 620, GOLD + 950), k: [1.5708 + (1 - part(t, GOLD - 120, GOLD + 420)) ** 2 * 5, 1, easeOut(part(t, GOLD - 120, GOLD + 260))], over: true });
    } else for (const side of [-1, 1]) {
      // Light comes from the tricks and from the bid, and meets between them.
      const head = easeIn(part(t, 40, 330), 1.6);
      ribbon(kit, 14, (u, p) => { const k = Math.max(0, head - 0.5 * (1 - u)); p.set(number.x + side * 0.95 * (1 - k), 0.74, number.z + Math.sin(k * 3.14) * 0.16 * side); }, { look: "gold", color: col("#fff0b8"), edge: col("#ffa21e"), width: 0.09, alpha: held(t, 40, 120, 330, 430), power: 1.5, flat: true });
    }
    if (!zero) flash(kit, t, 330, number, "#ffc24a", 0.9, 360, 0.45);
    const down = easeIn(part(t, GOLD - 180, GOLD), 2.4), pressed = spring(part(t, GOLD, GOLD + 260), 2, 6);
    if (t > GOLD - 180) {
      const size = 0.4 * mix(2.2, 1, down);
      kit.fields.draw("shade", { x: seal.x + (1 - down) * 0.25, y: 0.69, z: seal.z + (1 - down) * 0.3 }, { size: size * 1.1, a: col("#000000"), alpha: 0.45 * down * (1 - part(t, GOLD + 1150, GOLD + 1450)), k: [0.6], over: true });
      kit.fields.draw("seal", { ...seal, y: 0.74 + (1 - down) * 0.9 }, { size, a: col("#e6a32c"), b: col("#fff0b0"), alpha: part(t, GOLD - 180, GOLD - 100) * (1 - part(t, GOLD + 1150, GOLD + 1450)), k: [Math.max(0.2, pressed), 0, 1], seed: 3, over: true });
    }
    flash(kit, t, GOLD, seal, "#ffc24a", 0.75, 260, 0.6);
    kit.fields.draw("sweep", { x, y: 0.72, z }, { size: 1.22, tall: 0.53, a: col("#fff3cf"), b: col("#ffc24a"), power: 0.7, alpha: held(t, GOLD + 60, GOLD + 140, GOLD + 420, GOLD + 560), k: [part(t, GOLD + 60, GOLD + 560), 1.22, 0.53], over: true });
  } });
}

/** A rope of gold between two players who share a chest. */
export function pact(kit: Kit, { from: [ax, az], to: [bx, bz], end }: Of<"pact">) {
  const long = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / long, nz = (bx - ax) / long, mx = (ax + bx) / 2, mz = (az + bz) / 2, sag = Math.min(0.5, long * 0.07), seed = ax + bz;
  // It hangs towards the middle of the table.
  const side = nx * mx + nz * mz > 0 ? -1 : 1, mid = { x: mx + nx * sag * side, z: mz + nz * sag * side };
  const lay = (k: number, t: number, p: THREE.Vector3, loose = 0) => { const s = Math.sin(Math.PI * k), off = side * s * (sag + Math.sin(t / 130 + k * 9 + seed) * (0.05 + loose * 0.14)); return p.set(mix(ax, bx, k) + nx * off, 0.62 + s * 0.3, mix(az, bz, k) + nz * off); }, spot = v3();
  const made = end === "made", lost = end === "lost", BREAK = 760, OPEN = 560, LENGTH = made ? 1700 : 2500;
  const cues: Cue[] = [[made ? 420 : 200, () => { for (const [x, z] of [[ax, az], [bx, bz]]) glints(kit, { x, y: 0.7, z }, 9, { out: 0.8, up: 0.7 }, 0.4, "#ffd25e", 0.25); }]];
  if (lost) cues.push([BREAK, () => {
    for (let i = 0, n = kit.level.much(20, 6); i < n; i++) kit.send("fibre", { x: mid.x + some(-0.2, 0.2), y: 0.9, z: mid.z + some(-0.2, 0.2) }, { way: { x: some(-1.4, 1.4), y: some(0.3, 1.5), z: some(-1.4, 1.4) }, life: some(0.7, 1.4), size: some(0.05, 0.1), color: col("#c99a4c"), fade: col("#5a3f1c"), curve: "solid", fall: 1.8, drag: 1.6, spin: some(-5, 5), rough: 0.3, solid: true, bounce: 0.05 });
  }]);
  if (end === "paid") cues.push([OPEN, () => { for (const [n, [x, z]] of [[ax, az], [bx, bz]].entries()) for (let i = 0, c = kit.level.much(9, 5); i < c; i++) { const a = some(0, 6.28), one = kit.debris.send("coin", mid.x, 0.9, mid.z, { size: some(0.16, 0.2), life: 2, goal: v3(x + POINTS.x * 0.6 + some(-0.3, 0.3), 0.6, z + some(-0.1, 0.3)), leave: 0.25 + i * 0.05 + n * 0.02, fly: 0.6, high: some(0.7, 1.4) }); one.way.set(Math.cos(a) * 0.8, some(2.4, 3.6), Math.sin(a) * 0.8); } glints(kit, { ...mid, y: 0.9 }, 18, { out: 1.2, up: 1.2 }, 0.4); }], [OPEN + 1000, () => { for (const [x, z] of [[ax, az], [bx, bz]]) { glints(kit, { x, y: 0.7, z }, 12, { out: 1, up: 0.8 }, 0.7, "#ffd25e", 0.2); } }]);
  kit.play({ key: made ? undefined : `pact-${seed}`, length: LENGTH, cues, draw(t) {
    const grow = smooth(part(t, 0, made ? 460 : 240)), torn = lost ? part(t, BREAK, BREAK + 420) : 0, fade = 1 - smooth(part(t, LENGTH - 420, LENGTH)), tint = lost ? 1 - 0.75 * smooth(part(t, 260, BREAK)) : 1, tight = lost ? part(t, 300, BREAK) * (1 - Number(t > BREAK)) : 0;
    // It grows from both ends, and when it breaks both halves snap back.
    for (const half of [0, 1]) {
      const reach = 0.5 * grow * (1 - 0.72 * easeOut(torn));
      if (fade <= 0 || reach <= 0) continue;
      const draw = (u: number, p: THREE.Vector3, lift = 0) => { const k = u * reach; lay(half ? 1 - k : k, t, p, torn); p.y += lift - torn * u * 0.5; if (torn) { const curl = Math.sin(u * 7 - t / 60) * u * torn * 0.35; p.x += nx * curl; p.z += nz * curl; } if (tight) { p.x += Math.sin(t / 7 + u * 30) * 0.012 * tight; } };
      ribbon(kit, 20, (u, p) => { draw(u, p, -0.5); p.x += 0.1; p.z += 0.1; }, { look: "smoke", color: col("#000000"), width: 0.07, alpha: 0.35 * fade, flat: true });
      ribbon(kit, 26, draw, { look: "rope", color: col(lost && t > BREAK * 0.7 ? "#9a7434" : "#ffc95e"), edge: col("#6e3f0c"), width: 0.062, alpha: fade, flat: true });
      ribbon(kit, 26, (u, p) => draw(u, p, 0.03), { look: "gold", color: col("#fff2c0"), edge: col("#ffa21e"), width: 0.13, alpha: fade * tint * (1 - torn), power: 1, flat: true, seed: half * 0.5 });
    }
    // What runs along it.
    if (!lost) for (let i = 0; i < 3; i++) { const k = (t / 700 + i / 3) % 1, p = lay(i % 2 ? 1 - k : k, t, spot); kit.fields.draw("glow", { x: p.x, y: p.y + 0.06, z: p.z }, { size: 0.3, a: col("#ffffff"), b: col("#ffb62e"), power: 1.1, alpha: fade * grow * Math.sin(Math.PI * k), k: [0.2], over: true }); }
    if (!made) {
      const come = spring(part(t, 120, 420), 2, 5) * (1 - smooth(part(t, LENGTH - 450, LENGTH - 120))), open = lost ? 0.32 * held(t, 260, 420, BREAK - 60, BREAK + 80) : spring(part(t, OPEN - 120, OPEN + 260), 2.2, 4.6), lit = lost ? 0 : held(t, OPEN - 80, OPEN + 60, LENGTH - 700, LENGTH - 350);
      kit.models.chest.draw(mid.x, 0.5, mid.z, 0.85 * come, 0, open, lost ? 1 : 1 - part(t, OPEN - 220, OPEN - 100));
      kit.fields.draw("glow", { ...mid, y: 1.1 }, { size: 1.1, a: col("#fff3c8"), b: col("#ffae28"), power: 0.5, alpha: lit, k: [0.05], over: true });
      kit.fields.draw("rays", { ...mid, y: 1.15 }, { size: 1.7, a: col("#ffe9b0"), b: col("#e0901c"), power: 0.45, alpha: lit, k: [9, t / 2400, 0.25], seed: 2, over: true });
    }
  } });
}
