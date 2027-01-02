import * as THREE from "three";
import type { Act, Cine } from "@/features/perabel/games/mahjong/effects/engine/cinema";
import { between, burst, clamp, col, cues, dust, flash, goldLeaf, held, part, smooth, spring, trail, v3 } from "@/features/perabel/games/mahjong/effects/engine/kit";
import { doraOf, SCENERY, type Draw, type Piece, type Places, type Stage } from "@/features/perabel/games/mahjong/effects/wins/stage";
import { createTier, type Tier } from "@/features/perabel/games/mahjong/effects/wins/tiers";
import { SHOWS } from "@/features/perabel/games/mahjong/effects/wins/yaku-shows";
import type { Shapes } from "@/features/perabel/games/mahjong/effects/yakuman/common";

export type SheetStep = { at: "hand" | "yaku" | "total" | "gains" | "tenpai"; index: number; /** Seconds since the sheet came, and how long it stays. */ from: number; long: number };
export type SheetPlan = { /** The tiles of the hand as the page shows them, the one that won being the last. */ tiles: number[]; yaku: { name: string; han: number }[]; steps: SheetStep[]; tier: Tier; times: number; indicators: number[]; ura: number[]; gains: { seat: number; gain: number }[]; places: () => Places };

/** The result of a hand: its tiles in full size, a show for every yaku, the points, and what everybody won or lost. */
export function makeSheet(cine: Cine, plan: SheetPlan, shapes: Shapes): Act {
  const sky = cine.backdrop(SCENERY), last = plan.steps.at(-1)!, length = last.from + last.long, turn = new THREE.Quaternion(), euler = new THREE.Euler(), at = v3(), to = v3(), ends = plan.ura.map((tile) => doraOf(tile >> 2));
  let places = plan.places(), looked = -1, mode = 0, strength = 0, more = 0, since = 0; const shade = new THREE.Color();
  const piece = (tile: number, ura = false): Piece => ({ tile, kind: tile >> 2, home: v3(), size: 0.3, move: v3(), lean: v3(), scale: 1, glow: 0, sweep: 0, tone: new THREE.Color("#ffdf9a"), here: v3(), ura });
  const pieces = plan.tiles.map((tile) => piece(tile)), hidden = plan.ura.map((tile) => piece(tile, true)), stage: Stage = { cine, pieces, mid: v3(), wide: 1, high: 0.3, shapes, won: pieces.at(-1) ?? piece(0), t: 0, scene(next, much, tone = "#ffffff", extra = 0) { if (much >= strength) { mode = next; strength = much; shade.set(tone); more = extra; } } };
  cine.tiles.ready([...plan.tiles, ...plan.ura]);
  const centre = (box: DOMRect, spot: THREE.Vector3) => cine.spot(box.left + box.width / 2, box.top + box.height / 2, spot);
  function look() {
    places = plan.places(); let left = 1e9, right = -1e9, top = -1e9, low = 1e9;
    places.tiles.forEach((box, i) => { const one = pieces[i]; if (!one || !box.width) return; centre(box, one.home); one.size = box.width * cine.pixel * 0.97; const h = one.size * 0.7; left = Math.min(left, one.home.x - one.size / 2); right = Math.max(right, one.home.x + one.size / 2); top = Math.max(top, one.home.y + h); low = Math.min(low, one.home.y - h); });
    places.ura.forEach((box, i) => { const one = hidden[i]; if (one && box.width) { centre(box, one.home); one.size = box.width * cine.pixel * 0.97; } });
    if (right > left) { stage.mid.set((left + right) / 2, (top + low) / 2, 0); stage.wide = Math.max(1, (right - left) / 2); stage.high = Math.max(0.2, (top - low) / 2); }
  }
  look(); for (const one of pieces) one.here.copy(one.home);
  const row = (i: number) => () => { const box = places.rows[i]; return box ? centre(box, at) : at.copy(stage.mid); };
  const shows = plan.steps.filter((step) => step.at === "yaku").map((step) => { const yaku = plan.yaku[step.index]; let draw: Draw | null = null; return { step, draw(t: number) { const s = t - step.from; if (s < 0 || s > step.long * 1.35) return; draw ??= (SHOWS[yaku.name] ?? SHOWS.tsumo)(stage, { han: yaku.han, row: row(step.index), indicators: plan.indicators, ura: plan.ura }); since = s / step.long; /* Shows are made for 0.7 seconds. */ draw(s * 0.7 / step.long, s / step.long); } }; });
  const total = plan.steps.find((step) => step.at === "total"), gains = plan.steps.find((step) => step.at === "gains"), tenpai = plan.steps.filter((step) => step.at === "tenpai"), spot = v3(), home = () => { if (places.total) centre(places.total, spot); return spot; };
  const tier = total ? createTier(stage, plan.tier, plan.times, home) : null, givers = plan.gains.filter(({ gain }) => gain < 0), takers = plan.gains.filter(({ gain }) => gain > 0), box = (seat: number, out1: THREE.Vector3) => { const own = places.gains.find((one) => one.seat === seat); return own ? centre(own.box, out1) : null; };
  const streams = givers.flatMap((giver) => takers.map((taker) => ({ from: giver.seat, to: taker.seat }))), a = v3(), b = v3(), land = plan.steps[0].at === "hand" ? 0.34 : 0;
  const run = cues([
    ...(plan.steps[0].at === "hand" ? [[land, () => { cine.hit(0.04); burst(cine, stage.won.home, 40, [0.5, 3.4], (one, i) => { if (i % 2) goldLeaf(one, i, 0.05); else dust(one, "#fff0c4", "#e08a20", 0.04); }); }] as [number, () => void]] : []),
    ...tenpai.map((step): [number, () => void] => [step.from + 0.1, () => { const own = places.rows[step.index]; if (!own) return; centre(own, at); cine.sparks.emit(cine.much(60), (one) => { dust(one, "#ffe2a0", "#a06a20", 0.04); one.x = at.x + between(-1.6, 1.6); one.y = at.y + between(-0.1, 0.1); one.vy = between(0.2, 1.2); }); }]),
    // Points fly over the middle of the table, from those who pay to those who win.
    ...(gains ? streams.map((stream, n): [number, () => void] => [gains.from + 0.25 + n * 0.05, () => { if (!box(stream.from, a) || !box(stream.to, b)) return; const count = cine.much(Math.round(210 / Math.max(1, streams.length)) + 40); cine.sparks.emit(count, (one, i) => { one.sprite = i % 4 === 0 ? "foil" : i % 4 === 1 ? "glint" : "mote"; one.size = between(0.03, 0.1); one.end = 0.02; one.color.set(i % 3 ? "#ffd878" : "#fff4d0"); one.fade.set("#ffb030"); one.power = between(1, 2.2); one.x = a.x + between(-0.5, 0.5); one.y = a.y + between(-0.1, 0.1); one.z = 0.3; one.vx = between(-1.2, 1.2); one.vy = between(0.6, 3); one.vz = between(-0.5, 1.5); one.drag = 1.5; one.tx = b.x + between(-0.3, 0.3); one.ty = b.y; one.tz = 0.2; one.pull = 1; one.swirl = between(-0.1, 0.14); one.wait = i / count * 0.9; one.life = between(0.55, 0.8); one.tumble = i % 4 ? 0 : 5; }); }]) : []),
    ...(gains ? takers.map(({ seat }): [number, () => void] => [gains.from + 1.35, () => { if (box(seat, b)) burst(cine, b, 90, [0.6, 4], (one, i) => { if (i % 2) goldLeaf(one, i, 0.06); else dust(one, "#fff2c8", "#e08a1a", 0.045); one.vy += 1; }); }]) : []),
  ]);
  return { length, draw(t) {
    if (Math.floor(t * 12) !== looked) { looked = Math.floor(t * 12); look(); } stage.t = t; mode = strength = more = since = 0;
    for (const one of pieces) { one.move.set(0, 0, 0); one.lean.set(0, 0, 0); one.scale = 1; one.glow = one.sweep = 0; one.tone.set("#ffdf9a"); }
    for (const show of shows) show.draw(t); tier?.(t - total!.from, total!.long + Math.min(0.6, gains?.long ?? 0)); run(t);
    const k = Math.min(1, strength), { a: way, b: where, tone } = sky.uniforms; sky.set(t); way.value.set(mode, since || clamp((t - (total?.from ?? 0)) / 2.3), smooth(part(t, 0, 0.28)) * 0.965, k); where.value.set(stage.mid.x / cine.high, stage.mid.y / cine.high, stage.wide / cine.high, stage.high / cine.high); tone.value.set(shade.r, shade.g, shade.b, more);
    // The tiles come one by one out of the dark, and the one that won comes last and loudest.
    const settle = gains ? part(t, gains.from, gains.from + 0.3) : 0; pieces.forEach((one, i) => {
      const final = i === pieces.length - 1, from = final ? 0.14 : i * 0.013, come = land ? part(t, from, from + 0.2) : 1, back = land ? spring(come, 0.9) : 1, hit = final && land ? flash(t, land, 0.5) : 0; one.here.copy(one.home).add(one.move); one.here.y += (1 - back) * (final ? 1.5 : 0.7); one.here.z += (1 - back) * (final ? 2 : 0.8) + one.move.y * 0.8;
      euler.set(-0.16 + one.lean.x + (1 - back) * 0.9, 0.05 + one.lean.y + (1 - back) * (final ? 3 : 1.4), one.lean.z); cine.tiles.draw(one.tile, { at: one.here, turn: turn.setFromEuler(euler), size: one.size * one.scale * (1 + (final ? 0.03 : 0)), alpha: clamp(come * 3), glow: one.glow + hit * 1.4 + (final ? 0.14 : 0), tone: one.tone, sweep: one.sweep });
      cine.sheets.draw("shade", to.copy(one.home).add(at.set(one.size * 0.06, -one.size * 0.5, -0.3)), { size: one.size * (0.85 + one.move.y * 0.5), tall: one.size * 0.62, color: col("#000000"), alpha: come * 0.5, dark: true });
    });
    if (pieces.length) cine.sheets.draw("frame", to.copy(stage.won.here).setZ(0.25), { size: stage.won.size * 0.64, tall: stage.won.size * 0.84, color: col("#ffb648"), alpha: part(t, land, land + 0.2) * 0.75 * (1 - settle * 0.4), more: [0.03, t * 0.5, 0, 0.9], over: true });
    hidden.forEach((one, i) => { const u = part(t, 0.3 + i * 0.12, 0.62 + i * 0.12), hits = plan.tiles.filter((tile) => tile >> 2 === ends[i]).length, lit = u >= 1 ? 0.14 + hits * 0.14 : 0; euler.set(-0.1, (1 - smooth(u)) * Math.PI, 0); at.copy(one.home); at.z += Math.sin(Math.PI * u) * 0.5; cine.tiles.draw(one.tile, { at, turn: turn.setFromEuler(euler), size: one.size * (1 + 0.4 * Math.sin(Math.PI * u)), glow: lit + Math.sin(Math.PI * u) * 0.5, tone: col("#ffcf6a") }); });
    if (gains) { const s = t - gains.from; streams.forEach((stream, n) => { if (s > 0.2 && s < 1.5 && box(stream.from, a) && box(stream.to, b)) trail(cine, n, (u, spot1) => { const k1 = clamp(u); return spot1.lerpVectors(a, b, smooth(k1)).add(at.set(0, Math.sin(Math.PI * k1) * 0.5, Math.sin(Math.PI * k1))); }, part(s, 0.25, 1.2) * 1.25, 0.25, { color: "#ffc65a", width: 0.05, alpha: 0.8 * held(s, 0.2, 0.35, 1.1, 1.5), power: 1.8 }); }); for (const { seat } of takers) if (box(seat, b)) cine.sheets.draw("frame", b, { size: 1.1 * Math.min(1, cine.wide * 0.42), tall: 0.3, color: col("#ffcf6a"), alpha: held(s, 1.25, 1.4, gains.long - 0.5, gains.long) * 0.7, more: [0.03, t * 0.7, 0, 0.8] }); }
    cine.bloom(0.5); cine.vignette(0.25);
  } };
}
