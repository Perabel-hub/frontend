import * as THREE from "three";
import { box, lathe, rod, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { join, stem } from "@/features/perabel/solo/blocks/arcade/models";
import type { Finishes } from "@/features/perabel/solo/blocks/arcade/garden/stone";
import { rock } from "@/features/perabel/solo/blocks/arcade/garden/stone";
import type { Batch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";

const PITCH = 2.1, BROWN = 0x8a5a3c, DARK = 0x5c3a28, RED = 0xa8402a;
/** One side of a roof, lying towards +z and falling from `rise` to 0: round tiles in rows, each row over the next. `narrow` is how much shorter its upper edge is at each end, and `lift` how far its corners turn up. */
export function tiles(wide: number, deep: number, rise: number, { narrow = 0, lift = 0, sag = .14, far = false }: { narrow?: number; lift?: number; sag?: number; far?: boolean } = {}) {
  const cols = Math.max(2, Math.round(wide / PITCH)), rows = Math.max(2, Math.round(Math.hypot(deep, rise) / 2.9)), place: number[] = [], uv: number[] = [], index: number[] = [], each = far ? 2 : 4, across = cols * each;
  for (let r = 0; r < rows; r++) for (const edge of [0, 1]) {
    const t = (r + edge) / rows, out = t;
    for (let c = 0; c <= across; c++) {
      const u = c / across, x = (u - .5) * (wide - 2 * narrow * (1 - out)), round = c % each === 0 ? -.1 : c % each === each / 2 ? .52 : .34, corner = Math.abs(u - .5) * 2;
      place.push(x, rise * (1 - t) - sag * rise * Math.sin(t * Math.PI) + round + (edge ? .22 : 0) + lift * corner ** 5 * t * t, deep * t); uv.push(c / each, rows - r - edge * .999);
      if (!edge && c < across) { const a = r * 2 * (across + 1) + c, b = a + across + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  }
  const made = new THREE.BufferGeometry(); made.setAttribute("position", new THREE.Float32BufferAttribute(place, 3)); made.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); made.setIndex(index); made.computeVertexNormals();
  return made;
}
/** The round ends of the lowest tiles, with a comma-shaped crest pressed into each of them */
const ends = (wide: number, y: number, z: number) => join(Array.from({ length: Math.round(wide / PITCH) }, (_, i) => lathe([[0, .1], [.18, .1], [.22, .02], [.44, .02], [.48, .1], [.56, .08], [.56, -.3]], 10).rotateX(Math.PI / 2).translate((i + .5 - Math.round(wide / PITCH) / 2) * PITCH * (wide / PITCH / Math.round(wide / PITCH)), y, z)));
const beamX = (long: number, h: number, d: number) => box(long, h, d), GREY = 0x6c727c;

/** A roof with two sides, its ridge of laid tiles and the ornament at both ends, rafters under it and boards in the gables. */
export function gable(batch: Batch, f: Finishes, [x, y, z]: Place3, wide: number, deep: number, rise: number, turn = 0, plaster = true) {
  const put = (m: THREE.Material, g: THREE.BufferGeometry, px: number, py: number, pz: number, o: Parameters<Batch["add"]>[3] = {}) => { const c = Math.cos(turn), s = Math.sin(turn), t = o.turn ?? [0, 0, 0]; batch.add(m, g.rotateX(t[0]).rotateZ(t[2]).rotateY(t[1]), [x + px * c + pz * s, y + py, z - px * s + pz * c], { ...o, turn: [0, turn, 0] }); };
  for (const s of [0, Math.PI]) { put(f.tile, tiles(wide, deep, rise, { far: z < -230 }), 0, 0, 0, { turn: [0, s, 0], tint: GREY }); put(f.tile, ends(wide, .26, deep + .1), 0, 0, 0, { turn: [0, s, 0], tint: 0x868b92 }); }
  for (const s of [-1, 1]) { const lean = Math.atan2(rise, deep); for (let i = 0; i <= Math.round(wide / 3.4); i++) put(f.timber, box(.5, .6, Math.hypot(deep, rise) * .98), -wide / 2 + .3 + i * (wide - .6) / Math.round(wide / 3.4), rise / 2 - .95, s * deep / 2, { turn: [s * lean, 0, 0], tint: DARK, along: "z" }); put(f.timber, beamX(wide, .7, .5), 0, -.5, s * (deep - .5), { tint: BROWN, along: "x" }); }
  for (let i = 0; i < 3; i++) put(f.tile, box(wide + .5, .42, 1.5 - i * .24), 0, rise + .45 + i * .44, 0, { tint: 0x5d636c }); put(f.tile, rod(.55, wide + 1.2, .55, 10).rotateZ(Math.PI / 2), 0, rise + 1.9, 0, { tint: GREY });
  for (const s of [-1, 1]) { put(f.tile, lathe([[0, .5], [.9, .45], [1.15, .2], [1.2, -.4]], 14).rotateZ(-Math.PI / 2 * s), s * (wide / 2 + .5), rise + 1.3, 0, { tint: 0x868b92 }); put(f.tile, stem([[0, 0, 0], [s * .6, 1.4, 0], [s * .2, 2.5, 0]], t => .5 * (1.1 - t), 8, 7), s * (wide / 2 + .2), rise + 1.8, 0, { tint: GREY }); const wall = new THREE.Shape([[-deep * .8, 0], [deep * .8, 0], [0, rise * .84]].map(([a, b]) => new THREE.Vector2(a, b))); put(plaster ? f.plaster : f.timber, new THREE.ExtrudeGeometry(wall, { depth: .5, bevelEnabled: false }).rotateY(Math.PI / 2), s * (wide / 2 - 1.6) - .25, -.2, 0, { tint: plaster ? 0xe2d2b2 : BROWN }); }
}
/** A roof that rises from four sides to one point */
export function tent(batch: Batch, f: Finishes, at: Place3, half: number, rise: number, lift = 1.6, peak = true) {
  const [x, y, z] = at;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; batch.add(f.tile, tiles(half * 2, half, rise, { narrow: half - .6, lift, sag: .22, far: !peak }), at, { turn: [0, a, 0], tint: GREY }); batch.add(f.tile, ends(half * 1.86, .24, half + .1), at, { turn: [0, a, 0], tint: 0x868b92 });
    batch.add(f.tile, stem([[0, rise + .3, 0], [half * .5, rise * .32, half * .5], [half * 1.01, lift + .7, half * 1.01]], () => .5, 10, 6), at, { turn: [0, a, 0], tint: 0x5d636c }); batch.add(f.timber, box(half * 1.9, .7, .5), [x + Math.sin(a) * (half - .6), y - .5, z + Math.cos(a) * (half - .6)], { turn: [0, a, 0], tint: BROWN, along: "x" }); }
  batch.add(f.timber, box(half * 1.86, .3, half * 1.86), [x, y - .2, z], { tint: DARK });
  if (peak) batch.add(f.iron, lathe([[1.1, 0], [1, .8], [.4, 1.2], [.9, 2], [.5, 2.9], [0, 4]], 14), [x, y + rise, z], { tint: 0x9a8a5a });
}
/** A wall of clay under a small roof of its own, on a foot of laid stones, with posts that show in the plaster. It runs along x, or along z with a turn. */
export function wall(batch: Batch, f: Finishes, from: [number, number], to: [number, number], foot: (x: number, z: number) => number, high = 13) {
  const dx = to[0] - from[0], dz = to[1] - from[1], long = Math.hypot(dx, dz), turn = -Math.atan2(dz, dx), many = Math.max(1, Math.round(long / 21));
  for (let i = 0; i < many; i++) {
    const t = (i + .5) / many, x = from[0] + dx * t, z = from[1] + dz * t, w = long / many, y = Math.round(foot(x, z)) , put = (m: THREE.Material, g: THREE.BufferGeometry, px: number, py: number, pz: number, o: Parameters<Batch["add"]>[3] = {}) => batch.add(m, g, [x + px * Math.cos(turn) + pz * Math.sin(turn), y + py, z - px * Math.sin(turn) + pz * Math.cos(turn)], { ...o, turn: [0, turn + (o.turn?.[1] ?? 0), 0] });
    for (let k = 0; k < 6; k++) put(f.granite, rock(2.3, i * 9 + k + long, 2, [1, .8, .78]), (k + .5) * w / 6 - w / 2, .5 + k % 2 * .3, 0, { tint: [0x9a958b, 0x858279, 0xaaa294][k % 3] }); put(f.granite, box(w, 3, 2.9), 0, .4, 0, { tint: 0x77736c });
    put(f.plaster, box(w, high - 2, 2), 0, high / 2 + 1, 0, { tint: 0xe6d5b4 }); for (const s of [-1, 1]) { put(f.timber, box(1, high - 2, .5), w / 2 * s * .98, high / 2 + 1, 1.1, { tint: BROWN, along: "y" }); } put(f.timber, box(w, .8, 2.7), 0, high - .2, 0, { tint: BROWN, along: "x" }); put(f.timber, box(w, .6, 2.5), 0, 3.2, 0, { tint: DARK, along: "x" });
    for (const s of [0]) { put(f.tile, tiles(w, 3.6, 2.5, { sag: .05 }), 0, high + .5, 0, { turn: [0, s, 0], tint: GREY }); put(f.tile, ends(w, high + .76, 3.7), 0, 0, 0, { turn: [0, s, 0], tint: 0x868b92 }); } put(f.tile, box(w, .5, 1.3), 0, high + 3.3, 0, { tint: 0x5d636c }); put(f.tile, rod(.5, w, .5, 8).rotateZ(Math.PI / 2), 0, high + 3.8, 0, { tint: GREY });
  }
}
/** The gate in the wall: two thick posts on stones, doors with iron that stand open, and a roof over them */
export function gate(batch: Batch, f: Finishes, [x, y, z]: Place3) {
  batch.at([x, y, z]);
  for (const s of [-1, 1]) { batch.add(f.granite, rock(2, s + 4, 3, [1, .5, 1]), [s * 9, .2, 0], { tint: 0xa8a297 }); batch.add(f.timber, rod(1.15, 21, 1.05, 14), [s * 9, 10.5, 0], { tint: BROWN, along: "y" }); batch.add(f.timber, box(1.2, 17, 1.2), [s * 9, 8.5, -6], { tint: DARK, along: "y" }); batch.add(f.timber, box(1, 1.1, 7), [s * 9, 14, -3], { tint: BROWN, along: "z" }); for (const k of [3, 17]) batch.add(f.iron, rod(1.25, .8, 1.2, 14), [s * 9, k, 0], { tint: 0x4a4038 });
    for (let i = 0; i < 4; i++) batch.add(f.timber, box(2, 15, .5), [s * (8.2 - .3), 8, -1.4 - i * 2], { turn: [0, Math.PI / 2, 0], tint: 0x7a4c34, along: "y" }); for (const k of [3, 8, 13]) { batch.add(f.iron, box(.24, .8, 8), [s * 7.5, k, -4.4], { tint: 0x3e3733 }); for (let i = 0; i < 4; i++) batch.add(f.iron, new THREE.SphereGeometry(.34, 8, 6), [s * 7.3, k, -1.4 - i * 2], { tint: 0x6a5f50 }); } }
  batch.add(f.timber, box(25, 1.8, 1.9), [0, 18, 0], { tint: BROWN, along: "x" }); batch.add(f.timber, box(22, 1.2, 1.4), [0, 21, 0], { tint: BROWN, along: "x" }); for (const s of [-1, 1]) batch.add(f.timber, box(1.6, 1.5, 11), [s * 9, 21.2, 0], { tint: BROWN, along: "z" }); batch.add(f.timber, box(8, 2.6, .5), [0, 15.5, .8], { tint: 0x3a2418, along: "x" });
  gable(batch, f, [0, 22.4, 0], 29, 8.6, 6, 0, false);
  batch.at();
}
/** The bridge: planks over two bent beams, a rail that follows them, posts with caps of bronze, and bands of iron */
export function bridge(batch: Batch, f: Finishes, [x, y, z]: Place3, long: number, rise: number, turn: number) {
  const on = (t: number) => rise * Math.sin(Math.PI * t) - .2, lean = (t: number) => Math.atan2(rise * Math.PI * Math.cos(Math.PI * t), long), W = 9, arc = (up: number, out: number, r: number, sides = 8) => stem(Array.from({ length: 9 }, (_, i): Place3 => [(i / 8 - .5) * (long + 3), on(i / 8) + up, out]), () => r, 30, sides);
  batch.at([x, y, z], turn);
  const many = Math.round(long / 1.55); for (let i = 0; i < many; i++) { const t = (i + .5) / many; batch.add(f.timber, box(1.38, .42, W + (i * 7 % 3) * .16), [(t - .5) * long, on(t) + .45 + (i * 5 % 3) * .04, (i % 2 - .5) * .1], { turn: [0, 0, lean(t)], tint: [0xa04a30, 0x93452e, 0xab5236, 0x8a4430][i * 3 % 4], along: "z" }); }
  for (const s of [-1, 1]) {
    batch.add(f.timber, arc(-.3, s * 3.4, .62), [0, 0, 0], { tint: 0x8a3a26 }); batch.add(f.timber, arc(5.1, s * (W / 2 - .2), .36), [0, 0, 0], { tint: RED }); batch.add(f.timber, arc(2.9, s * (W / 2 - .2), .24), [0, 0, 0], { tint: RED });
    for (let i = 0; i <= 6; i++) { const t = .01 + i / 6 * .98, big = i % 6 === 0, h = big ? 7.4 : 5.4; batch.add(f.timber, rod(big ? .62 : .36, h, big ? .58 : .34, 12), [(t - .5) * long, on(t) + h / 2, s * (W / 2 - .2)], { tint: RED, along: "y" }); batch.add(f.iron, rod(big ? .7 : .44, .36, big ? .7 : .44, 12), [(t - .5) * long, on(t) + 1, s * (W / 2 - .2)], { tint: 0x6a5f50 }); if (big) batch.add(f.iron, lathe([[.74, 0], [.7, .5], [.4, .7], [.74, 1.3], [.5, 1.9], [0, 2.6]], 14), [(t - .5) * long, on(t) + h, s * (W / 2 - .2)], { tint: 0xa08a54 }); }
  }
  for (const t of [.3, .7]) for (const s of [-1, 1]) { batch.add(f.timber, rod(.7, 13, .7, 10), [(t - .5) * long, on(t) - 6.6, s * 3.2], { tint: DARK, along: "y" }); batch.add(f.timber, box(.8, .8, 8), [(t - .5) * long, on(t) - 1.2, 0], { tint: DARK, along: "z" }); }
  batch.at();
}
/** Another hall of the school: paper windows with light behind them, a veranda on posts, two roofs one over the other */
export function house(batch: Batch, f: Finishes, [x, y, z]: Place3, w: number, d: number, turn: number, high = 15) {
  batch.at([x, y, z], turn); const H = high;
  batch.add(f.granite, box(w + 4, 3, d + 4), [0, -.6, 0], { tint: 0x8c877d }); batch.add(f.timber, box(w + 10, .6, d + 10), [0, 2.6, 0], { tint: 0x80583c, along: "x" }); batch.add(f.plaster, box(w - .6, H, d - .6), [0, 2.9 + H / 2, 0], { tint: 0xe8d9ba });
  for (const s of [-1, 1]) { const many = Math.round(w / 7); for (let i = 0; i <= many; i++) { const px = (i / many - .5) * w; batch.add(f.timber, box(.9, H, .9), [px, 2.9 + H / 2, s * d / 2], { tint: BROWN, along: "y" }); if (i % 2 === 0) { batch.add(f.timber, rod(.42, H + 2.4, .42, 8), [px * (w + 8) / w, 1.2 + H / 2, s * (d / 2 + 4.4)], { tint: DARK, along: "y" }); batch.add(f.granite, rock(1, i + w, 2, [1, .5, 1]), [px * (w + 8) / w, -.4, s * (d / 2 + 4.4)], { tint: 0x9a958b }); }
      if (i < many) { const mid = px + w / many / 2, open = (i * 5 + Math.round(w)) % 4 !== 1; if (open) { batch.add(f.flame, box(w / many - 1, H * .58, .1), [mid, 3.6 + H * .29, s * (d / 2 - .1)]); for (let k = 1; k < 4; k++) batch.add(f.timber, box(.18, H * .58, .2), [px + .5 + k * (w / many - 1) / 4, 3.6 + H * .29, s * (d / 2 + .02)], { tint: DARK }); for (let k = 0; k < 6; k++) batch.add(f.timber, box(w / many, .18, .2), [mid, 3.6 + H * .58 * k / 5, s * (d / 2 + .02)], { tint: DARK }); } else batch.add(f.timber, box(w / many - .9, H * .6, .3), [mid, 3.4 + H * .3, s * d / 2], { tint: 0x6b452f, along: "y" }); } }
    batch.add(f.timber, box(w + .8, .8, 1), [0, 3.4 + H * .62, s * d / 2], { tint: BROWN, along: "x" }); }
  for (const s of [0, Math.PI]) { batch.add(f.tile, tiles(w + 13, 8, 3.4, { lift: 1 }), [0, H + 1.2, 0].map((v, i) => v + (i === 2 ? (s ? -1 : 1) * (d / 2 - 1) : 0)) as Place3, { turn: [0, s, 0], tint: GREY }); }
  batch.add(f.plaster, box(w - 3, 5, d - 3), [0, H + 5, 0], { tint: 0xe2d2b2 }); gable(batch, f, [0, H + 7, 0], w + 6, d / 2 + 4.6, d * .36);
  batch.at();
}
/** A pavilion at the water: six posts on stones, a bench along its rail, and a roof that turns up at its corners */
export function pavilion(batch: Batch, f: Finishes, at: Place3, half: number) {
  batch.at(at, .3); batch.add(f.granite, box(half * 2.2, 2.4, half * 2.2), [0, -.2, 0], { tint: 0x918c82 }); batch.add(f.timber, box(half * 2, .5, half * 2), [0, 1.2, 0], { tint: 0x8a5f40, along: "x" });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { batch.add(f.timber, rod(.75, 17, .7, 12), [a * (half - 1), 9.5, b * (half - 1)], { tint: RED, along: "y" }); for (const k of [0, 1]) batch.add(f.timber, stem([[0, 14, 0], [k ? 0 : -a * 2, 16.4, k ? -b * 2 : 0], [k ? 0 : -a * 4, 17.4, k ? -b * 4 : 0]], () => .32, 8, 6), [a * (half - 1), 0, b * (half - 1)], { tint: RED }); }
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), side = (m: THREE.Material, g: THREE.BufferGeometry, y: number, out: number, tint: number) => batch.add(m, g, [s * out, y, c * out - 0], { turn: [0, a, 0], tint, along: "x" }); side(f.timber, box(half * 2 - 2, .5, .5), 6, half - 1, RED); side(f.timber, box(half * 2 - 2, .4, 2), 4, half - 2.2, 0x8a5f40); for (let k = 0; k < 9; k++) batch.add(f.timber, box(.24, 4.6, .24), [s * (half - 1) + c * (k / 8 - .5) * (half * 2 - 2), 3.7, c * (half - 1) - s * (k / 8 - .5) * (half * 2 - 2)], { tint: RED, along: "y" }); }
  for (const s of [-1, 1]) { batch.add(f.timber, box(half * 2 + 1, 1, .9), [0, 17.8, s * (half - 1)], { tint: RED, along: "x" }); batch.add(f.timber, box(.9, 1, half * 2 + 1), [s * (half - 1), 18.2, 0], { tint: RED, along: "z" }); } tent(batch, f, [at[0] * 0, 19, 0], half + 5, 9.5, 2.2);
  batch.add(f.flame, new THREE.SphereGeometry(1.3, 14, 10).scale(1, 1.2, 1), [0, 14, 0]); batch.add(f.iron, rod(.06, 3.4, .06, 5), [0, 16.6, 0], { tint: 0x2a2420 }); batch.at();
}
/** A tower of five roofs on the slope, far away */
export function pagoda(batch: Batch, f: Finishes, at: Place3, size: number) {
  batch.at(at, .5, size); let y = 0; batch.add(f.granite, box(20, 4, 20), [0, -1, 0], { tint: 0x8c877d });
  for (let i = 0; i < 5; i++) { const half = 7.4 - i * .85, h = i ? 5.2 : 8; batch.add(f.plaster, box(half * 2, h, half * 2), [0, y + h / 2 + 1, 0], { tint: 0xe0cba6 }); for (const a of [-1, -.33, .33, 1]) for (const b of [-1, 1]) { batch.add(f.timber, box(.8, h, .8), [a * half, y + h / 2 + 1, b * half], { tint: RED, along: "y" }); batch.add(f.timber, box(.8, h, .8), [b * half, y + h / 2 + 1, a * half], { tint: RED, along: "y" }); } if (i) for (const s of [0, 1, 2, 3]) batch.add(f.timber, box(half * 2 + 3, .5, .4), [Math.sin(s * 1.571) * (half + 1.5), y + 3, Math.cos(s * 1.571) * (half + 1.5)], { turn: [0, s * 1.571, 0], tint: RED }); tent(batch, f, [0, y + h + 1, 0], half + 5, 3.6, 1.5, false); y += h + 2.4; }
  batch.add(f.iron, rod(.34, 15, .2, 8), [0, y + 8, 0], { tint: 0xb59a58 }); for (let i = 0; i < 7; i++) batch.add(f.iron, new THREE.TorusGeometry(1.5 - i * .12, .2, 6, 16).rotateX(Math.PI / 2), [0, y + 4 + i * 1.2, 0], { tint: 0xb59a58 }); batch.at();
}
