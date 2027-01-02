import * as THREE from "three";
import { easeIn, easeOut, held, mix, part, smooth } from "@/features/perabel/games/skullking/effects/core/ease";
import type { Frames } from "@/features/perabel/games/skullking/effects/core/frames";
import { bolt, col, GROUND, ground, lean, ribbon, some, v3, Y, type Cue, type Kit, type Show } from "@/features/perabel/games/skullking/effects/core/kit";
import { createVerlet } from "@/features/perabel/games/skullking/effects/core/rope";
import { bubbles, drops, dust, embers, glints, ripple, smoke, souls, sparks, splinters, spray } from "@/features/perabel/games/skullking/effects/core/spray";
import { arms, FOAM, MURK } from "@/features/perabel/games/skullking/effects/shows/beasts";
import { flash, wave } from "@/features/perabel/games/skullking/effects/shows/common";
import { DUSK, helix, LAGOON, pearls } from "@/features/perabel/games/skullking/effects/shows/water";
import { SIREN_HIT, SIREN_MS, STRIKE_HIT, STRIKE_MS, SWALLOW_MS } from "@/features/perabel/games/skullking/effects/timings";
import type { Fighter } from "@/features/perabel/games/table-game/theatre";

type Battle = { by: Fighter; prey: Fighter[]; frames: Frames; land: () => void; /** The card that attacks. */ card: number };
type Made = { length: number; move: (t: number, waiting: boolean) => void; show: Show };
const HIT = STRIKE_HIT * STRIKE_MS, by1 = v3(), turned = new THREE.Quaternion(), spot = v3(), goal = v3();
/** A moment in which the hands stop, and after which everything catches up again. */
const beat = (t: number, stop: number) => t < HIT ? t : t < HIT + stop ? HIT : mix(HIT, STRIKE_MS, part(t, HIT + stop, STRIKE_MS));
/** Each one who is caught, with the place where that happened and the way from the one who did it. */
function targets({ by, prey }: Battle) {
  return prey.map((one) => { const at = one.holder.position.clone(), from = by.holder.position, far = Math.hypot(at.x - from.x, at.z - from.z) || 1; return { one, at, far, x: (at.x - from.x) / far, z: (at.z - from.z) / far, way: Math.atan2(at.z - from.z, at.x - from.x), size: one.w / 1.3, here: () => Math.hypot(one.holder.position.x - at.x, one.holder.position.z - at.z) < 0.2 }; });
}
type Target = ReturnType<typeof targets>[number];
/** Somebody who was hit is thrown back, shivers and stays. */
function reel(frames: Frames, { one, x, z }: Target, since: number, { push = 0.3, lift = 0, shiver = 0.2, ms = 520 }: { push?: number; lift?: number; shiver?: number; ms?: number } = {}) {
  if (since < 0) return;
  const t = Math.min(1, since / ms), away = Math.sin(Math.PI * Math.min(1, t * 1.35)) * push;
  frames.shift(one, by1.set(x * away, Math.sin(Math.PI * t) * lift, z * away), turned.setFromAxisAngle(Y, Math.sin(t * 20) * shiver * (1 - t)));
}

/** A net of rope with a lead line at its rim. It is thrown open, falls over its prey and is pulled together. */
function net(kit: Kit, battle: Battle): Made {
  const { by, frames, land } = battle, marks = targets(battle), wide = kit.level.tier === "low" ? 7 : kit.level.tier === "medium" ? 9 : 11;
  const nets = marks.map(({ at, size, one }) => {
    const rope = createVerlet(wide * wide), step = one.w * 1.5 / (wide - 1), top = at.y + 0.09;
    for (let i = 0; i < wide * wide; i++) { const col1 = i % wide, row = Math.floor(i / wide); if (col1) rope.tie(i - 1, i, step); if (row) rope.tie(i - wide, i, step); }
    return { rope, step, top, size, thrown: false, before: 0 };
  });
  return { length: marks.length * STRIKE_MS + 1500, move(raw, waiting) {
    if (waiting) return;
    const hop = Math.floor(raw / STRIKE_MS), mark = marks[hop];
    if (mark) {
      const t = raw - hop * STRIKE_MS, back = held(t, 0, 130, 130, 190), throws = held(t, 130, 200, 290, 520);
      frames.shift(by, by1.set(mark.x * (throws * 0.5 - back * 0.3), 0.55 * held(t, 0, 130, 300, 560), mark.z * (throws * 0.5 - back * 0.3)), turned.setFromAxisAngle(goal.set(-mark.z, 0, mark.x), back * 0.45 - throws * 0.4));
    } else frames.rest(by);
    // She struggles in it until it is tight.
    marks.forEach((one, i) => { const since = raw - i * STRIKE_MS - HIT; if (since >= 0) { reel(frames, one, since, { push: 0.16, lift: 0.12, shiver: 0.28, ms: 760 }); } });
  }, show: { length: marks.length * STRIKE_MS + 1500, cues: marks.flatMap((mark, i): Cue[] => [
    [i * STRIKE_MS + 140, () => dust(kit, by.holder.position, 5, { to: mark.way, out: 1.4, size: 0.6 })],
    [i * STRIKE_MS + HIT, () => { land(); kit.shake(0.045, 240, mark); dust(kit, mark.at, 14, { out: 1.5, size: 0.8 }, "#b9a182", 0.28); drops(kit, ground(mark.at, 0.25), 24, { out: 1.8, up: 2, size: 0.9 * mark.size }, LAGOON.light, 0.4, 0.4); splinters(kit, mark.at, 5, { out: 1.6, up: 1.7, size: 0.6 }); }],
    [i * STRIKE_MS + HIT + 260, () => { dust(kit, mark.at, 6, { out: 0.7, size: 0.5 }); bubbles(kit, ground(mark.at, 0.2), 6, { up: 0.6 }, 0.5); }],
  ]), draw(raw) {
    marks.forEach((mark, i) => {
      const t = raw - i * STRIKE_MS - 150, made = nets[i], { rope, step, top, size } = made, count = wide * wide;
      if (t < 0) return;
      const from = by.holder.position, seconds = HIT - 150;
      if (!made.thrown) {
        made.thrown = true;
        // It leaves the hand as a bundle, and its rim flies apart while it is in the air.
        for (let n = 0; n < count; n++) { const u = n % wide / (wide - 1) - 0.5, v = Math.floor(n / wide) / (wide - 1) - 0.5, a = 0.25, full = step * (wide - 1), spin = 0.6; goal.set(mark.at.x + (u * Math.cos(spin) - v * Math.sin(spin)) * full, top + 0.35 - (u * u + v * v) * 0.7, mark.at.z + (u * Math.sin(spin) + v * Math.cos(spin)) * full); spot.set(from.x + u * full * a, 0.95 + some(-0.05, 0.05), from.z + v * full * a); const s = seconds / 1000; rope.put(n, spot, goal.sub(spot).divideScalar(s).add(by1.set(0, 9 * s / 2 + 0.6, 0))); }
      }
      const gap = Math.min(0.05, Math.max(0, t - made.before) / 1000), tight = smooth(part(t, seconds + 110, seconds + 420)), hw = mark.one.w * 0.52, hd = mark.one.w * 0.72;
      made.before = t;
      rope.step(gap, { fall: 10, drag: t > seconds ? 0.14 : 0.004, floor: 0.05, rounds: t > seconds ? 5 : 1, push(n, p) {
        // The card is in the way, and a line in the rim pulls it together around it.
        const x = p.x - mark.at.x, z = p.z - mark.at.z;
        if (Math.abs(x) < hw && Math.abs(z) < hd && p.y < top) p.y = top;
        if (t < seconds) return null;
        // Its knots keep their order over her, and the whole of it is drawn in until it is tight.
        const u = n % wide / (wide - 1) - 0.5, v = Math.floor(n / wide) / (wide - 1) - 0.5, wideX = mix(3.1, 2.3, tight) * hw, wideZ = mix(2.9, 2.25, tight) * hd;
        return goal.set(mark.one.holder.position.x - mark.at.x + (u * 0.98 - v * 0.17) * wideX - x, 0, mark.one.holder.position.z - mark.at.z + (u * 0.17 + v * 0.98) * wideZ - z).multiplyScalar(90);
      } });
      const alpha = mark.here() ? 1 - part(raw, marks.length * STRIKE_MS + 900, marks.length * STRIKE_MS + 1450) : 0, look = { look: "rope" as const, color: col("#d8b276"), edge: col("#4b3016"), alpha };
      for (let n = 0; n < wide; n++) for (const across of [true, false]) { const rim = !n || n === wide - 1; ribbon(kit, wide, (u, p) => { const k = Math.round(u * (wide - 1)); p.copy(rope.at[across ? n * wide + k : k * wide + n]); }, { ...look, width: (rim ? 0.032 : 0.017) * size, seed: n * 0.07 }); }
      // Leads at the rim, which make it heavy.
      if (alpha > 0) for (const n of [0, wide - 1, count - wide, count - 1, (wide - 1) / 2, count - 1 - (wide - 1) / 2]) kit.fields.draw("shade", { x: rope.at[n].x, y: rope.at[n].y + 0.05, z: rope.at[n].z }, { size: 0.062 * size, a: col("#39332c"), alpha, k: [0.25], over: true });
      wave(kit, raw - i * STRIKE_MS, HIT, mark.at, 1.5, { ms: 260, strength: 0.35 });
    });
  } } };
}

/** The hand of a ghost: its wrist, and five fingers that are bent more or less. `f` points from the wrist to the tips. */
function hand(kit: Kit, at: THREE.Vector3, f: number, size: number, bent: number, alpha: number, seed: number) {
  const cx = Math.cos(f), cz = Math.sin(f);
  kit.fields.draw("glow", { x: at.x, y: at.y, z: at.z }, { size: 0.55 * size, a: col("#c8ffe0"), b: col("#12a873"), power: 0.7, alpha: alpha * 0.9, k: [0.1], over: true });
  for (let i = 0; i < 5; i++) {
    const spread = (i - 2) * 0.33 + (i ? 0 : -0.45), long = [0.62, 0.95, 1.08, 1, 0.8][i] * size;
    ribbon(kit, 12, (u, p) => { const a = f + spread * (0.55 + 0.45 * u) - spread * 0.5 * u * bent, r = (0.14 + u * (1 - bent * 0.3)) * long, side = (i - 2) * 0.09 * size * (1 - u); p.set(at.x + Math.cos(a) * r - cz * side, at.y + Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) * 0.32 * size - u * u * (0.35 + bent * 0.5) * size, at.z + Math.sin(a) * r + cx * side); }, { look: "flame", color: col("#b6ffd8"), edge: col("#0c9468"), width: (u) => size * 0.13 * (1 - u * 0.82) * (1 + 0.45 * Math.max(0, Math.sin(u * 9.4))), alpha, power: 1.05, seed: seed + i * 0.17 });
  }
  ribbon(kit, 8, (u, p) => { const r = -0.9 * (1 - u) * size; p.set(at.x + cx * r, at.y + (1 - u) * 0.15, at.z + cz * r); }, { look: "soul", color: col("#9dffcb"), edge: col("#0a7a5a"), width: (u) => 0.3 * size * (0.3 + 0.7 * u), alpha: alpha * 0.8, seed });
}
/** The ghostly hand of the king tears the pirates, each in another direction, and what it takes from them flies back to him. */
function claw(kit: Kit, battle: Battle): Made {
  const { by, frames, land } = battle, marks = targets(battle), many = marks.length > 1, full = marks.length * STRIKE_MS, TURNS = [0, 1.05, 0.52, 1.5], FLIP = [1, -1, 1, -1], from = v3(), to = v3(), king = by.holder.position;
  return { length: full + 1500, move(raw, waiting) {
    if (waiting) return;
    const hop = Math.floor(raw / STRIKE_MS), mark = marks[Math.min(hop, marks.length - 1)], up = held(raw, 0, 160, full - 160, full + 140), t = beat(raw - Math.min(hop, marks.length - 1) * STRIKE_MS, 42), strikes = hop < marks.length ? held(t, 150, HIT, HIT + 30, HIT + 200) : 0;
    frames.shift(by, by1.set(mark.x * strikes * 0.35, up * 0.75 + Math.sin(raw / 90) * 0.02 * up, mark.z * strikes * 0.35), turned.setFromAxisAngle(goal.set(-mark.z, 0, mark.x), up * 0.12 - strikes * 0.34));
    marks.forEach((one, i) => reel(frames, one, raw - i * STRIKE_MS - HIT - 40, { push: 0.36, lift: 0.16, shiver: 0.24 }));
  }, show: { length: full + 1500, cues: marks.flatMap((mark, i): Cue[] => {
    const at = i * STRIKE_MS + HIT, less = many ? 0.62 : 1, cut = 2.1 + TURNS[i % 4] * FLIP[i % 4];
    return [
      [i * STRIKE_MS + 20, () => souls(kit, ground(king, 0.5), 4 * less + 1, { to: mark.way, out: 1.1, up: 0.7, size: 0.8 }, 0.35)],
      [at, () => { land(); kit.shake(0.085, 300, mark); kit.freeze(42); sparks(kit, ground(mark.at, 0.2), 22 * less, { to: cut, wide: 0.45, out: 4.6, up: 1.5 }, "#e6ffe9", "#25d488"); embers(kit, ground(mark.at, 0.15), 22 * less, { out: 2, up: 1.6, size: 0.9 }, "#8dffc0", "#0b6c52"); splinters(kit, mark.at, 9 * less, { to: cut, wide: 0.7, out: 2.4, up: 2.2, size: 0.8 }); smoke(kit, ground(mark.at, 0.15), 5 * less, { out: 1, size: 0.7 }, "#122420", "#040706", 0.45); }],
      // What was alive in him goes back to the king.
      [at + 90, () => { for (let n = 0, count = kit.level.much(8 * less, 3); n < count; n++) kit.send("soul", { x: mark.at.x + some(-0.4, 0.4), y: 0.25, z: mark.at.z + some(-0.5, 0.5) }, { way: { x: some(-0.6, 0.6), y: some(0.8, 1.9), z: some(-0.6, 0.6) }, to: { x: king.x, y: 0.5, z: king.z }, pull: 2.6, life: some(0.55, 0.95), wait: some(0, 0.2), size: some(0.17, 0.28), color: col("#4dffa6"), fade: col("#c8ffe2"), power: 1, alpha: 0.85, curve: "drawn" }); }],
    ];
  }), draw(raw) {
    const aura = held(raw, 0, 200, full, full + 420);
    kit.dim(aura * 0.3);
    kit.fields.draw("rim", ground(king, GROUND + 0.01), { size: 2, a: col("#35f29a"), b: col("#6a48e8"), power: 0.85, alpha: aura * 0.85, k: [1.05, 0.9], seed: 3 });
    kit.lamp({ x: king.x, y: 1.2, z: king.z }, col("#35f29a"), 13 * aura);
    marks.forEach((mark, i) => {
      const t = beat(raw - i * STRIKE_MS, 42), { at, size, way } = mark, cut = 2.1 + TURNS[i % 4] * FLIP[i % 4];
      if (raw < i * STRIKE_MS) return;
      if (raw < (i + 1) * STRIKE_MS) {
        const reach = easeOut(part(t, 30, 190), 2), tear = smooth(part(t, 205, HIT + 45)), gone = part(t, HIT + 40, HIT + 250), sx = Math.cos(cut), sz = Math.sin(cut);
        // It reaches out over the pirate, and is then dragged through him.
        from.set(king.x + (at.x - king.x) * reach - sx * 0.85 * size * reach, 1.15 - 0.35 * tear, king.z + (at.z - king.z) * reach - sz * 0.85 * size * reach);
        to.set(at.x + sx * 0.55 * size, 0.62, at.z + sz * 0.55 * size);
        from.lerp(to, tear);
        hand(kit, from, mix(way, cut, 0.55 * reach), 1.15 * size * (0.55 + 0.45 * reach), 0.25 + 0.65 * tear, part(t, 20, 110) * (1 - gone), i * 0.3);
      }
      const since = raw - i * STRIKE_MS, seen = mark.here() ? 1 - part(raw, full + 700, full + 1300) : 0, torn = easeOut(part(since, HIT - 25, HIT + 70), 2), turn = -(cut - 2.1), y = mark.one.holder.position.y + 0.06;
      if (since > HIT - 25 && seen) {
        kit.fields.draw("claw", { x: at.x, y, z: at.z }, { size: 0.98 * size, turn, a: col("#02110c"), b: col("#2a8a63"), alpha: seen, k: [torn], over: true, seed: i });
        kit.fields.draw("clawheat", { x: at.x, y: y + 0.01, z: at.z }, { size: 0.98 * size, turn, a: col("#e2fff0"), b: col("#1fdc88"), power: 1.5, alpha: (1 - part(since, HIT + 60, HIT + 900) * 0.8) * seen, k: [torn, 1], over: true });
      }
      flash(kit, since, HIT, at, "#35f29a", 1.7 * size, 200, 1.2);
      wave(kit, since, HIT, at, 2 * size, { ms: 300, strength: 0.7 });
      // A chain of light ties everyone whom he has already taken.
      if (many && since > HIT) { const next = i + 1 < marks.length && raw > (i + 1) * STRIKE_MS + 120 ? marks[i + 1].at : king, on = held(since, HIT, HIT + 120, full - i * STRIKE_MS, full - i * STRIKE_MS + 320); ribbon(kit, 16, (u, p) => { p.lerpVectors(at, next, u); p.y = 0.25 + Math.sin(Math.PI * u) * 0.35 + Math.sin(raw / 40 + u * 9) * 0.02; }, { look: "chain", color: col("#3c8f70"), edge: col("#4dffa6"), width: 0.07, alpha: on, seed: 0.3 }); if (on > 0.3 && kit.level.tier !== "low") bolt(kit, goal.set(at.x, 0.3, at.z), to.set(next.x, 0.35, next.z), { color: col("#d8ffe8"), edge: col("#25d488"), width: 0.055, alpha: on * 0.7, wild: 0.09, branches: 0, seed: i + 2 }); }
    });
  } } };
}

/** Two ropes of water wind round the king, his curse goes up in steam, and his crown breaks. */
function swirl(kit: Kit, battle: Battle): Made {
  const { by, frames, land, card } = battle, marks = targets(battle), sea = card === 68 ? DUSK : LAGOON, mark = marks[0], { at, size } = mark, her = by.holder.position, turn = card === 68 ? -1 : 1;
  return { length: marks.length * STRIKE_MS + 1900, move(raw, waiting) {
    if (waiting) return;
    const t = beat(raw, 45), up = held(raw, 0, 170, 420, 680), close = smooth(part(raw, 60, HIT));
    frames.shift(by, by1.set(mark.x * up * 0.3, up * 0.8, mark.z * up * 0.3), turned.setFromAxisAngle(Y, turn * Math.sin(up * 1.5) * 0.35));
    // He is lifted and turned by the water before it breaks over him.
    const since = raw - HIT;
    if (since < 45) frames.shift(mark.one, by1.set(Math.sin(t / 24) * 0.035 * close, close * 0.55, Math.cos(t / 21) * 0.035 * close), turned.setFromAxisAngle(Y, turn * close * 0.55)); else { const u = Math.min(1, (since - 45) / 620), left = (1 - u) ** 2; frames.shift(mark.one, by1.set(mark.x * Math.sin(Math.PI * u) * 0.24, 0.55 * left * Math.cos(u * 4), mark.z * Math.sin(Math.PI * u) * 0.24), turned.setFromAxisAngle(Y, turn * 0.55 * left * Math.cos(u * 11))); }
  }, show: { length: marks.length * STRIKE_MS + 1900, cues: [
    [10, () => { ripple(kit, her, 1.1, 0, sea.light); glints(kit, ground(her, 0.5), 10, { out: 0.8, up: 0.8 }, 0.5, sea.light, 0.15); }],
    [120, () => { bubbles(kit, ground(at, 0.1), 16, { up: 1.5, size: 1.1 }, 0.8, sea.light); embers(kit, ground(at, 0.3), 12, { out: 0.8, up: 1.4 }, "#ff9a4a", "#8a1408"); }],
    [HIT, () => {
      land(); kit.shake(0.11, 420); kit.freeze(45);
      drops(kit, ground(at, 0.35), 80, { out: 3, up: 3.6, size: 1.1 * size }, sea.light, 0.3, 0.5); spray(kit, ground(at, 0.3), 12, { out: 1.9, up: 1.3, size: 1.1 }, "#f3ffff", 0.3);
      // His crown.
      for (let i = 0, n = kit.level.much(14, 6); i < n; i++) { const a = i / n * 6.283; kit.debris.send(i % 4 ? "iron" : "gem", at.x + Math.cos(a) * 0.3, 1.2, at.z - 0.35 + Math.sin(a) * 0.3, { size: some(0.1, 0.17), life: some(0.9, 1.5), bounce: 0.4, color: col(i % 4 ? "#ffc24a" : "#ff2038") }).way.set(Math.cos(a) * some(1.2, 2.8), some(1, 2.8), Math.sin(a) * some(1.2, 2.8)); }
    }],
    // Cold water on what burned in him.
    [HIT + 70, () => smoke(kit, ground(at, 0.4), 13, { out: 0.9, up: 2, size: 1.05 }, "#eef7f7", "#9fb4bb", 0.36)],
    [HIT + 480, () => { ripple(kit, at, 1.5, 0, sea.light, 0.9); drops(kit, ground(at, 0.2), 6, { out: 0.8, up: 1 }, sea.light, 1); }],
  ], draw(raw) {
    const t = beat(raw, 45), grow = easeOut(part(t, 40, HIT - 20), 2), on = held(raw, 30, 140, HIT + 140, HIT + 520), tone = col(sea.jet), foam = col(sea.foam), gone = part(raw, HIT + 500, HIT + 1700);
    kit.fields.draw("pool", ground(at), { size: 2.6 * size, a: col(sea.deep), b: col(sea.light), alpha: 1 - part(raw, HIT + 1300, HIT + 1900), k: [1.5 * size * easeOut(part(raw, 20, HIT), 2), turn * 5 * (1 - gone), 0.7, gone], seed: 4 });
    for (let i = 0; i < 2; i++) helix(kit, at, { r: (1.25 - 0.35 * grow) * size, high: 2 * size, turns: 1.5 * turn, phase: i * 3.1416 + turn * t / 95, width: 0.2 * size, color: i ? col(sea.light) : tone, edge: foam, alpha: on, grow, thin: 0.5, seed: 0.1 + i * 0.45, count: 48 });
    // The water comes from her.
    for (let i = 0; i < 2; i++) ribbon(kit, 24, (u, p) => { const k = Math.min(1, u * part(t, 20, 200) * 1.02); p.lerpVectors(her, at, k); const off = Math.sin(k * 7 + t / 60 + i * 3.14) * 0.22 * Math.sin(Math.PI * k); p.x += -mark.z * off; p.z += mark.x * off; p.y = 0.75 + Math.sin(Math.PI * k) * 0.5 - k * 0.35; }, { look: "water", color: tone, edge: foam, width: (u) => 0.13 * (0.5 + 0.5 * u), alpha: held(t, 20, 90, HIT, HIT + 130), seed: i * 0.3 + 0.2 });
    const crowned = held(raw, 20, 130, HIT - 2, HIT + 2);
    if (crowned > 0.02) kit.models.crown.draw(at.x + Math.sin(raw / 17) * 0.02, 1.15 + 0.1 * grow, at.z - 0.35 * size, 0.85 * size * crowned, raw / 320, -0.95);
    kit.fields.draw("eyes", { x: at.x, y: 1, z: at.z + 0.1 }, { size: 0.55 * size, a: col("#ffb061"), b: col("#ff2a0c"), power: 1.4, alpha: held(raw, 0, 90, HIT - 60, HIT + 60) * (0.6 + 0.4 * Math.sin(raw / 13)), k: [1, 1], over: true });
    for (const [when, much] of [[HIT, 1], [HIT + 110, 0.7], [HIT + 230, 0.45]]) wave(kit, raw, when, at, 2.9 * size, { ms: 480, strength: much, color: sea.light, thick: 0.05, ragged: 0.03, power: 0.8 * much });
    const v = part(raw, HIT, HIT + 480);
    if (v > 0 && v < 1) kit.models.splashes.draw(ground(at), { size: (0.8 + 0.9 * v) * size, high: 1.7 * Math.sin(Math.PI * Math.sqrt(v)) * size, out: 1 * size, torn: part(v, 0.3, 1), color: tone, foam, seed: 6 });
    flash(kit, raw, HIT, at, sea.light, 2.1 * size, 240, 1.1);
    kit.lamp({ x: at.x, y: 1.4, z: at.z }, col(sea.light), 18 * on + 30 * held(raw, HIT, HIT + 15, HIT + 50, HIT + 300));
    kit.bend.pull({ x: at.x, y: 0.2, z: at.z }, 1.9 * size, turn * 0.5 * held(raw, 60, HIT - 40, HIT, HIT + 160)); kit.bend.water({ x: at.x, y: 0, z: at.z }, 1.6 * size, held(raw, HIT, HIT + 100, HIT + 500, HIT + 1200) * 0.8);
  } } };
}

/** The judgement of the deep: the sea itself answers the mermaid, and everybody else is struck at once. */
function siren(kit: Kit, battle: Battle): Made {
  const { by, frames, land, card } = battle, marks = targets(battle), sea = card === 68 ? DUSK : LAGOON, her = by.holder.position, s = by.w / 1.3, STOP = 55, BLOW = SIREN_HIT, LONG = SIREN_MS + 1700, turn = card === 68 ? -1 : 1, calm = v3(her.x, 0, her.z), rich = kit.level.tier === "low" ? 3 : 5;
  const jet = (i: number) => 700 + i * Math.min(90, 260 / marks.length);
  return { length: LONG, move(raw, waiting) {
    if (waiting) return;
    const up = smooth(part(raw, 60, 620)) * (1 - easeIn(part(raw, BLOW + 260, SIREN_MS - 120), 2));
    frames.shift(by, by1.set(0, up * 1.75 + Math.sin(raw / 210) * 0.05 * up, 0), turned.setFromAxisAngle(Y, turn * Math.sin(raw / 560) * 0.14 * up));
    for (const mark of marks) {
      const since = raw - BLOW - STOP, pulled = smooth(part(raw, 420, BLOW - 40));
      // They are drawn to her first, and then thrown off.
      if (since < 0) frames.shift(mark.one, by1.set(-mark.x * 0.16 * pulled + Math.sin(raw / 23 + mark.at.x) * 0.02 * pulled, 0.3 * pulled, -mark.z * 0.16 * pulled), turned.setFromAxisAngle(Y, turn * 0.12 * pulled));
      else { const u = Math.min(1, since / 760), out = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.5, left = (1 - u) ** 2; frames.shift(mark.one, by1.set(mark.x * out - mark.x * 0.16 * left, 0.3 * left + Math.sin(Math.PI * u) * 0.3, mark.z * out - mark.z * 0.16 * left), lean(turned.setFromAxisAngle(Y, Math.sin(u * 15) * 0.32 * left), goal.set(mark.z, 0, -mark.x), 0.5 * Math.sin(Math.PI * u) * left)); }
    }
  }, show: { length: LONG, stop: [BLOW, STOP], cues: [
    [20, () => { ripple(kit, her, 1.7, 0, sea.light, 0.8); ripple(kit, her, 2.5, 0.2, sea.light, 1); glints(kit, ground(her, 0.2), 20, { out: 0.5, up: 1.1 }, 1.1, sea.light, 0.6); }],
    [260, () => pearls(kit, ground(her, 0.2), 30, { r: 1.15 * s, turn: turn * 3.4, up: 1.25, rings: 2, life: 1.15 }, "#fffaf2")],
    [480, () => bubbles(kit, ground(her, 0.1), 24, { up: 1.9, size: 1.2 }, 1.3, sea.light)],
    ...marks.map((mark, i): Cue => [jet(i) + 190, () => { drops(kit, ground(mark.at, 0.5), 14, { out: 1.2, up: 1.2 }, sea.light, 0.3, 0.3); }]),
    [BLOW, () => {
      land(); kit.shake(0.23, 760); kit.freeze(STOP);
      for (const { at } of marks) { drops(kit, ground(at, 0.35), 140 / marks.length, { out: 3.2, up: 4.4, size: 1.2 }, sea.light, 0.22, 0.5); spray(kit, ground(at, 0.3), 22 / marks.length, { out: 2.2, up: 1.5, size: 1.3 }, sea.foam, 0.28); }
      drops(kit, ground(her, 0.9), 60, { out: 4.4, up: 2.6, size: 1.1 }, sea.foam, 0.2, 0.7); glints(kit, ground(her, 1.2), 26, { out: 3, up: 1 }, 0.5, "#fff6d8", 0.25);
    }],
    // Then it is still, and one last pearl falls.
    [SIREN_MS - 260, () => kit.send("pearl", { x: her.x + 0.95 * s, y: 2.3, z: her.z + 0.55 * s }, { life: 2, size: 0.1, color: col("#fff6ee"), fade: col("#dff2f6"), curve: "solid", fall: 7.5, bounce: 0.42, solid: true })],
    [SIREN_MS + 500, () => { ripple(kit, { x: her.x + 0.95 * s, z: her.z + 0.55 * s }, 0.9, 0, "#dffcff", 1); ripple(kit, { x: her.x + 0.95 * s, z: her.z + 0.55 * s }, 1.5, 0.2, "#dffcff", 1.1); }],
  ], draw(t) {
    const on = held(t, 40, 500, BLOW + 60, BLOW + 700), up = smooth(part(t, 60, 620)) * (1 - easeIn(part(t, BLOW + 260, SIREN_MS - 120), 2)), tone = col(sea.jet), light = col(sea.light), foam = col(sea.foam), gone = part(t, BLOW + 300, LONG - 200);
    kit.dim(held(t, 0, 520, BLOW - 20, BLOW + 30) * 0.72 + held(t, BLOW + 160, BLOW + 420, SIREN_MS + 200, LONG - 500) * 0.35);
    kit.fields.draw("pool", ground(calm), { size: 4.6, a: col(sea.deep), b: light, alpha: 1 - part(t, LONG - 800, LONG), k: [3.3 * easeOut(part(t, 0, 800), 2), turn * (1 + 3 * held(t, 300, 900, BLOW, BLOW + 500)), 0.5 + 0.9 * held(t, BLOW, BLOW + 30, BLOW + 300, BLOW + 900), gone], seed: 7 });
    kit.fields.draw("caustics", ground(calm, GROUND + 0.02), { size: 5, a: col("#ffffff"), b: light, power: 0.5, alpha: on, k: [4.3, 0.8] });
    for (const [size, high, way, from, kind] of [[2.15, GROUND + 0.03, 1, 120, 0], [1.45, 0.62, -1.7, 300, 0], [0.95, 1.2, 2.6, 460, 0]]) kit.fields.draw("sigil", { x: her.x, y: GROUND + 0.03 + high * up, z: her.z }, { size: size * s * (1 + 0.16 * held(t, BLOW, BLOW + 30, BLOW + 60, BLOW + 400)), a: foam, b: light, power: 1, alpha: held(t, from, from + 260, BLOW + 90, BLOW + 520) * (high > 1 ? 0.6 : 0.95), k: [part(t, from, from + 430), kind, turn * way * t / 1500, 1.5 * held(t, BLOW - 200, BLOW, BLOW + 40, BLOW + 320)], seed: 2, over: high > 0.5 });
    for (let i = 0; i < rich; i++) { const k = i / rich, r = (1.15 + 0.45 * (i % 2)) * s; helix(kit, her, { r, high: (2.5 + 0.5 * (i % 2)) * s, turns: turn * (i % 2 ? -1 : 1) * 1.15, phase: k * 6.283 + turn * (i % 2 ? -1 : 1) * t / 230, width: (i % 2 ? 0.11 : 0.19) * s, color: i % 2 ? light : tone, edge: foam, alpha: held(t, 200 + i * 50, 520, BLOW, BLOW + 240), grow: easeOut(part(t, 200 + i * 50, 900), 2), thin: 0.42, seed: k + 0.05, count: 44 }); }
    marks.forEach((mark, i) => {
      // A jet of its own for each of them.
      const start = jet(i), reach = easeIn(part(t, start, start + 210), 1.6), seen = held(t, start, start + 60, BLOW + 30, BLOW + 260), side = (i % 2 ? 1 : -1) * 0.5;
      for (let n = 0; n < 2; n++) ribbon(kit, 30, (u, p) => { const k = u * reach, off = (side + Math.sin(k * 9 - t / 55 + n * 3.14) * 0.16) * Math.sin(Math.PI * k); p.set(mix(her.x, mark.at.x, k) - mark.z * off, mix(1.9 * s, 0.45, k) + Math.sin(Math.PI * k) * 0.85, mix(her.z, mark.at.z, k) + mark.x * off); }, { look: "water", color: n ? light : tone, edge: foam, width: (u) => (n ? 0.1 : 0.19) * (0.5 + 0.7 * u) * mark.size, alpha: seen, seed: i * 0.21 + n * 0.4 });
      if (t > start + 200) helix(kit, mark.at, { r: 0.85 * mark.size, high: 1.1 * mark.size, turns: turn * 1.1, phase: turn * t / 110 + i, width: 0.15 * mark.size, color: tone, edge: foam, alpha: held(t, start + 200, start + 270, BLOW, BLOW + 130), grow: part(t, start + 200, BLOW - 60), seed: i * 0.3 + 0.2, count: 26 });
      const v = part(t, BLOW, BLOW + 560);
      if (v > 0 && v < 1) kit.models.splashes.draw(ground(mark.at), { size: (0.75 + 1.1 * v) * mark.size, high: 2.1 * Math.sin(Math.PI * Math.sqrt(v)) * mark.size, out: 1.2 * mark.size, torn: part(v, 0.3, 1), color: tone, foam, seed: i * 3 + 1 });
      flash(kit, t, BLOW, mark.at, sea.light, 1.7 * mark.size, 240, 0.7);
    });
    kit.fields.draw("rays", { x: her.x, y: 0.5, z: her.z }, { size: 4.6, a: foam, b: light, power: 0.3, alpha: held(t, 520, 900, BLOW + 60, BLOW + 400), k: [8, turn * t / 2600, 0.2], seed: 6 });
    kit.fields.draw("tide", ground(her, GROUND + 0.012), { size: 8.5, a: tone, b: light, alpha: Number(t >= BLOW), k: [7.6 * easeOut(part(t, BLOW, BLOW + 1000), 1.8), 1.9, 1 - part(t, BLOW + 600, BLOW + 1150)], seed: 5 });
    flash(kit, t, BLOW, her, sea.light, 3.4, 300, 0.8);
    wave(kit, t, BLOW, her, 7, { ms: 900, strength: 2 }); wave(kit, t, BLOW + 130, her, 5, { ms: 700, strength: 0.9 });
    kit.lamp({ x: her.x, y: 2.2, z: her.z }, light, 14 * on + 34 * Number(t >= BLOW) * (1 - part(t, BLOW, BLOW + 560)) ** 2);
    kit.bend.pull({ x: her.x, y: 0, z: her.z }, 3.4, turn * 0.34 * held(t, 260, 900, BLOW, BLOW + 120)); kit.bend.split(held(t, BLOW, BLOW + 15, BLOW + 60, BLOW + 300)); kit.bend.water({ x: her.x, y: 0, z: her.z }, 4.4, held(t, 300, 800, BLOW + 500, LONG - 500) * 0.55);
  } } };
}

/** The hole opens again below the kraken, and the whole trick goes round and round until it is gone. */
function swallow(kit: Kit, battle: Battle): Made {
  const at = battle.by.holder.position.clone(), all = [...battle.prey, battle.by].map(({ holder }, i) => ({ holder, a: Math.atan2(holder.position.z - at.z, holder.position.x - at.x), r: Math.hypot(holder.position.x - at.x, holder.position.z - at.z), y: holder.position.y, turn: holder.quaternion.clone(), i })), LONG = SWALLOW_MS, END = 1330, spot1 = ground(at, 0.1), count = kit.level.tier === "low" ? 5 : 8;
  return { length: LONG + 900, move(raw, waiting) {
    if (waiting) return;
    for (const { holder, a, r, y, turn, i } of all) {
      const own = !r || holder === battle.by.holder, u = own ? part(raw, 900, END + 40) : part(raw, 130 + i * 45, END - 120 + i * 35), gone = easeIn(u, 1.9), way = a - (2.4 * u + 7.5 * u ** 3.2), far = r * (1 - gone);
      holder.position.set(at.x + Math.cos(way) * far, y + Math.sin(Math.PI * Math.min(1, u * 1.6)) * 0.32 - easeIn(part(u, 0.72, 1), 2) * 1.6, at.z + Math.sin(way) * far);
      holder.quaternion.copy(turn); lean(holder.quaternion, Y, a - way); lean(holder.quaternion, goal.set(-Math.sin(way), 0, Math.cos(way)), -1.1 * part(u, 0.45, 1));
      holder.scale.setScalar(Math.max(0.001, u >= 1 ? 0.001 : 1 - 0.72 * easeIn(part(u, 0.5, 1), 2)));
    }
  }, show: { length: LONG + 900, cues: [
    [0, () => bubbles(kit, spot1, 16, { up: 0.5, size: 1.3 }, 1.3, MURK)],
    [140, () => kit.shake(0.05, 1200)],
    ...[300, 520, 740, 940, 1100].map((ms): Cue => [ms, () => { for (let n = 0, much = kit.level.much(13, 4); n < much; n++) { const a = some(0, 6.28), r = some(1.2, 2.5); kit.send(n % 3 ? "drop" : "smoke", { x: at.x + Math.cos(a) * r, y: some(0.08, 0.35), z: at.z + Math.sin(a) * r }, { to: { x: at.x, y: -0.2, z: at.z }, pull: 2.2, swirl: -3.6, life: some(0.5, 0.85), size: n % 3 ? some(0.03, 0.07) : 0.3, color: col(n % 3 ? FOAM : "#1c3540"), alpha: n % 3 ? 1 : 0.35, curve: "solid", solid: true }); } }]),
    [END, () => { battle.land(); kit.shake(0.17, 520); drops(kit, { ...spot1, y: 0.15 }, 80, { out: 2, up: 5.2, size: 1.2 }, MURK, 0.25, 0.3); spray(kit, spot1, 9, { out: 1.4, up: 1.6, size: 1.2 }, "#7fa3b0", 0.22); }],
    [END + 420, () => bubbles(kit, spot1, 7, { up: 0.6, size: 1.2 }, 0.5, FOAM)],
  ], draw(t) {
    const open = easeOut(part(t, 0, 380), 2) * (1 - smooth(part(t, END + 60, END + 620))), back = 1 - smooth(part(t, END - 130, END + 260));
    kit.dim(held(t, 0, 350, END, END + 700) * 0.6);
    kit.fields.draw("maelstrom", ground(at, GROUND + 0.004), { size: 3.9, a: col("#0e4a5e"), b: col("#3a8ea6"), alpha: 1 - part(t, END + 500, END + 800), k: [2.75 * open, 3.4, 0.55, 0.8], seed: 4 });
    arms(kit, at, count, { ring: 2.05, long: 2.9, grow: (i) => easeOut(part(t, 60 + i * 30, 480 + i * 30), 2) * back, bend: 0.55 + 1.5 * smooth(part(t, 420, END)), roll: 1.7, low: 0.1 + 0.25 * Math.sin(t / 260), turn: -t / 1100, thick: 0.25 });
    const v = part(t, END, END + 520);
    if (v > 0 && v < 1) kit.models.splashes.draw(ground(at), { size: 0.45 + 1.3 * v, high: 2.1 * Math.sin(Math.PI * Math.sqrt(v)), out: 0.8, torn: part(v, 0.3, 1), color: col("#245a70"), foam: col(FOAM), seed: 8 });
    kit.lamp({ x: at.x, y: 1.5, z: at.z + 0.6 }, col("#5fb4d8"), 13 * held(t, 60, 400, END, END + 500));
    kit.bend.pull({ x: at.x, y: 0, z: at.z }, 3.9, -0.6 * held(t, 80, 800, END - 60, END + 80)); wave(kit, t, END, at, 4, { ms: 560, strength: 1.1 });
  } } };
}

const LOOKS: Record<string, (kit: Kit, battle: Battle) => Made> = { net, claw, swirl, siren, swallow };
/** What it looks like when one card goes for others. */
export const fights = (kit: Kit, look: string, battle: Battle): Made | null => LOOKS[look]?.(kit, battle) ?? null;
