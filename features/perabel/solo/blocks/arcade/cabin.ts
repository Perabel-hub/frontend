import * as THREE from "three";
import { books, shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { body, dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Cabin = { house: THREE.Group; stuff: Stuff; random: () => number; floor: number; back: number; side: number; brass: THREE.Material; iron: THREE.Material; wool: THREE.Material; red: THREE.Material; green: THREE.Material; post: THREE.Material; rind: THREE.Material; stone: THREE.Material[] };

/** Both ends of the house of logs, which the player sees from the side: stairs to a loft, a laid table and barrels at the right; a piano, a sofa, a stove and shelves at the left. */
export function cabin({ house, stuff, random, floor, back, side, brass, iron, wool, red, green, post, rind, stone }: Cabin) {
  const oak = stuff("wood", 0x94613a, .55, {}, { depth: 1.4 }), pale = stuff("wood", 0xb98a58, .6, {}, { depth: 1.2 }), black = stuff("glaze", 0x1d1614, .22), china = stuff("glaze", 0xf4ecdc, .25), copper = stuff("metal", 0xc9703c, .3, { metalness: .9 }), leather = stuff("leather", 0x6b3a22, .5, {}, { depth: 1.4 }), flame = stuff("glaze", 0xffd080, .4, { emissive: 0xffa53a, emissiveIntensity: 2.8 }), glow = stuff("glaze", 0xffd9a0, .3, { emissive: 0xffa04a, emissiveIntensity: 1.25 }), blue = stuff("cloth", 0x3a5f8a, .9, {}, { depth: 1.8 }), crust = stuff("paper", 0xc9813a, .5, {}, { fine: 2.2, depth: 1.4 });
  const on = (x: number, z: number, turn = 0) => group(house, [x, floor, z], turn), inner = side - 1.9;
  const candle = (at: THREE.Object3D, [x, y, z]: Place3, tall: number) => { put(at, rod(.42, tall, .42, 14), wool, [x, y + tall / 2, z]); put(at, new THREE.SphereGeometry(.24, 10, 8).scale(1, 2, 1), flame, [x, y + tall + .5, z]); };
  /** A window in a side wall, with the blue evening and snow on its bars. */
  const window_ = (s: number, y: number, z: number, w: number, h: number, seed: number) => {
    const root = group(house, [s * inner, y, z], -s * Math.PI / 2), dusk = picture(384, 384, c => {
      const sky = c.createLinearGradient(0, 0, 0, 384); sky.addColorStop(0, "#27406f"); sky.addColorStop(.62, "#b28fb0"); sky.addColorStop(.72, "#e8b79a"); c.fillStyle = sky; c.fillRect(0, 0, 384, 384);
      for (const [base, ink, k] of [[.66, "#7d8bb5", 3], [.76, "#53648f", 5]] as const) { c.fillStyle = ink; c.beginPath(); c.moveTo(0, 384); for (let i = 0; i <= 48; i++) c.lineTo(i * 8, 384 * (base - .16 * Math.abs(Math.sin(i / 48 * k + seed)) - .012 * Math.sin(i * 2.3))); c.lineTo(384, 384); c.fill(); }
      c.fillStyle = "#dfe8f8"; c.fillRect(0, 312, 384, 72);
      for (let i = 0; i < 9; i++) { const x = (i * 47 + seed * 31) % 384, s = 34 + i * 17 % 34; for (let k = 0; k < 4; k++) for (const [ink, up] of [["#20402f", 0], ["#e9f1ff", -4]] as const) { const y = 326 - s * 2 + k * s * .5, r = s * (.26 + k * .14); c.fillStyle = ink; c.beginPath(); c.moveTo(x, y + up); c.lineTo(x + r, y + s * .62 + up); c.lineTo(x - r, y + s * .62 + up); if (up) { c.lineTo(x - r * .5, y + s * .3); c.lineTo(x + r * .4, y + s * .42); } c.fill(); } }
      for (let i = 0; i < 90; i++) { c.fillStyle = "#ffffffcc"; c.beginPath(); c.arc(random() * 384, random() * 384, .8 + random() * 2.2, 0, 7); c.fill(); }
    });
    put(root, new THREE.PlaneGeometry(w, h), stuff("glaze", 0x0a0c12, .1, { emissive: 0xffffff, emissiveMap: dusk, emissiveIntensity: .75 }), [0, 0, .3]);
    for (const x of [-.5, 0, .5]) put(root, box(1.3, h + 2, 2.4), post, [x * w, 0, .6]);
    for (const at of [-.5, .1, .5]) put(root, box(w + 2.4, 1.2, at === -.5 ? 4.4 : 2.4), post, [0, at * h, .7]);
    for (let i = 0; i < 6; i++) put(root, dent(lump(1, 5), spot => 1 + .08 * Math.sin(spot.x * 5 + i)).scale(w * .09, .5, .6), stuff("snow", 0xeef4ff, .9), [(i - 2.5) * w * .16, -h / 2 + .8, 1.1]);
    for (const k of [-1, 1]) { const fold = new THREE.PlaneGeometry(5, h + 7, 40, 8), p = fold.getAttribute("position"); for (let i = 0; i < p.count; i++) { const v = p.getY(i) / (h + 7) + .5; p.setXYZ(i, p.getX(i) * (.72 + .28 * Math.abs(v - .4) * 1.6), p.getY(i), Math.sin(p.getX(i) * 5) * .5); } fold.computeVertexNormals(); put(root, fold, stuff("cloth", 0xa8302e, .9, { side: THREE.DoubleSide }, { depth: 1.6, scatter: 0xff7a50 }), [k * (w / 2 + 2), -.5, 2.6]); }
    put(root, rod(.3, w + 12, .3, 12).rotateZ(Math.PI / 2), brass, [0, h / 2 + 3, 2.6]);
  };
  const framed = (s: number, y: number, z: number, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) => { const root = group(house, [s * inner, y, z], -s * Math.PI / 2); put(root, slab(w + 1.4, h + 1.4, .7, .2, .12).rotateX(Math.PI / 2), pale, [0, 0, .3]); put(root, new THREE.PlaneGeometry(w, h), stuff("paper", 0xffffff, .8, { map: picture(256, Math.round(256 * h / w), c => draw(c, 256, 256 * h / w)) }), [0, 0, .42]); };
  const hills = (sky: string, tones: string[], moon: string) => (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillStyle = sky; c.fillRect(0, 0, w, h); c.fillStyle = moon; c.beginPath(); c.arc(w * .7, h * .24, h * .09, 0, 7); c.fill(); tones.forEach((ink, k) => { c.fillStyle = ink; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 32; i++) c.lineTo(i / 32 * w, h * (.52 + k * .14 - .14 * Math.abs(Math.sin(i / 32 * (3 + k * 2) + k * 2)))); c.lineTo(w, h); c.fill(); }); };
  const chairAt = (x: number, z: number, turn: number, pillow: THREE.Material) => {
    const it = on(x, z, turn);
    for (const a of [-2, 2]) { put(it, rod(.34, 6.2, .3, 12), oak, [a, 3.1, 2]); put(it, rod(.34, 15, .3, 12), oak, [a, 7.5, -2], { x: -.05 }); }
    put(it, slab(5, 5, .6, .5), oak, [0, 6.6, 0]); put(it, slab(4.5, 4.4, .6, .8, .25), pillow, [0, 7.2, .1]);
    for (const y of [10, 12.2, 14.2]) put(it, box(4.2, 1, .35), oak, [0, y, -2.35]);
  };

  // --- Right ---
  // Stairs of split logs along the wall, up to a loft with a railing
  const LOFT = 25, steps = 15;
  for (let i = 0; i < steps; i++) { const y = (i + 1) * LOFT / steps, z = 26 - i * 2.75; put(house, slab(11, 3.4, 1, .25), i % 2 ? oak : pale, [side - 7.6, floor + y, z]); if (i % 2 === 0) put(house, rod(.28, 8, .24, 10), post, [side - 13, floor + y + 4, z]); }
  for (const x of [side - 2.8, side - 12.6]) put(house, stem([[x, floor - .4, 28], [x, floor + LOFT / 2 - .9, 7.6], [x, floor + LOFT - 1.2, -13]], () => .8, 20, 12), post);
  put(house, stem([[side - 13, floor + 9.4, 27], [side - 13, floor + LOFT / 2 + 8.4, 7.6], [side - 13, floor + LOFT + 8, -13]], () => .42, 20, 12), post);
  put(house, box(31, 1.4, 27), oak, [side - 15.5, floor + LOFT, back + 13.5]);
  for (const z of [back + 3, back + 13, back + 23]) put(house, rod(.9, 31, .9, 14).rotateZ(Math.PI / 2), post, [side - 15.5, floor + LOFT - 1.4, z]);
  for (const z of [back + 3, back + 26]) put(house, rod(1.1, LOFT, 1, 16), rind, [side - 30.4, floor + LOFT / 2, z]);
  for (let i = 0; i < 10; i++) { put(house, rod(.28, 7, .28, 10), post, [side - 30.4, floor + LOFT + 4, back + 1.5 + i * 2.7]); if (i < 7) put(house, rod(.28, 7, .28, 10), post, [side - 30.4 + i * 2.7, floor + LOFT + 4, back + 26.4]); }
  put(house, rod(.46, 27, .46, 12).rotateX(Math.PI / 2), rind, [side - 30.4, floor + LOFT + 7.6, back + 13.5]); put(house, rod(.46, 17, .46, 12).rotateZ(Math.PI / 2), rind, [side - 22, floor + LOFT + 7.6, back + 26.4]);
  // Up there: a bed under a quilt, and trunks
  const bed = group(house, [side - 13, floor + LOFT + .7, back + 12], 0);
  put(bed, slab(12, 19, 2.4, .6), oak, [0, 3, 0]); put(bed, slab(11.4, 18, 2.2, 1, .5), wool, [0, 5, 0]); put(bed, slab(12.4, 12.6, 1.6, 1.2, .5), red, [0, 6.2, 3]); put(bed, slab(5, 3.4, 1.4, .9, .5), china, [-2.8, 6.8, -6.6]); put(bed, slab(5, 3.4, 1.4, .9, .5), china, [2.8, 6.8, -6.6]); put(bed, slab(12.4, 9, 1, .8, .3).rotateX(Math.PI / 2), oak, [0, 7, -9.6]);
  put(house, slab(6, 4.4, 4, .4), leather, [side - 26, floor + LOFT + 4.8, back + 5]);
  // Under the loft: barrels, sacks, crates and a wall of firewood
  const keg = (x: number, y: number, z: number, lie = false) => { const it = on(x, z, x); it.position.y += y; if (lie) it.rotation.x = Math.PI / 2; put(it, lathe([[0, 0], [2.5, 0], [3.1, 2.4], [3.3, 4.2], [3.1, 6], [2.5, 8.4], [2.3, 8.4], [2.3, 8], [0, 8]], 30), oak); for (const h of [.9, 2.7, 5.7, 7.5]) put(it, rod(3.22 - Math.abs(h - 4.2) * .15, .5, 3.22 - Math.abs(h - 4.2) * .15, 30), iron, [0, h, 0]); };
  keg(side - 8, 0, back + 7); keg(side - 15, 0, back + 6); keg(side - 9, 0, back + 14.4); keg(side - 11.4, 8.5, back + 6.5);
  for (let y = 0; y < 6; y++) for (let i = 0; i < 9 - y % 2; i++) put(house, stem([[0, 0, -3], [.05, 0, 0], [0, 0, 3]], (t, a) => .9 * (1 + .06 * Math.sin(a * 3 + i)), 6, 12), i % 3 ? rind : post, [side - 28 + i * 1.9 - (8 - y % 2) * .05 + y % 2 * .95, floor + 1 + y * 1.66, back + 4.6]);
  for (const [x, z, h, turn] of [[side - 17, back + 15, 5.4, .2], [side - 23.4, back + 14, 4.4, -.3]] as const) { const crate = on(x, z, turn); for (let i = 0; i < 4; i++) { const y = .7 + i * (h - 1.4) / 3; for (const k of [-1, 1]) { put(crate, box(6, 1.1, .3), pale, [0, y, k * 2.6]); put(crate, box(.3, 1.1, 5.2), pale, [k * 2.9, y, 0]); } } for (let i = 0; i < 9; i++) put(crate, new THREE.SphereGeometry(.95, 18, 14), i % 3 ? stuff("glaze", 0xc43a2a, .3) : stuff("glaze", 0x9fae3f, .3), [(i % 3 - 1) * 1.7, h - .5 + i % 2 * .3, (Math.floor(i / 3) - 1) * 1.5]); }
  // A table laid for supper, with benches
  const table = on(58, 2, .16);
  shade(table, 0, .08, 0, 34, 24, .7);
  put(table, slab(25, 11, 1, .5), oak, [0, 10, 0]); for (const x of [-9, 9]) { put(table, box(1.4, 9, 7), post, [x, 4.6, 0]); put(table, box(2, .8, 9), post, [x, .5, 0]); } put(table, box(18, 1, 1), post, [0, 3.4, 0]);
  for (const z of [-9.6, 9.6]) { put(table, slab(23, 3.6, .8, .4), pale, [0, 6, z]); for (const x of [-8, 8]) put(table, box(1, 5.4, 3), post, [x, 2.7, z]); }
  put(table, slab(24.6, 3.6, .08, .2, .02), red, [0, 10.1, 0]);
  for (const x of [-8, 0, 8]) for (const z of [-3.9, 3.9]) { put(table, lathe([[0, 0], [1.2, 0], [1.9, .25], [2, .36], [0, .14]], 30), china, [x, 10.05, z]); put(table, lathe([[0, 0], [.6, 0], [.66, 1.7], [.58, 1.7], [.5, .3], [0, .3]], 20), x ? green : copper, [x + 2.9, 10.05, z * .8]); for (const k of [0, 1]) put(table, box(.14, .06, 1.9), brass, [x - 2.5 - k * .4, 10.12, z]); }
  put(table, lathe([[0, 0], [2.4, 0], [3, .9], [3.1, 1.1], [0, 1.1]], 36), copper, [-4, 10.1, 0]); put(table, dent(new THREE.SphereGeometry(2.7, 40, 14, 0, 7, 0, 1.57).scale(1, .34, 1), at => 1 + .05 * Math.sin(Math.atan2(at.z, at.x) * 16)), crust, [-4, 11.1, 0]);
  put(table, lathe([[0, 0], [1.3, 0], [2.3, 1.1], [2.5, 1.9], [2.3, 1.9], [0, .6]], 32), pale, [4.3, 10.1, 0]); for (let i = 0; i < 6; i++) put(table, new THREE.SphereGeometry(.8, 18, 14), stuff("glaze", i % 2 ? 0xd88a2a : 0xb92f2a, .35), [4.3 + Math.cos(i * 1.05) * 1.1, 12 + i % 2 * .5, Math.sin(i * 1.05) * 1.1]);
  for (const x of [-.6, .6]) candle(table, [x * 1.2, 10.1, x], 2.6 + x);
  // Antlers turned into a lamp hang over it
  const crown = group(house, [58, 15, 2]);
  put(crown, rod(.1, 20, .1, 6), iron, [0, 11, 0]); put(crown, new THREE.TorusGeometry(5.4, .34, 10, 44).rotateX(Math.PI / 2), rind);
  for (let i = 0; i < 6; i++) { const a = i * 1.047; put(crown, stem([[Math.cos(a) * 5, 0, Math.sin(a) * 5], [Math.cos(a) * 7.4, .6, Math.sin(a) * 7.4], [Math.cos(a) * 8, 3.4, Math.sin(a) * 8]], t => .34 * (1.1 - t), 16, 8), wool); put(crown, stem([[Math.cos(a) * 7, .5, Math.sin(a) * 7], [Math.cos(a + .2) * 7.4, 2.2, Math.sin(a + .2) * 7.4]], t => .24 * (1.1 - t), 8, 8), wool); candle(crown, [Math.cos(a + .5) * 5.4, .2, Math.sin(a + .5) * 5.4], 1.6); put(crown, tube([[Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4], [0, 6, 0]], .07), iron); }
  // On the right wall: the head of a moose made of wood, snow shoes and a window
  window_(1, 17, 40, 16, 17, 2);
  const moose = group(house, [inner, 20, 14], -Math.PI / 2), brown = stuff("fur", 0x6a4227, .9, {}, { fine: 1.2, depth: 1.6 });
  put(moose, slab(9, 11, 1, 2.6, .3).rotateX(Math.PI / 2), oak, [0, 0, .5]);
  put(moose, stem([[0, -1.5, 0], [0, .2, 3.4], [0, 2, 5.4]], t => 2.5 - t * .7, 26, 22), brown); put(moose, body([[7.4, -1.6, 0, 0, 0], [7.1, -1.5, 1.2, .9, 1.3], [5.4, -.9, 1.5, 1.2, 1.5], [3, .4, 1.3, 1.2, 1.3], [.6, 1.3, 1.5, 1.4, 1.4], [-.8, 1.3, .8, .8, .8], [-1.1, 1.3, 0, 0, 0]], 34, 24).rotateY(-Math.PI / 2), brown, [0, 1.4, 5]);
  for (const s of [-1, 1]) { put(moose, new THREE.SphereGeometry(.3, 14, 10), black, [s * 1.35, 3.1, 7]); put(moose, new THREE.SphereGeometry(1, 16, 10).scale(1.6, .7, .3), brown, [s * 2.5, 3.9, 4.8], { z: s * .4 }); put(moose, stem([[s * .8, 4, 5], [s * 3.4, 4.9, 4.8], [s * 5.6, 6.2, 4.6]], t => .42 - t * .08, 20, 12), wool); put(moose, slab(4.2, 3, .5, 1.3, .2).rotateX(Math.PI / 2), wool, [s * 7, 7.4, 4.5], { z: s * .5 }); for (let i = 0; i < 5; i++) put(moose, rod(.34, 2.8, .1, 8), wool, [s * (5.6 + i * .95), 9.4 - Math.abs(i - 2) * .3, 4.5], { z: -s * (i - 1) * .24 }); }
  for (const s of [-1, 1]) { const shoe = group(house, [inner + .2, 4, 26 + s * 2.4], -Math.PI / 2); shoe.rotation.x = 0; put(shoe, new THREE.TorusGeometry(2, .17, 8, 40).scale(.9, 2.3, 1), pale, [0, 0, .5]); for (let i = -4; i <= 4; i++) { put(shoe, rod(.05, 4.6 * Math.sqrt(1 - (i / 5) ** 2), .05, 5), wool, [0, i * .9, .5], { z: 1.1 }); put(shoe, rod(.05, 4.6 * Math.sqrt(1 - (i / 5) ** 2), .05, 5), wool, [0, i * .9, .5], { z: -1.1 }); } }
  // A clock as tall as a man, beside the chimney
  const tall = on(50.4, back + 5);
  put(tall, slab(6.6, 4.6, 2.2, .3), post, [0, 2.2, 0]); put(tall, box(4.8, 15, 3.4), oak, [0, 9, 0]); put(tall, slab(6.4, 4.4, 7, .3), oak, [0, 23, 0]); put(tall, new THREE.ConeGeometry(4.5, 3, 4, 1).rotateY(Math.PI / 4).scale(1, 1, .7), post, [0, 24.4, 0]); put(tall, box(3.2, 11, .2), black, [0, 9.4, 1.7]); put(tall, new THREE.CircleGeometry(2.5, 36), china, [0, 19.6, 2.24]); put(tall, new THREE.TorusGeometry(2.55, .2, 10, 40), brass, [0, 19.6, 2.24]);
  for (let i = 0; i < 12; i++) put(tall, box(.14, .44, .06).translate(0, 2.05, 0), black, [0, 19.6, 2.3], { z: i * Math.PI / 6 }); for (const [long, turn] of [[1.3, 1.1], [1.9, -.7]]) put(tall, box(.16, long, .07).translate(0, long / 2, 0), black, [0, 19.6, 2.34], { z: turn });
  put(tall, rod(.07, 8, .07, 8), brass, [0, 10, 1.9]); put(tall, rod(1.1, .3, 1.1, 28).rotateX(Math.PI / 2), brass, [0, 6, 1.95]);

  // --- Left ---
  // A wall of shelves in the corner
  const wall = on(-62, back + 4.4);
  put(wall, box(34, 36, .8), oak, [0, 18, -2.4]); for (const x of [-17, -5.6, 5.6, 17]) put(wall, box(.9, 36, 5.6), oak, [x, 18, 0]); for (let i = 0; i < 5; i++) put(wall, box(35, .8, 5.8), oak, [0, .8 + i * 8.8, 0]);
  for (let i = 0; i < 4; i++) for (const k of [-1, 0, 1]) if ((i * 2 + k + 4) % 4 !== 3) books(group(wall, [k * 11.2, 1.2 + i * 8.8, .3]), 9.8, 1, 7.6, [0x8c2f2c, 0x2f5f4c, 0x31506e, 0xc79a4a, 0x5a3a55, 0xb9a889], i * 3 + k + 20);
  const globe = group(wall, [11.2, 10, .8]); put(globe, rod(1.2, .4, 1.1, 24), brass, [0, .2, 0]); put(globe, rod(.2, 1.6, .2, 8), brass, [0, 1, 0]); put(globe, new THREE.SphereGeometry(2, 30, 20), stuff("glaze", 0xffffff, .3, { map: picture(256, 128, c => { c.fillStyle = "#3f7fa6"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#c9b06a"; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(random() * 256, 24 + random() * 80, 8 + random() * 20, 5 + random() * 12, random() * 3, 0, 7); c.fill(); } }) }), [0, 3.6, 0]); put(globe, new THREE.TorusGeometry(2.25, .12, 8, 36), brass, [0, 3.6, 0], { y: .6 });
  // A ladder that leans on them
  for (const s of [-1, 1]) put(house, rod(.34, 33, .3, 10), pale, [-72 + s * 2, floor + 16, back + 11], { x: -.22 }); for (let i = 0; i < 9; i++) put(house, rod(.24, 4, .24, 8).rotateZ(Math.PI / 2), pale, [-72, floor + 2 + i * 3.4, back + 14 - i * .76]);
  // The piano, with a song on it
  const piano = on(-side + 6.6, -3, Math.PI / 2);
  shade(piano, 0, .08, 3, 34, 20, .7);
  put(piano, slab(25, 6, 1, .2), black, [0, 20, -1]); put(piano, box(24.4, 19, 5), black, [0, 9.7, -1]); put(piano, slab(24.4, 6, 1.4, .3), black, [0, 11.2, 3.8]); for (const x of [-11.6, 11.6]) { put(piano, box(1.2, 10.4, 1.4), black, [x, 5.2, 6]); put(piano, box(1.2, 2.2, 6), black, [x, 12, 3.8]); }
  put(piano, box(21.8, .5, 3.6), china, [0, 11.9, 4.4]); for (let i = 0; i < 35; i++) { if (i) put(piano, box(.05, .52, 3.6), black, [-10.9 + i * .623, 11.91, 4.41]); if (![2, 6].includes(i % 7)) put(piano, box(.36, .5, 2.2), black, [-10.6 + i * .623 + .31 - .3, 12.3, 3.7]); }
  for (const x of [-2.2, 2.2]) put(piano, new THREE.PlaneGeometry(4.2, 5.4), stuff("paper", 0xffffff, .9, { side: THREE.DoubleSide, map: picture(168, 216, c => { c.fillStyle = "#fbf3df"; c.fillRect(0, 0, 168, 216); c.fillStyle = "#3a2c22"; for (let y = 22; y < 200; y += 36) { for (let k = 0; k < 5; k++) c.fillRect(12, y + k * 4, 144, 1); for (let i = 0; i < 12; i++) { const at = y + random() * 16; c.beginPath(); c.ellipse(20 + i * 11.6, at, 3, 2.2, -.3, 0, 7); c.fill(); c.fillRect(22 + i * 11.6, at - 12, 1.2, 12); } } }) }), [x, 16, 2], { x: -.16 });
  for (const x of [-9, 9]) { put(piano, rod(1, .3, .9, 20), brass, [x, 20.6, -.6]); candle(piano, [x, 20.7, -.6], 2.4); } for (const x of [-1, 1]) put(piano, box(.7, .2, 2), brass, [x * 1.1, .8, 3]);
  put(piano, slab(9, 4.4, 1.2, .5, .3), leather, [0, 7.4, 11]); for (const x of [-3.6, 3.6]) for (const z of [-1.4, 1.4]) put(piano, rod(.34, 6.4, .3, 12), black, [x, 3.2, 11 + z]);
  framed(-1, 17, -13, 9, 7, hills("#f2c9a0", ["#c58a78", "#7d6a86", "#3f4a63"], "#fff2cf")); framed(-1, 18, 4, 7, 9, (c, w, h) => { c.fillStyle = "#e9dfc6"; c.fillRect(0, 0, w, h); c.fillStyle = "#5a4330"; c.beginPath(); c.ellipse(w * .46, h * .62, w * .24, h * .15, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(w * .7, h * .42, w * .1, h * .08, .4, 0, 7); c.fill(); c.lineWidth = 9; c.strokeStyle = "#5a4330"; c.beginPath(); c.moveTo(w * .62, h * .6); c.lineTo(w * .68, h * .44); for (const x of [.3, .38, .56, .62]) { c.moveTo(w * x, h * .7); c.lineTo(w * x, h * .88); } c.stroke(); c.lineWidth = 4; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(w * .69, h * .36); c.lineTo(w * (.69 + s * .1), h * .22); c.moveTo(w * (.69 + s * .06), h * .28); c.lineTo(w * (.69 + s * .15), h * .26); } c.stroke(); });
  window_(-1, 16, 25, 17, 18, 5);
  // A sofa with pillows, a low table with a game of draughts, and a rug of its own
  put(house, rod(14.6, .5, 14.8, 60).scale(1.15, 1, .8), stuff("cloth", 0x31506e, .98, {}, { fine: .7, depth: 2.6 }), [-57, floor + .25, 12]); put(house, rod(12, .54, 12, 60).scale(1.15, 1, .8), wool, [-57, floor + .28, 12]); put(house, rod(10.6, .58, 10.6, 60).scale(1.15, 1, .8), blue, [-57, floor + .3, 12]);
  const sofa = on(-66, 15, 1.35);
  shade(sofa, 0, .6, 0, 30, 15, .6);
  put(sofa, slab(24, 9, 3, 1, .5), green, [0, 4.8, 0]); for (const x of [-5.6, 5.6]) put(sofa, slab(10.8, 8, 2, 1.1, .7), green, [x, 6.9, .6]); put(sofa, slab(24, 9, 3, 1.6, .8).rotateX(Math.PI / 2), green, [0, 9.6, -2.4], { x: -.14 }); for (const x of [-12.2, 12.2]) { put(sofa, slab(3, 9.4, 6.4, 1, .6), green, [x, 9, 0]); for (const z of [-3.4, 3.4]) put(sofa, rod(.5, 2, .6, 12), oak, [x * .92, 1, z]); }
  for (const [x, made, z] of [[-8.6, red, .2], [-4.4, wool, -.15], [8.4, blue, -.25]] as const) put(sofa, slab(4.4, 4.4, 1.6, 1.3, .7).rotateX(Math.PI / 2), made, [x, 9.9, 1], { x: -.3, z });
  const low = on(-50, 9, 1.35);
  shade(low, 0, .7, 0, 15, 11, .6); put(low, slab(11, 7, .7, .5), oak, [0, 5.4, 0]); for (const x of [-4.4, 4.4]) for (const z of [-2.5, 2.5]) put(low, rod(.4, 5, .5, 12), oak, [x, 2.5, z]);
  put(low, slab(4.4, 4.4, .3, .1, .05), stuff("wood", 0xffffff, .5, { map: picture(128, 128, c => { for (let i = 0; i < 64; i++) { c.fillStyle = (i + (i >> 3)) % 2 ? "#4a2a18" : "#e6c89a"; c.fillRect(i % 8 * 16, (i >> 3) * 16, 16, 16); } }) }), [-1, 5.7, 0]);
  for (let i = 0; i < 11; i++) put(low, rod(.22, .18, .22, 14), i % 2 ? red : china, [-2.8 + (i * 3 % 8) * .52, 5.84, -1.8 + (i * 5 % 8) * .52]); put(low, lathe([[0, 0], [1, 0], [1.5, .8], [1.3, 2], [.5, 2.4], [0, 2.4]], 26), blue, [3.6, 5.5, .8]); put(low, stem([[4.9, 6.2, .8], [5.9, 6.6, .8], [6.2, 7.6, .8]], () => .24, 12, 8), blue);
  // An iron stove in the corner, with its pipe and copper pans on a rail
  const stove = on(-side + 8, back + 19, .9);
  shade(stove, 0, .08, 0, 17, 15, .75);
  put(stove, slab(12, 11, .8, .4), stone[1], [0, .8, 0]); for (const x of [-3, 3]) for (const z of [-2.6, 2.6]) put(stove, rod(.4, 2, .6, 10), iron, [x, 1.6, z]); put(stove, slab(8.4, 7, 9, 1, .4), iron, [0, 11.4, 0]); put(stove, slab(9.4, 8, .6, .8), iron, [0, 12, 0]);
  put(stove, slab(5, 4, .3, .5, .1).rotateX(Math.PI / 2), black, [0, 7, 3.6]); put(stove, slab(4, 3, .1, .4, .03).rotateX(Math.PI / 2), stuff("glaze", 0xff9a4a, .4, { emissive: 0xff6a1c, emissiveIntensity: 1.9 }), [0, 7, 3.72]); for (const x of [-1, 0, 1]) put(stove, box(.16, 3, .1), iron, [x, 7, 3.84]); put(stove, rod(.2, 1.4, .2, 10).rotateZ(Math.PI / 2), brass, [1.6, 4.4, 4]);
  put(stove, rod(1.2, 40, 1.2, 24), iron, [0, 31, -1.6]); for (const y of [13, 22, 32]) put(stove, new THREE.TorusGeometry(1.25, .2, 8, 28).rotateX(Math.PI / 2), iron, [0, y, -1.6]);
  put(stove, lathe([[0, 0], [1.9, 0], [2.3, 1], [2, 2.6], [1, 3.2], [0, 3.3]], 30), copper, [1.6, 12, 1]); put(stove, stem([[3.4, 13.2, 1], [4.6, 13.8, 1], [5, 15, 1]], t => .4 - t * .18, 12, 10), copper); put(stove, tube([[-.2, 14.4, 1], [1.6, 17.2, 1], [3.4, 14.4, 1]], .15), iron); put(stove, new THREE.SphereGeometry(.3, 10, 8), brass, [1.6, 15.4, 1]);
  const rail = group(house, [-inner, 13, back + 31], Math.PI / 2); put(rail, rod(.2, 13, .2, 10).rotateZ(Math.PI / 2), iron, [0, 0, 1.4]);
  for (const [i, r] of [1.9, 1.5, 1.2, .9].entries()) { put(rail, rod(r, .9, r * .9, 28).rotateX(Math.PI / 2), copper, [-4.6 + i * 3.1, -3.4, 1.4]); put(rail, box(.34, 2.8, .2), iron, [-4.6 + i * 3.1, -1.6 + (1.9 - r) * -.2, 1.3]); }
  // Snow gear left by the wall, a rocking horse and a gramophone
  const sled = on(-side + 12, 38, 1.3); for (const s of [-1, 1]) put(sled, stem([[-8, 1, s * 2.4], [0, .5, s * 2.4], [6, .6, s * 2.4], [8.6, 2.4, s * 2.4], [7.8, 4.2, s * 2.4]], () => .32, 40, 10), red); for (let i = 0; i < 5; i++) put(sled, slab(14, .9, .3, .2, .08), pale, [-1, 3, -2.2 + i * 1.1]); for (const x of [-5, 0, 4]) for (const s of [-1, 1]) put(sled, rod(.24, 2.2, .24, 8), oak, [x, 1.7, s * 2.4]);
  const horse = on(-44, 24, 2.3); shade(horse, 0, .08, 0, 15, 9, .6); for (const s of [-1, 1]) { put(horse, stem([[-6.4, 2, s * 2.2], [-3, .5, s * 2.2], [0, .2, s * 2.2], [3, .5, s * 2.2], [6.4, 2, s * 2.2]], () => .4, 30, 10), red); for (const x of [-2.8, 2.8]) put(horse, rod(.5, 5.4, .7, 12), pale, [x, 3, s * 1.7], { x: s * .18, z: x * .05 }); put(horse, new THREE.SphereGeometry(.2, 10, 8), black, [5, 11.6, s * .8]); }
  put(horse, body([[4.2, 7, .6, .6, .6], [3, 7, 1.9, 1.9, 1.6], [0, 6.5, 1.7, 1.8, 1.7], [-3, 6.9, 1.9, 1.9, 1.7], [-4.2, 7, .4, .4, .4]], 30, 22), pale); put(horse, stem([[2.8, 7.6, 0], [4, 10, 0], [4.9, 11.9, 0]], t => 1.5 - t * .5, 20, 16), pale); put(horse, body([[7.6, 10.2, 0, 0, 0], [7.3, 10.2, .6, .6, .6], [5.6, 11.2, .9, .9, .8], [4.2, 11.9, .8, .8, .8], [3.7, 12, 0, 0, 0]], 24, 16), pale); put(horse, stem([[4.6, 13, 0], [3.2, 11.6, 0], [2.2, 9, 0]], t => .75 - t * .3, 20, 10).scale(1, 1, .6), brown); put(horse, stem([[-4, 7.6, 0], [-5.8, 7.4, 0], [-6.4, 4.4, 0]], t => .7 * (1.1 - t), 20, 10), brown); put(horse, slab(3.4, 3.8, .7, .6, .3), red, [0, 8.8, 0]); put(horse, rod(.2, 4.4, .2, 10).rotateX(Math.PI / 2), oak, [4, 10.6, 0]);
  const music = on(-50, back + 9, .3); shade(music, 0, .08, 0, 11, 11, .65); put(music, slab(7.4, 7, 9, .3), oak, [0, 9, 0]); put(music, slab(6, 6, 1.8, .3), pale, [0, 10.8, 0]); put(music, rod(2.6, .2, 2.6, 36), black, [0, 11, 0]); put(music, rod(.8, .22, .8, 20), red, [0, 11.03, 0]); put(music, stem([[2.4, 11, -2.6], [2.6, 14, -3], [1.4, 15.6, -2.2]], () => .28, 16, 10), brass); put(music, lathe([[.3, 0], [.5, 1.6], [1.3, 3.2], [3, 4.6], [4.2, 5]], 40), stuff("metal", 0xd9a548, .3, { metalness: .9, side: THREE.DoubleSide }), [1.4, 15.4, -2.2], { x: 1.0, z: .4 });
  // Chairs, lanterns over both ends, and bunting of pine between the beams
  chairAt(42, 10, -1.9, red); chairAt(-40, -33, .5, blue);
  for (const [x, y, z] of [[-60, 21, 4], [-70, 24, -22], [66, 22, 22]]) { const hung = group(house, [x, y, z]); put(hung, rod(.09, 12, .09, 8), iron, [0, 8, 0]); put(hung, lathe([[0, 3.6], [.5, 3.4], [2, 2.2], [2.1, 2], [0, 2]], 6), iron); put(hung, rod(1.9, .4, 1.9, 6), iron, [0, -2, 0]); put(hung, rod(1.5, 3.8, 1.5, 6), glow); }
  for (const s of [-1, 1]) for (let i = 0; i < 44; i++) { const t = i / 43, z = back + 6 + t * 62, y = 25.5 - Math.abs(Math.sin(t * Math.PI * 3)) * 3.6; if (s > 0 && z < 20) continue; for (const k of [-1, 1]) put(house, new THREE.ConeGeometry(.3, 2.2, 5), green, [s * (inner - .8), y, z], { x: k * 1.1 + random() * .5, z: random() * .6 }); if (i % 4 === 0) put(house, new THREE.SphereGeometry(.42, 12, 10), i % 8 ? flame : red, [s * (inner - 1.4), y - .5, z]); }
  for (const [x, z, power] of [[-62, 4, 620], [62, 4, 620]]) { const light = new THREE.PointLight(0xffb878, power, 85, 1.6); light.position.set(x, 11, z); house.add(light); }
}
