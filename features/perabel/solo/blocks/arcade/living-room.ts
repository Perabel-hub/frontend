import * as THREE from "three";
import { books, shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { body, dent, join, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { fuzz } from "@/features/perabel/solo/blocks/arcade/props";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type House = { house: THREE.Group; stuff: Stuff; random: () => number; detailed: boolean; floor: number; back: number; brass: THREE.Material; iron: THREE.Material; wool: THREE.Material; red: THREE.Material; green: THREE.Material; post: THREE.Material };

/** What makes the house of logs a home: an armchair with a blanket, a lamp and a cup on a side table, a bookcase, curtains, pictures, skis, a lantern, and a cat that sleeps by the fire. */
export function livingRoom({ house, stuff, random, detailed, floor, back, brass, iron, wool, red, green, post }: House) {
  const plaid = (a: string, b: string, c_: string) => { const made = picture(256, 256, c => { c.fillStyle = a; c.fillRect(0, 0, 256, 256); c.globalAlpha = .55; for (const [at, w, ink] of [[20, 52, b], [150, 52, b], [100, 10, c_], [230, 10, c_]] as const) { c.fillStyle = ink; c.fillRect(at, 0, w, 256); c.fillRect(0, at, 256, w); } c.globalAlpha = .12; c.fillStyle = "#fff"; for (let i = 0; i < 256; i += 4) { c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 256, 1); } }); made.wrapS = made.wrapT = THREE.RepeatWrapping; return made; };
  const check = plaid("#a8262b", "#3a1216", "#f0d9a8"), linen = stuff("cloth", 0xffffff, .95, { map: check, side: THREE.DoubleSide }, { fine: 1.2, depth: 1.4, scatter: 0xff7a50 }), oak = stuff("wood", 0x8a5a34, .55, {}, { depth: 1.4 }), leather = stuff("leather", 0x7a4526, .5, {}, { depth: 1.5 }), paper = (map: THREE.Texture) => stuff("paper", 0xffffff, .8, { map });

  // The armchair, turned to the fire, with a cushion and a blanket that hangs over its arm
  const chair = group(house, [-23.5, floor, 1.5], .72);
  shade(chair, 0, .08, 0, 20, 19, .75);
  for (const x of [-4.6, 4.6]) for (const z of [-4, 4.4]) put(chair, lathe([[0, 0], [.45, 0], [.62, 1.2], [.5, 1.9], [0, 1.9]], 18), oak, [x, 0, z]);
  const puffy = (w: number, h: number, d: number) => { const made = new THREE.BoxGeometry(w, h, d, 18, 12, 18), at = made.getAttribute("position"), r = Math.min(w, h, d) * .36; for (let i = 0; i < at.count; i++) { const p = [at.getX(i), at.getY(i), at.getZ(i)], c = p.map((v, k) => THREE.MathUtils.clamp(v, -[w, h, d][k] / 2 + r, [w, h, d][k] / 2 - r)), off = p.map((v, k) => v - c[k]), far = Math.hypot(...off) || 1; const swell = 1 + .05 * Math.cos(p[0] / w * 3) * Math.cos(p[2] / d * 3); at.setXYZ(i, c[0] + off[0] / far * r, (c[1] + off[1] / far * r) * swell, c[2] + off[2] / far * r); } made.computeVertexNormals(); return made; };
  put(chair, puffy(11, 3, 10.4), leather, [0, 3.3, 0]); put(chair, puffy(7.6, 2.2, 8.6), leather, [0, 5.4, .7]); put(chair, puffy(9.6, 11.6, 3), leather, [0, 9.6, -4.2], { x: -.14 });
  for (const s of [-1, 1]) { put(chair, puffy(2.5, 5.2, 10), leather, [s * 4.9, 5.6, .1]); put(chair, rod(1.5, 9.8, 1.5, 28).rotateX(Math.PI / 2), leather, [s * 5, 8.1, .1]); put(chair, new THREE.SphereGeometry(1.5, 24, 16).scale(1, 1, .24), leather, [s * 5, 8.1, 5]); for (let i = 0; i < 9; i++) put(chair, new THREE.SphereGeometry(.14, 8, 6), brass, [s * 5 + Math.cos(i * .7) * 1.2, 8.1 + Math.sin(i * .7) * 1.2, 5.3]); }
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) put(chair, new THREE.SphereGeometry(.2, 10, 8), leather, [(x - 1) * 2.5, 8 + y * 2.3, -2.55 - y * .3]);
  put(chair, puffy(5, 4.6, 1.9), stuff("cloth", 0x2f6d4c, .95, {}, { depth: 2.4 }), [.8, 8.1, -1.2], { x: -.3, z: .2 });
  const throw_ = new THREE.PlaneGeometry(6.4, 13, 22, 40), at = throw_.getAttribute("position");
  for (let i = 0; i < at.count; i++) { const u = at.getX(i), v = at.getY(i) / 13 + .5, over = (v - .5) * 13, a = THREE.MathUtils.clamp(over / 1.66, -1.57, 1.57), rest = over - a * 1.66; at.setXYZ(i, 5 + Math.sin(a) * 1.66 + Math.sin(u * 2.2 + v * 5) * .12 * Math.abs(a), 8.1 + Math.cos(a) * 1.66 - Math.abs(rest), u + Math.sin(v * 7) * .2 - .4); }
  throw_.computeVertexNormals();
  put(chair, throw_, linen);
  for (let i = 0; i < 22; i++) put(chair, rod(.05, .8, .09, 5), wool, [6.72, 2.55, -3.5 + i * .29]);

  // A side table with a lamp, a cup of cocoa and a book that waits
  const table = group(house, [22.5, floor, -6.5]);
  shade(table, 0, .08, 0, 15, 14, .7);
  put(table, rod(4.2, .55, 4.3, 44), oak, [0, 7.4, 0]); put(table, lathe([[0, 0], [2.6, 0], [2.3, .5], [.7, 1.1], [.5, 3], [.95, 4.4], [.5, 5.6], [.9, 7.2], [0, 7.2]], 32), oak);
  put(table, lathe([[0, 0], [1.1, 0], [1.2, .4], [.55, .9], [1, 2.1], [.8, 3.2], [.25, 3.8], [.2, 5], [0, 5]], 36), stuff("glaze", 0x2f5f78, .2), [-1.4, 7.7, -1.3]);
  const shadeOf = stuff("cloth", 0xffe2b4, .9, { side: THREE.DoubleSide, emissive: 0xffa95a, emissiveIntensity: .85 }, { scatter: 0xffb060 });
  put(table, lathe([[2.7, 0], [1.7, 3.3]], 44), shadeOf, [-1.4, 11.8, -1.3]); for (const [r, y] of [[2.7, 0], [1.7, 3.3]]) put(table, new THREE.TorusGeometry(r, .07, 8, 44).rotateX(Math.PI / 2), brass, [-1.4, 11.8 + y, -1.3]);
  put(table, lathe([[0, 0], [.95, 0], [1.05, .1], [1.1, 2], [1, 2], [.95, .3], [0, .3]], 32), stuff("glaze", 0xd9493f, .25), [1.5, 7.7, 1.1]); put(table, rod(.98, .05, .98, 28), stuff("glaze", 0x5a3018, .4), [1.5, 9.4, 1.1]); put(table, new THREE.TorusGeometry(.6, .15, 10, 24), stuff("glaze", 0xd9493f, .25), [2.7, 8.7, 1.1]);
  for (let i = 0; i < 4; i++) put(table, slab(.5, .5, .36, .14, .08), stuff("plain", 0xfff8ec, .9), [1.2 + i % 2 * .5, 9.62, .85 + Math.floor(i / 2) * .5], { y: i });
  put(table, slab(2.6, 3.6, .7, .12, .04), stuff("leather", 0x31506e, .6), [-1.3, 8.4, 1.9], { y: .5 });
  const lamp = new THREE.PointLight(0xffb266, 210, 42, 1.7);
  lamp.position.set(21, floor + 13, -6);
  house.add(lamp);

  // The cat: a curl of fur on a cushion by the fire
  const bed = group(house, [16.8, floor + .55, 5.2], -.5), parts: THREE.BufferGeometry[] = [], pale: THREE.BufferGeometry[] = [];
  shade(bed, 0, .04, 0, 13, 11, .7);
  put(bed, dent(new THREE.TorusGeometry(3.5, .95, 18, 60).rotateX(Math.PI / 2).scale(1.12, .9, .95), spot => 1 + .02 * Math.sin(Math.atan2(spot.z, spot.x) * 26)), linen, [0, .8, 0]); put(bed, rod(3.5, .7, 3.5, 40), wool, [0, .5, 0]);
  parts.push(stem([[1.9, 1.5, 1.1], [.6, 1.75, 2], [-1.3, 1.85, 1.3], [-1.9, 1.8, -.5], [-.6, 1.6, -1.9], [1, 1.35, -1.9]], t => 1.45 * Math.sin(Math.PI * (.14 + t * .76)) ** .7, 50, 26));
  parts.push(new THREE.SphereGeometry(1.14, 30, 22).scale(1.05, .92, 1).translate(2.05, 1.95, 1.15));
  for (const s of [-1, 1]) parts.push(new THREE.ConeGeometry(.42, .85, 14).scale(1, 1, .55).rotateY(-.6).translate(2.15 + s * .48, 3, .95 - s * .45));
  parts.push(stem([[1, 1.1, -1.9], [2.4, 1.1, -1.6], [3, 1.15, -.3], [2.9, 1.2, 1]], t => .42 * (1 - t * .45), 30, 14));
  pale.push(new THREE.SphereGeometry(.5, 20, 14).scale(1.1, .7, 1).translate(2.85, 1.65, 1.75), new THREE.SphereGeometry(.46, 18, 12).scale(1.5, .7, 1).translate(1.9, 1, 2.2));
  fuzz(bed, join(parts), 0xd98a45, { long: .22, layers: detailed ? 14 : 7, dense: 10 }); fuzz(bed, join(pale), 0xfff0dc, { long: .14, layers: detailed ? 9 : 5, dense: 11 });
  put(bed, new THREE.SphereGeometry(.13, 10, 8).scale(1.3, .8, 1), stuff("leather", 0xd8747a, .5), [3.28, 1.82, 2]);
  for (const s of [-1, 1]) put(bed, tube([[2.72 + s * .34, 2.22, 1.9 - s * .4], [2.86 + s * .28, 2.12, 2 - s * .36], [2.98 + s * .2, 2.2, 2 - s * .24]], .035), stuff("plastic", 0x2a1a14, .7));
  // A basket of wool with two needles
  const basket = group(house, [-14.6, floor + .55, 7]), straw = stuff("fur", 0xc49a5c, .9, {}, { fine: 1.4, depth: 1.8 });
  shade(basket, 0, .04, 0, 8, 7, .65);
  for (let i = 0; i < 7; i++) put(basket, dent(new THREE.TorusGeometry(1.5 + i * .09, .2, 8, 46).rotateX(Math.PI / 2), spot => 1 + .05 * Math.sin(Math.atan2(spot.z, spot.x) * 24 + i * 3.14)), straw, [0, .2 + i * .32, 0]);
  for (const [x, y, z, r, made] of [[-.6, 2.5, .3, .95, red], [.75, 2.45, -.2, .85, green], [.1, 2.9, -.75, .75, wool]] as const) put(basket, dent(lump(r, 12), spot => 1 + .035 * Math.sin((spot.x + spot.y * 1.4) * 24 / r) + .03 * Math.sin((spot.z - spot.y) * 21 / r)), made, [x, y, z]);
  for (const s of [-1, 1]) { put(basket, rod(.07, 4.4, .05, 8), oak, [s * .5, 4, .1], { z: s * .4, x: .2 }); put(basket, new THREE.SphereGeometry(.16, 10, 8), red, [s * .5 - s * .86, 6.02, .5]); }

  // Curtains beside the window, and above it skis that cross behind a shield
  for (const [x, flip] of [[-32, 1], [18.2, -1]]) {
    const fold = new THREE.PlaneGeometry(6.6, 36, 60, 20), p = fold.getAttribute("position"), uv = fold.getAttribute("uv");
    for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 36 + .5, tie = Math.exp(-((v - .36) ** 2) * 40), u = p.getX(i); p.setXYZ(i, u * (1 - tie * .5) + flip * -tie * 1.3, p.getY(i), Math.sin(u * 5.2) * .55 * (1 - tie * .4)); uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 8); }
    fold.computeVertexNormals();
    put(house, fold, linen, [x, 9.4, back + 3.6]); put(house, new THREE.TorusGeometry(1.75, .24, 10, 30).rotateX(Math.PI / 2).scale(1, 1, .5), brass, [x - flip * 1.3, 4.4, back + 3.6]);
  }
  put(house, rod(.34, 58, .34, 16), oak, [-7, 27.8, back + 3.4], { z: Math.PI / 2 }); for (const x of [-36.4, 22.4]) put(house, new THREE.SphereGeometry(.8, 20, 14), brass, [x, 27.8, back + 3.4]);
  for (let i = 0; i < 16; i++) { const left = i < 8; put(house, new THREE.TorusGeometry(.5, .09, 8, 20).rotateY(Math.PI / 2), brass, [(left ? -35 : 15.2) + i % 8 * .86, 27.7, back + 3.4]); }
  // Beside the chimney: shelves with books, a globe and a small ship
  const shelf = group(house, [-42.5, floor, -12], Math.PI / 2);
  put(shelf, box(22, 34, .8), oak, [0, 17, -2.6]); for (const x of [-11, 0, 11]) put(shelf, box(.8, 34, 5.6), oak, [x, 17, 0]); for (let i = 0; i < 5; i++) put(shelf, box(22.6, .7, 5.8), oak, [0, .8 + i * 8.2, 0]);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) if ((i + s) % 3) books(group(shelf, [s * 5.5, 1.2 + i * 8.2, 0]), 9.4, 1, 7.4, [0x8c2f2c, 0x2f5f4c, 0x31506e, 0xc79a4a, 0x5a3a55], i * 3 + s + 4);
  // Pictures on the logs, in frames of wood
  const view = (at_: Place3, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, turn = 0) => { const root = group(house, at_, turn); put(root, slab(w + 1.3, h + 1.3, .6, .2, .12).rotateX(Math.PI / 2), oak, [0, 0, 0]); put(root, new THREE.PlaneGeometry(w, h), paper(picture(Math.round(w * 40), Math.round(h * 40), draw)), [0, 0, .1]); };
  const sheetOf = (c: CanvasRenderingContext2D) => [c.canvas.width, c.canvas.height] as const;
  view([26.4, 21, back + 2.6], 7.4, 9.4, c => { const [w, h] = sheetOf(c), sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#22406a"); sky.addColorStop(.7, "#f0a878"); c.fillStyle = sky; c.fillRect(0, 0, w, h); for (const [y, ink, k] of [[.5, "#8fa3c8", 3], [.62, "#4f6a92", 5], [.76, "#24364f", 9]] as const) { c.fillStyle = ink; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 40; i++) c.lineTo(i / 40 * w, h * (y - .13 * Math.abs(Math.sin(i / 40 * k + y * 9)))); c.lineTo(w, h); c.fill(); } c.fillStyle = "#fff6dc"; c.beginPath(); c.arc(w * .7, h * .2, w * .07, 0, 7); c.fill(); });
  view([-46.1, 12, 14], 10, 7.6, c => { const [w, h] = sheetOf(c); c.fillStyle = "#dfe9ee"; c.fillRect(0, 0, w, h); c.fillStyle = "#f7fbff"; c.fillRect(0, h * .6, w, h * .4); for (let i = 0; i < 11; i++) { const x = (i * 37 % 100) / 100 * w, s = 30 + i % 4 * 18; c.fillStyle = i % 2 ? "#2f5a44" : "#3f6f55"; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x, h * .64 - s * 2 + k * s * .5); c.lineTo(x + s * (.4 + k * .16), h * .64 - s + k * s * .5); c.lineTo(x - s * (.4 + k * .16), h * .64 - s + k * s * .5); c.fill(); } } c.fillStyle = "#8c3a2a"; c.fillRect(w * .56, h * .52, w * .16, h * .15); c.fillStyle = "#4a2418"; c.beginPath(); c.moveTo(w * .54, h * .53); c.lineTo(w * .64, h * .42); c.lineTo(w * .74, h * .53); c.fill(); }, Math.PI / 2);
  const skis = group(house, [-7, 30.4, back + 3.4]);
  for (const s of [-1, 1]) {
    put(skis, stem([[-13, 0, 0], [0, 0, 0], [12, 0, 0], [13.6, .15, .7], [14.6, .3, 1.7]], (t, a) => (Math.abs(Math.cos(a)) * .75 + .1) * (t > .94 ? Math.sqrt(Math.max(0, (1 - t) / .06)) : 1), 40, 16), s < 0 ? red : green, [0, 0, s * .3], { z: s * .16 + (s < 0 ? Math.PI : 0) });
    put(skis, slab(2.2, 1.2, .5, .2, .1), leather, [0, 0, s * .3 + .6], { z: s * .16 });
  }
  // Lanterns of iron on the beams, and warm bulbs on the wire over the window
  for (const [x, y, z] of [[-27, 23, -16], [27, 24, -14]]) {
    const hung = group(house, [x, y, z]);
    put(hung, rod(.09, 9, .09, 8), iron, [0, 7.6, 0]); put(hung, lathe([[0, 3.6], [.5, 3.4], [2, 2.2], [2.1, 2], [0, 2]], 6), iron); put(hung, rod(1.9, .4, 1.9, 6), iron, [0, -2, 0]);
    for (let i = 0; i < 6; i++) put(hung, rod(.12, 4, .12, 6), iron, [Math.cos(i * 1.047) * 1.75, 0, Math.sin(i * 1.047) * 1.75]);
    put(hung, rod(1.5, 3.8, 1.5, 6), stuff("glaze", 0xffd9a0, .3, { emissive: 0xffa04a, emissiveIntensity: 1.25 }));
  }
  const line: Place3[] = [[-46, 27, -38], [-30, 22, -37], [-8, 25.4, -37], [10, 22, -37], [26, 26, -37]], curve = new THREE.CatmullRomCurve3(line.map(p => new THREE.Vector3(...p))), warm = stuff("glaze", 0xffdf9a, .3, { emissive: 0xffb347, emissiveIntensity: 2.4 }), spot = new THREE.Vector3();
  for (let i = 1; i < 26; i++) { curve.getPointAt(i / 26, spot); put(house, rod(.15, .4, .15, 8), iron, [spot.x, spot.y - .2, spot.z]); put(house, new THREE.SphereGeometry(.42, 16, 12).scale(1, 1.25, 1), warm, [spot.x, spot.y - .8, spot.z]); }
  // A wreath on the chimney, boots that dry, and an axe beside the wood
  const wreath = group(house, [33.2, 9, -23.4], -.42), berry = stuff("glaze", 0xc8202a, .2);
  for (let i = 0; i < 46; i++) { const a = i * .1366; for (const s of [-1, 1]) put(wreath, new THREE.ConeGeometry(.2, 1.6, 5), green, [Math.cos(a) * 2.5, Math.sin(a) * 2.5, random() * .5], { z: a + s * .7 + random() * .3, x: s * .4 }); if (i % 6 === 0) put(wreath, new THREE.SphereGeometry(.24, 14, 10), berry, [Math.cos(a) * 2.45, Math.sin(a) * 2.45, .8]); }
  for (const x of [0, 2.4]) { const boot = group(house, [26 + x, floor, -18], -.3); put(boot, body([[2.2, .6, 0, 0, 0], [2, .6, .5, .5, .55], [1.1, .7, .75, .6, .8], [0, .8, 1, .7, .78], [-.9, .8, .9, .7, .72], [-1.2, .7, 0, 0, 0]], 30, 20).rotateY(-Math.PI / 2), leather); put(boot, lathe([[.82, 0], [.86, 2.4], [1, 2.7], [.9, 2.75], [.7, 2]], 26), leather, [0, .9, -.3]); put(boot, new THREE.TorusGeometry(.95, .22, 10, 28).rotateX(Math.PI / 2), wool, [0, 3.6, -.3]); }
  put(house, stem([[17, floor + .6, -18.6], [17.3, floor + 4, -19.2], [17.2, floor + 8.6, -20]], (t, a) => .26 * (1 + .25 * Math.sin(t * 4)) * (1 + .15 * Math.cos(a * 2)), 24, 14), oak); put(house, slab(2.6, 1.5, .4, .2, .1).rotateX(Math.PI / 2), iron, [17.9, floor + 8.1, -19.8]);
  put(house, tube([[-20, floor + 41, back + 10], [-20, floor + 42, back + 10]], .1), post);
}
