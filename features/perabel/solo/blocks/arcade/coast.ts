import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { body, dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { beach, SAND } from "@/features/perabel/solo/blocks/arcade/ocean";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Kit = Record<"sand" | "post" | "white" | "coral" | "iron" | "rock", THREE.Material> & { bush: THREE.Material[]; palm: (at: Place3, high: number, lean: number, seed: number, far?: boolean) => void };

/** The beach to the right and to the left, far from the board: huts on stilts, a net for volleyball, surfboards, a fishing boat and a hammock on one side, striped cabins, rows of parasols and kites on the other,
 *  palms and dunes between them, and green hills with a village behind it all. Everything that stands still is left for the caller to weld. */
export function createCoast(sea: THREE.Object3D, detailed: boolean, stuff: Stuff, { sand, post, white, coral, iron, rock, bush, palm }: Kit) {
  const random = seeded(733), plank = stuff("wood", 0xb98a58, .75, {}, { fine: .7 }), grey = stuff("wood", 0xa9967d, .9, {}, { fine: .8 }), straw = stuff("foliage", 0xb8904e, .95, { side: THREE.DoubleSide }, { depth: 1.8, fine: 1.4, scatter: 0xffe0a0 }), teal = finish(0x1f9fae, .5), yellow = finish(0xffc93f, .5), navy = finish(0x2b4f86, .5), dark = stuff("wood", 0x3a2a20, .9), glass = stuff("glaze", 0x9fdcea, .1), grass = stuff("foliage", 0x8fae55, .8, { side: THREE.DoubleSide }), rope = stuff("cloth", 0xe6d6b4, .95, {}, { fine: 2 });
  const tones = [coral, teal, yellow, white, navy], on = (x: number, z: number, up = 0): Place3 => [x, beach(x, z) + up, z];
  const striped = (a: string, b: string, many: number) => stuff("cloth", 0xffffff, .85, { side: THREE.DoubleSide, map: picture(512, 32, c => { for (let i = 0; i < many; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect(i * 512 / many, 0, 512 / many + 1, 32); } }) }, { fine: .8, scatter: 0xffc0a0 });
  const awning = [striped("#ff6b4a", "#fff8ea", 16), striped("#1f9fae", "#fff8ea", 16), striped("#ffc93f", "#fff8ea", 16)];

  // Huts on stilts under round roofs of straw, with a stair and a small terrace
  const hut = (x: number, z: number, turn: number, size: number, tone: THREE.Material) => {
    const it = group(sea, on(x, z), turn); it.scale.setScalar(size);
    shade(it, 0, .25, 0, 26, 24, .5);
    for (const a of [-6.4, 0, 6.4]) for (const b of [-5, 5]) put(it, rod(.45, 6, .4, 10), post, [a, 2, b]);
    put(it, slab(17, 17, .6, .3), plank, [0, 5, 1.6]);
    for (let i = 0; i < 15; i++) for (const b of [-5, 4]) if (b < 0 || Math.abs(i - 7) > 1) put(it, rod(.48, 8, .46, 9), i % 3 ? plank : grey, [-6.7 + i * .96, 9, b]);
    for (let i = 0; i < 9; i++) for (const a of [-6.8, 6.8]) put(it, rod(.48, 8, .46, 9), i % 3 ? grey : plank, [a, 9, -4.4 + i * .98]);
    put(it, box(2.9, 7, .3), dark, [0, 8.6, 3.9]); for (const a of [-4.2, 4.2]) { put(it, box(3, 2.8, .3), glass, [a, 9.8, 4.5]); for (const k of [-1, 1]) put(it, box(1.3, 3.2, .24), tone, [a + k * 2.2, 9.8, 4.7]); put(it, box(3.6, .9, 1), plank, [a, 7.9, 4.9]); for (let i = 0; i < 5; i++) put(it, new THREE.SphereGeometry(.34, 10, 8), i % 2 ? coral : yellow, [a - 1.3 + i * .65, 8.6, 5]); }
    for (let k = 0; k < 4; k++) { const r = 12.4 - k * 3, y = 12 + k * 2.1; put(it, dent(new THREE.ConeGeometry(r, 4.4, 60, 4, true), at => 1 + .03 * Math.sin(Math.atan2(at.z, at.x) * 30 + k) + .02 * Math.sin(at.y * 8)).scale(1, 1, .9), straw, [0, y + 2.2, 0]); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + k; put(it, new THREE.PlaneGeometry(1.5, 1.5 + random()), straw, [Math.cos(a) * r, y - .3, Math.sin(a) * r * .9], { y: -a + Math.PI / 2, x: -.3 }); } }
    put(it, new THREE.SphereGeometry(.8, 14, 10), straw, [0, 22.5, 0]);
    for (const a of [-8, 8]) { put(it, rod(.2, 3, .2, 8), post, [a, 6.8, 9.6]); put(it, rod(.16, 7.5, .16, 8).rotateX(Math.PI / 2), post, [a, 8.2, 6.4]); } for (const s of [-1, 1]) { put(it, rod(.16, 5, .16, 8).rotateZ(Math.PI / 2), post, [s * 5.5, 8.2, 9.8]); put(it, rod(.2, 3, .2, 8), post, [s * 3, 6.8, 9.8]); }
    for (let i = 0; i < 6; i++) put(it, slab(4.6, 1.2, .3, .1), plank, [0, 4.4 - i * .8, 10.6 + i * .9]);
  };
  hut(92, -6, -.95, 1, coral); hut(126, -24, -.8, 1.05, teal); hut(150, 6, -1.2, 1.1, yellow); hut(-136, -18, .85, 1.1, coral);

  // A net for volleyball, its ball in the sand
  const net = group(sea, on(74, 18), -.85), web = stuff("cloth", 0xffffff, .9, { side: THREE.DoubleSide, map: picture(512, 128, c => { c.clearRect(0, 0, 512, 128); c.strokeStyle = "#ffffff"; c.lineWidth = 3; for (let x = 0; x <= 512; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke(); } for (let y = 0; y <= 128; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); } c.fillStyle = "#ffcf3f"; c.fillRect(0, 0, 512, 12); c.fillRect(0, 116, 512, 12); }) });
  web.transparent = true;
  for (const s of [-1, 1]) { put(net, rod(.34, 15, .3, 12), post, [s * 12.4, 6, 0]); put(net, tube([[s * 12.4, 13, 0], [s * 16.5, .1, 0]], .06), rope); } const mesh = put(net, new THREE.PlaneGeometry(24.4, 5, 30, 4), web, [0, 10, 0]); mesh.userData.moves = true;
  put(net, new THREE.SphereGeometry(1.05, 28, 20), white, [5, 1.1, 6]); for (const turn of [0, 1.05, 2.1]) put(net, new THREE.TorusGeometry(1.05, .05, 6, 36), navy, [5, 1.1, 6], { y: turn, x: .4 }); for (const s of [-1, 1]) { put(net, box(27, .06, .26), navy, [0, .24, s * 11]); put(net, box(.26, .06, 22), navy, [s * 13.4, .24, 0]); }

  // Surfboards that stand in a rack, and two in the sand
  const boardOf = (parent: THREE.Object3D, at: Place3, turn: { x?: number; y?: number; z?: number }, tone: number) => { const it = group(parent, at); it.rotation.set(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0); const shape = new THREE.Shape(); shape.moveTo(0, 7); shape.bezierCurveTo(1.7, 4.6, 1.7, -3.4, .9, -6); shape.lineTo(-.9, -6); shape.bezierCurveTo(-1.7, -3.4, -1.7, 4.6, 0, 7); put(it, new THREE.ExtrudeGeometry(shape, { depth: .22, bevelSize: .1, bevelThickness: .1, bevelSegments: 3, curveSegments: 24 }), tones[tone % 5]); put(it, box(.14, 12.4, .04), white, [0, .3, .35]); put(it, box(2.7, .8, .04), tones[(tone + 2) % 5], [0, 2, .36]); };
  const rack = group(sea, on(57, 9), -.9); for (const s of [-1, 1]) put(rack, rod(.3, 6.5, .3, 10), post, [s * 7, 2.6, -1.2]); for (const y of [2, 5.2]) put(rack, rod(.24, 15, .24, 10).rotateZ(Math.PI / 2), post, [0, y, -1.2]); for (let i = 0; i < 5; i++) boardOf(rack, [-5.4 + i * 2.7, 6.1, -.4 + i % 2 * .1], { x: -.15, z: (i % 3 - 1) * .03 }, i);
  boardOf(sea, on(-72, 20, 5), { y: 1, z: .08 }, 1); boardOf(sea, on(-76, 22, 4.7), { y: .8, z: -.1 }, 2); boardOf(sea, on(86, 22, 4.8), { y: -.9, z: .1 }, 0);

  // A fishing boat on the sand with nets, floats and pots for crabs
  const fisher = group(sea, on(108, 20, 1.6), -2.5); fisher.rotation.z = .1; shade(fisher, 0, -1.3, 0, 30, 14, .5);
  put(fisher, body([[13, 4.4, .1, .3, .1], [12, 3.5, .7, 2.6, 1.2], [6, 2.5, .9, 3.2, 3.4], [-4, 2.3, .9, 3.2, 3.8], [-10, 2.8, .9, 3, 3.1], [-10.6, 2.9, 0, 0, 0]], 50, 30), navy); put(fisher, new THREE.SphereGeometry(1, 36, 10).scale(10.4, .4, 3.3), plank, [0, 3, 0]); put(fisher, slab(5, 4.6, 5, .4), white, [-4, 8, 0]); put(fisher, slab(6.2, 5.8, .5, .6), coral, [-4, 8.5, 0]); for (const s of [-1, 1]) put(fisher, box(3.2, 1.9, .1), glass, [-4, 6.3, s * 2.36]); put(fisher, box(.1, 1.9, 3.4), glass, [-1.46, 6.3, 0]); put(fisher, rod(.2, 11, .14, 10), post, [3, 8, 0]); put(fisher, tube([[3, 13, 0], [12.6, 4.6, 0]], .06), rope); put(fisher, tube([[3, 13, 0], [-10, 4, 0]], .06), rope);
  for (let i = 0; i < 9; i++) put(sea, new THREE.SphereGeometry(.8, 16, 12), tones[i % 3], on(99 + i % 3 * 2 + random(), 30 + Math.floor(i / 3) * 1.7, .5)); for (const [x, z, y] of [[120, 24, 1.3], [123.4, 25.4, 1.3], [121.6, 24.8, 3.9]]) { const pot = group(sea, on(x, z, y), x); for (const a of [-1, 1]) for (const b of [-1, 1]) { put(pot, rod(.14, 2.6, .14, 6), grey, [a * 1.5, 0, b * 1.1]); put(pot, box(3.1, .2, .2), grey, [0, a * 1.3, b * 1.1]); put(pot, box(.2, .2, 2.3), grey, [a * 1.5, b * 1.3, 0]); } for (let i = 0; i < 6; i++) for (const b of [-1, 1]) put(pot, rod(.05, 2.6, .05, 5), rope, [-1.2 + i * .48, 0, b * 1.1], { z: i % 2 ? .3 : -.3 }); }

  // Striped cabins for changing, in a row at the left
  for (let i = 0; i < 6; i++) {
    const it = group(sea, on(-92 - i * 8.6, -4 - i * 5.2), .98), tone = [coral, teal, yellow, navy][i % 4];
    shade(it, 0, .25, 0, 13, 12, .5); put(it, slab(8, 8, .6, .2), plank, [0, 1, 0]);
    for (let k = 0; k < 10; k++) { const a = -3.2 + k * .71; for (const s of [-1, 1]) { put(it, box(.72, 10 + 2.4 * (1 - Math.abs(a) / 3.5), .4), k % 2 ? tone : white, [a, 6 + 1.2 * (1 - Math.abs(a) / 3.5), s * 3.1]); put(it, box(.4, 10, .66), k % 2 ? tone : white, [s * 3.4, 6, a * .92]); } }
    for (const s of [-1, 1]) put(it, slab(4.9, 8, .34, .1), plank, [s * 2, 12.3, 0], { z: -s * .62 }); put(it, box(2.9, 7.4, .24), white, [0, 4.9, 3.34]); put(it, new THREE.TorusGeometry(.66, .1, 8, 24), iron, [0, 7.2, 3.5]); put(it, new THREE.SphereGeometry(.2, 10, 8), iron, [1.1, 4.8, 3.6]);
  }
  // Rows of parasols over loungers
  const shadeAt = (x: number, z: number, i: number) => {
    const it = group(sea, on(x, z), x); put(it, rod(.2, 11, .18, 10), white, [0, 5, 0]); put(it, dent(lathe([[5.6, 0], [4.4, 1.3], [2.4, 2.4], [0, 2.9]], 48), at => 1 - .035 * Math.abs(Math.cos(Math.atan2(at.z, at.x) * 4))), awning[i % 3], [0, 9, 0]); put(it, new THREE.SphereGeometry(.32, 12, 10), white, [0, 12, 0]); shade(it, 1, .2, 1, 14, 12, .5);
    for (const s of [-1, 1]) { const bed = group(it, [s * 3.1, 0, 1.4], s * .1); for (const k of [-1, 1]) for (const b of [-2.6, 2.6]) put(bed, rod(.15, 1.7, .15, 7), plank, [k * 1.2, .8, b]); put(bed, slab(3, 6, .6, .3, .18), tones[(i + (s > 0 ? 1 : 0)) % 3], [0, 2.1, .6]); put(bed, slab(3, 3.2, .6, .3, .18), tones[(i + (s > 0 ? 1 : 0)) % 3], [0, 3, -3.2], { x: .6 }); }
  };
  [[-62, 9], [-79, 5], [-98, 16], [-116, 8], [-70, 32], [62, 32], [112, 2], [132, 24], [70, -6]].forEach(([x, z], i) => shadeAt(x, z, i));

  // Palms, and a hammock between two of them
  for (const [x, z, high, lean, far] of [[64, -14, 31, -5, 0], [81, -19, 27, 6, 0], [-64, -14, 30, 5, 0], [-81, -23, 34, -7, 0], [104, -18, 33, 5, 1], [112, -36, 28, -6, 1], [138, -12, 36, 7, 1], [140, 28, 34, -6, 1], [166, -20, 30, 6, 1], [172, 22, 38, -7, 1], [-104, -28, 31, 6, 1], [-112, 22, 35, -6, 1], [-124, -4, 30, 6, 1], [-152, -30, 37, 7, 1], [-160, 14, 33, -6, 1], [-176, -12, 36, 6, 1], [126, -46, 30, 6, 1], [-132, -46, 32, -6, 1]] as const) palm([x, beach(x, z), z], high, lean, Math.round(Math.abs(x) * 3 + z), Boolean(far));
  const cloth = new THREE.PlaneGeometry(13, 4.4, 40, 14).rotateX(-Math.PI / 2), p = cloth.getAttribute("position"); for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 6.5, v = p.getZ(i) / 2.2; p.setXYZ(i, p.getX(i), 3.4 * u * u + .9 * v * v * (1 - u * u) - 1, p.getZ(i) * (1 - u ** 4 * .8)); } cloth.computeVertexNormals();
  const hammock = group(sea, [72.5, SAND + 5.4, -16.5], .28); put(hammock, cloth, awning[0]); for (const s of [-1, 1]) for (const k of [-1, 0, 1]) put(hammock, tube([[s * 6.4, 2.4, k * .44], [s * 8.8, 4, 0]], .07), rope);

  // A cart with ice cream under a striped roof
  const cart = group(sea, on(-50, 20), .7); shade(cart, 0, .2, 0, 13, 9, .5); put(cart, slab(8, 4.4, 4, .6, .25), white, [0, 6, 0]); put(cart, slab(8.5, 5, .4, .7, .1), teal, [0, 6.3, 0]); put(cart, box(8.05, .8, 4.45), coral, [0, 3.4, 0]); for (const s of [-1, 1]) { put(cart, new THREE.TorusGeometry(1.7, .2, 10, 36), dark, [-2, 1.8, s * 2.5]); for (let i = 0; i < 5; i++) put(cart, rod(.07, 3.3, .07, 6), iron, [-2, 1.8, s * 2.5], { z: i * .628 }); for (const a of [-3.6, 3.6]) put(cart, rod(.13, 6, .13, 8), iron, [a, 9, s * 1.9]); } put(cart, lathe([[6, 0], [3, 1.6], [0, 2.2]], 4).rotateY(Math.PI / 4).scale(1, 1, .62), awning[0], [0, 12, 0]); put(cart, tube([[4, 5, 1.6], [6.4, 5.6, 1.6], [6.4, 5.6, -1.6], [4, 5, -1.6]], .16), iron);
  for (const [x, tone] of [[-2.4, coral], [0, white], [2.4, yellow]] as const) { put(cart, new THREE.ConeGeometry(.5, 1.7, 18).rotateX(Math.PI), plank, [x, 7.5, .6]); put(cart, lump(.66, 5), tone, [x, 8.7, .6]); }
  // Stones round a pool at the edge of the water, on either side
  for (const [cx, cz, many] of [[86, -36, 16], [-100, -46, 18], [52, -30, 7], [-64, -36, 8]]) for (let i = 0; i < many; i++) { const a = i * 2.4, d = Math.sqrt(i / many) * (many * .95), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * .5, r = 1.1 + random() * 2.6; put(sea, dent(lump(r, 6), at => 1 + .17 * Math.sin(at.x * 2.6 / r + i) * Math.sin(at.y * 3 / r) + .07 * Math.sin(at.z * 7 / r + i)).scale(1.25, .8, 1), i % 5 ? rock : sand, on(x, z, r * .1), { y: i }); }
  // Dunes with grass and low bushes
  for (let i = 0; i < (detailed ? 34 : 18); i++) { const s = i % 2 ? 1 : -1, x = s * (58 + random() * 130), z = -22 + random() * 72, wide = 4 + random() * 8; put(sea, dent(new THREE.SphereGeometry(wide, 30, 10, 0, 7, 0, 1.57), at => 1 + .08 * Math.sin(at.x * .6 + i)).scale(1.4, .2, 1), sand, on(x, z, -.3), { y: i }); for (let k = 0; k < 12; k++) { const a = random() * 6.283, d = random() * wide * .7, long = 2 + random() * 2.6, x0 = Math.cos(a) * d, z0 = Math.sin(a) * d; put(sea, stem([[x0, 0, z0], [x0 + Math.cos(a) * long * .2, long * .7, z0 + Math.sin(a) * long * .2], [x0 + Math.cos(a) * long * .6, long * .95, z0 + Math.sin(a) * long * .6]], t => .12 * (1.05 - t), 5, 4), grass, on(x, z, wide * .1)); } if (i % 3 === 0) put(sea, dent(lump(wide * .36, 6), at => 1 + .16 * Math.sin(at.x * 3 + i) * Math.sin(at.y * 3.4) * Math.sin(at.z * 2.7) + .08 * Math.sin(at.x * 8) * Math.sin(at.z * 9)), bush[i % 3], on(x + wide * .5, z - 2, .8)); }
  // A fence of sticks and ropes along the sand
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const x = s * (56 + i * 7), z = 40 - i * .9; put(sea, rod(.24, 4, .2, 7), grey, on(x, z, 1.2), { z: (random() - .5) * .16 }); if (i) put(sea, tube([on(x - s * 7, z + .9, 2.8), on(x - s * 3.5, z + .45, 2.1), on(x, z, 2.8)], .09), rope); }

  // Hills behind the beach, woods on them, and a white village
  const turf = stuff("foliage", 0x6fa04f, .9, {}, { fine: .07, depth: 1.6 }), wallOf = [stuff("plaster", 0xfff6e8, .9), stuff("plaster", 0xffe2c2, .9), stuff("plaster", 0xdff0f2, .9)], tile = stuff("rock", 0xd8653f, .8);
  for (const s of [-1, 1]) for (const [x, z, w, h, d] of [[262, -30, 92, 46, 84], [330, 46, 120, 74, 100], [362, -92, 120, 62, 86], [470, -10, 170, 104, 130], [452, -150, 110, 50, 76]]) {
    const hill = (px: number, pz: number) => h * Math.sqrt(Math.max(0, 1 - px * px - pz * pz));
    put(sea, dent(new THREE.SphereGeometry(1, 70, 26, 0, 7, 0, 1.62), at => 1 + .07 * Math.sin(at.x * 5 + x) * Math.sin(at.z * 6 + s) + .03 * Math.sin(at.x * 13) * Math.sin(at.y * 11)).scale(w, h, d), turf, [s * x, SAND - 3, z]);
    const trees = detailed ? 90 : 44;
    for (let i = 0; i < trees; i++) { const a = i * 2.4 + x, q = Math.sqrt((i + 1) / (trees + 1)) * .93, px = Math.cos(a) * q, pz = Math.sin(a) * q, r = 5 + random() * 7; if (x < 300 && px * s * s < -.28 && i % 4) continue; put(sea, dent(lump(r, 3), at => 1 + .16 * Math.sin(at.x * .9 + i) * Math.sin(at.y * .8) * Math.sin(at.z * .9)).scale(1.15, .8, 1), bush[i % 3], [s * x + px * w, SAND - 3 + hill(px, pz) + r * .2, z + pz * d]); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
    const row = Math.floor(i / 6), px = -.84 + row * .2 + random() * .05, pz = -.44 + i % 6 * .17 + row * .04, w = 7 + random() * 4, h = 7 + random() * 5, it = group(sea, [s * (262 + px * 92), SAND - 4 + 46 * Math.sqrt(Math.max(0, 1 - px * px - pz * pz)), -30 + pz * 84], -s * Math.PI / 2 + (random() - .5) * .5);
    put(it, box(w, h + 8, w * .8), wallOf[i % 3], [0, h / 2 - 4, 0]); put(it, new THREE.CylinderGeometry(.1, w * .78, w * .36, 4).rotateY(Math.PI / 4).scale(1, 1, .84), tile, [0, h + w * .18, 0]); for (const a of [-.25, .25]) put(it, box(1.3, 2.1, .2), i % 2 ? navy : teal, [a * w, h * .58, w * .41]); put(it, box(1.5, 3, .2), dark, [0, 1.4, w * .41]);
  }
  const church = group(sea, [217, SAND + 22, -2], -Math.PI / 2); put(church, box(8, 26, 8), wallOf[0], [0, 9, 0]); put(church, new THREE.ConeGeometry(6, 9, 4).rotateY(Math.PI / 4), teal, [0, 26.4, 0]);

  // Kites over the left beach
  const kites = ([[-86, 34, -12, 1.3, 0], [-112, 48, -30, 1.6, 1], [102, 42, -16, 1.4, 2]] as const).map(([x, y, z, scale, tone], n) => {
    const it = group(sea, [x, y, z]), face = new THREE.BufferGeometry(); it.scale.setScalar(scale);
    face.setAttribute("position", new THREE.Float32BufferAttribute([0, 4, 0, -2.6, .6, .5, 0, .6, -.3, 0, 4, 0, 0, .6, -.3, 2.6, .6, .5, -2.6, .6, .5, 0, -5, 0, 0, .6, -.3, 0, .6, -.3, 0, -5, 0, 2.6, .6, .5], 3)); face.setAttribute("uv", new THREE.Float32BufferAttribute([.1, 0, .2, 0, .1, .5, .3, 0, .3, .5, .4, 0, .5, 0, .6, 0, .5, .5, .7, .5, .6, 0, .7, 0], 2)); face.computeVertexNormals(); put(it, face, awning[tone]);
    put(it, tube([[0, -5, 0], [1.2, -7.6, .2], [-.8, -10.4, 0], [.9, -13.6, .3], [0, -16, 0]], .09), rope); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put(it, new THREE.ConeGeometry(.42, 1.1, 4).rotateZ(s * 1.57), tones[(i + tone) % 3], [[.9, .5, -.7, .5, .6][i] + s * .5, -6.6 - i * 2.1, .1]);
    weld(it); it.userData.moves = true; return { it, x, y, z, n };
  });
  return { step(seconds: number) { for (const { it, x, y, z, n } of kites) { it.position.set(x + Math.sin(seconds * .37 + n * 2) * 7, y + Math.sin(seconds * .53 + n) * 4, z + Math.cos(seconds * .29 + n) * 4); it.rotation.set(-.25 + Math.sin(seconds * .7 + n) * .12, (x < 0 ? .7 : -.7), Math.sin(seconds * .9 + n * 2) * .3); } } };
}
