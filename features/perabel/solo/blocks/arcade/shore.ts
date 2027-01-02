import * as THREE from "three";
import { box, finish, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { body, dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { thatched } from "@/features/perabel/solo/blocks/arcade/growth";
import { beach, SAND, WATER } from "@/features/perabel/solo/blocks/arcade/ocean";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Kit = Record<"bark" | "sand" | "post" | "white" | "coral" | "iron" | "rock", THREE.Material> & { leaves: THREE.Material[] };

/** What is seen round the beach once the player looks from farther away: a bar, a tower of the lifeguards, a pier, things on the sand, and animals that walk there.
 *  Everything that stands still is left for the caller to weld. */
export function createShore(sea: THREE.Object3D, stuff: Stuff, { leaves, sand, post, white, coral, iron, rock }: Kit) {
  const random = seeded(401), straw = thatched(stuff("foliage", 0xb8904e, .95, { side: THREE.DoubleSide }, { depth: 1.4 })), plank = stuff("wood", 0xb98a58, .75, {}, { fine: .7 }), grey = stuff("wood", 0xa9967d, .9, {}, { fine: .8 }), teal = finish(0x1fa8bd, .4), yellow = finish(0xffcf3f, .4);
  const on = (x: number, z: number, up = 0): Place3 => [x, beach(x, z) + up, z];

  // A bar under a roof of straw
  const bar = group(sea, on(48, -12), -.5);
  shade(bar, 0, .25, 0, 24, 17, .55);
  for (const x of [-7.5, 7.5]) for (const z of [-4.5, 4.5]) put(bar, stem([[x, -1, z], [x + .15, 5, z], [x, 11.4, z]], (t, a) => .42 * (1 + .1 * Math.sin(t * 40) * Math.sin(a * 2)), 24, 10), post);
  for (let layer = 0; layer < 5; layer++) {
    const t = layer / 5, w = 11.4 * (1 - t * .86), d = 8 * (1 - t * .8), y = 10.6 + layer * 1.45;
    for (let i = 0; i < 46; i++) {
      // Straw hangs in layers, each blade a little different.
      const a = i / 46 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** .82, long = 2.9 + random() * .7;
      put(group(bar, [c * w * k * .93, y + 1, s * d * k * .93], -a + Math.PI / 2), new THREE.PlaneGeometry(1.75, long, 1, 2), straw, [0, -.5, .2], { x: -.62 });
    }
  }
  put(bar, new THREE.ConeGeometry(4, 3.4, 20).scale(1, 1, .75), straw, [0, 18.4, 0]);
  put(bar, slab(16.4, 2.6, .5, .5), plank, [0, 5.2, 4.3]);
  for (let i = 0; i < 15; i++) put(bar, rod(.48, 4.6, .46, 10), i % 2 ? post : plank, [-7.3 + i * 1.04, 2.4, 4.1]);
  put(bar, slab(15, 1.4, .3, .1), plank, [0, 7.4, -4]);
  const glass = [0x3fae6a, 0xe2703a, 0x8fd3e8, 0xb5432f].map(color => stuff("glaze", color, .15));
  for (let i = 0; i < 13; i++) put(bar, lathe([[0, 0], [.32, 0], [.34, 1.1], [.14, 1.5], [.14, 2], [0, 2]], 14), glass[i % 4], [-6.6 + i * 1.1, 7.4, -4]);
  for (const x of [-5, 0, 5]) { put(bar, rod(1, .4, 1, 22), coral, [x, 3.4, 7.2]); put(bar, rod(.16, 3.4, .16, 8), iron, [x, 1.7, 7.2]); put(bar, new THREE.TorusGeometry(.75, .08, 6, 20).rotateX(Math.PI / 2), iron, [x, 1.3, 7.2]); }
  // Coconuts to drink from, with a straw and an umbrella
  for (const x of [-3.4, 2.2, 6]) { put(bar, new THREE.SphereGeometry(.7, 18, 14, 0, 7, .5), leaves[1], [x, 5.8, 4.4]); put(bar, rod(.06, 1.6, .06, 6), white, [x + .2, 6.8, 4.4], { z: -.3 }); put(bar, new THREE.ConeGeometry(.6, .35, 12), x > 3 ? coral : yellow, [x - .25, 7, 4.5], { z: .3 }); }
  const lamp = ["#ffd56a", "#ff7d5a", "#6fe0e8"].map(color => stuff("paper", new THREE.Color(color).getHex(), .7, { emissive: new THREE.Color(color).getHex(), emissiveIntensity: .5 }));
  for (let i = 0; i < 9; i++) put(bar, new THREE.SphereGeometry(.48, 14, 10).scale(1, .85, 1), lamp[i % 3], [-7.6 + i * 1.9, 9.9 - Math.sin(i / 8 * Math.PI) * 1.3, 5.6]);
  put(bar, tube(Array.from({ length: 9 }, (_, i): Place3 => [-7.6 + i * 1.9, 10.3 - Math.sin(i / 8 * Math.PI) * 1.3, 5.6]), .05), iron);

  // Where the lifeguard sits
  const tower = group(sea, on(-48, -11), .42);
  shade(tower, 0, .25, 0, 15, 15, .5);
  for (const x of [-3.6, 3.6]) for (const z of [-3.2, 3.2]) put(tower, rod(.34, 10.5, .3, 10), white, [x * 1.12, 4.3, z * 1.12], { x: -Math.sign(z) * .06, z: Math.sign(x) * .06 });
  for (const z of [-3.5, 3.5]) put(tower, rod(.16, 11.6, .16, 8), white, [0, 4.6, z], { z: .85 });
  put(tower, slab(10.5, 9.4, .5, .2), plank, [0, 9.6, 0]);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { put(tower, box(.42, 5.4, 6.6 / 7 * 1.02), i % 2 ? coral : white, [s * 3.3, 12.2, -2.9 + i * .97]); if (s < 0) put(tower, box(.96, 5.4, .42), i % 2 ? coral : white, [-2.9 + i * .97, 12.2, -3.2]); }
  for (const s of [-1, 1]) put(tower, slab(5.4, 9, .36, .3), teal, [s * 2.45, 16.3, 0], { z: -s * .42 });
  for (const z of [1.7, 4.4]) for (const s of [-1, 1]) put(tower, rod(.14, 3, .14, 8), white, [s * 4.9, 11, z]);
  for (const s of [-1, 1]) put(tower, rod(.13, 4.2, .13, 8).rotateX(Math.PI / 2), white, [s * 4.9, 12.4, 2.8]);
  for (const s of [-1, 1]) put(tower, rod(.17, 11.5, .17, 8), post, [s * 1.1, 4.3, 6.5], { x: -.36 });
  for (let i = 0; i < 8; i++) put(tower, rod(.13, 2.3, .13, 8).rotateZ(Math.PI / 2), post, [0, .9 + i * 1.15, 7.8 - i * .43]);
  put(tower, new THREE.TorusGeometry(1.1, .36, 12, 30), coral, [3.62, 12.4, .6], { y: Math.PI / 2 });

  // Two loungers with a small table between them
  for (const [x, z, turn, tone] of [[-34, 6, .35, teal], [-27.4, 8.2, .3, coral]] as const) {
    const bed = group(sea, on(x, z), turn);
    shade(bed, 0, .2, 0, 6, 11, .5);
    for (const s of [-1, 1]) { put(bed, rod(.17, 8.6, .17, 8).rotateX(Math.PI / 2), plank, [s * 1.7, 1.7, 0]); for (const at of [-3.4, 3.2]) put(bed, rod(.17, 1.8, .17, 8), plank, [s * 1.7, .8, at]); }
    for (let i = 0; i < 11; i++) put(bed, box(3.3, .14, .5), plank, [0, 1.85, -1.4 + i * .56]);
    put(bed, slab(3.2, 5.8, .5, .4, .2), tone, [0, 2.36, 1.3]);
    put(bed, slab(3.2, 3.6, .5, .4, .2), tone, [0, 3.35, -2.85], { x: .62 });
    put(bed, new THREE.CapsuleGeometry(.48, 2, 6, 14).rotateZ(Math.PI / 2), white, [0, 4.3, -3.7]);
  }
  const low = group(sea, on(-29.8, 4.4), 0);
  put(low, rod(1.3, .2, 1.3, 26), plank, [0, 2.3, 0]); put(low, rod(.2, 2.3, .2, 8), plank, [0, 1.1, 0]);
  put(low, lathe([[0, 0], [.4, 0], [.5, 1.3], [.44, 1.3], [.36, .1], [0, .1]], 18), glass[1], [.3, 2.4, .2]); put(low, lathe([[0, 0], [.4, 0], [.5, 1.3], [.44, 1.3], [.36, .1], [0, .1]], 18), glass[2], [-.5, 2.4, -.2]);

  // A picnic in front of the board
  const check = picture(256, 256, c => { c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#e2483a88"; for (let i = 0; i < 4; i++) { c.fillRect(i * 64, 0, 32, 256); c.fillRect(0, i * 64, 256, 32); } });
  check.wrapS = check.wrapT = THREE.RepeatWrapping; check.repeat.set(3, 2.4);
  const cloth = new THREE.PlaneGeometry(13, 9.5, 40, 30).rotateX(-Math.PI / 2), lies = cloth.getAttribute("position");
  for (let i = 0; i < lies.count; i++) { const x = lies.getX(i), z = lies.getZ(i); lies.setY(i, .09 * Math.sin(x * 1.1 + z * .8) * Math.sin(z * 1.4 - x * .3) + (Math.abs(x) > 5.8 ? .12 * Math.sin(z * 2) : 0)); }
  cloth.computeVertexNormals();
  const picnic = group(sea, on(9, 21, .32), -.22);
  put(picnic, cloth, stuff("cloth", 0xffffff, .95, { map: check, side: THREE.DoubleSide }, { fine: .9 }));
  const wicker = stuff("wood", 0xb5803e, .9, {}, { fine: 2.2, depth: 2 });
  put(picnic, dent(slab(4, 2.6, 2, .5, .2), at => 1 + .015 * Math.sin(at.y * 16) * Math.sin(at.x * 9 + at.z * 9)), wicker, [-3.4, 2.1, -1.6]);
  put(picnic, tube([[-5.2, 2, -1.6], [-4.7, 3.8, -1.6], [-3.4, 4.5, -1.6], [-2.1, 3.8, -1.6], [-1.6, 2, -1.6]], .15), wicker);
  // A melon that has been cut open
  const rind = stuff("leather", 0x2f7a3a, .4), flesh = stuff("fur", 0xef4b4f, .6, {}, { fine: 3, scatter: 0xff7070 });
  put(picnic, new THREE.SphereGeometry(1.5, 30, 18, 0, Math.PI), rind, [2.4, 1.3, -.6], { x: 2.21 }); put(picnic, new THREE.CircleGeometry(1.42, 30), flesh, [2.4, 1.33, -.58], { x: -.93 });
  for (let i = 0; i < 3; i++) put(picnic, rod(1.15, .26, 1.15, 24).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)).scale(1, .55, 1), i % 2 ? rind : flesh, [1.2 + i * 1.5, .7, 2.1], { x: -1.2, y: i * .5 });
  for (const [x, z] of [[-1, 1], [-.3, 1.7], [-1.3, 1.9]]) put(picnic, new THREE.SphereGeometry(.45, 16, 12), x > -.5 ? yellow : coral, [x, .5, z]);
  for (const s of [-1, 1]) { put(sea, slab(1.1, 2.6, .24, .5, .08), teal, on(-1.5 + s * .8, 25, .36), { y: .3 + s * .12 }); put(sea, tube([[-.5, 0, .2], [0, .5, -.5], [.5, 0, .2]], .08), white, on(-1.5 + s * .8, 24.8, .36), { y: .3 + s * .12 }); }

  // A canoe that was pulled ashore, with its float and a paddle
  const canoe = group(sea, on(-21, 23, 1.5), .5);
  shade(canoe, 0, -1.3, 1, 20, 9, .5);
  const hull = body([[10, 1.5, .1, .1, .05], [9.4, 1.1, .4, .6, .28], [7, .45, .55, 1.1, .85], [3, .1, .6, 1.2, 1.2], [-3, .1, .6, 1.2, 1.2], [-7, .45, .55, 1.1, .85], [-9.4, 1.1, .4, .6, .28], [-10, 1.5, .1, .1, .05]], 60, 28);
  put(canoe, hull, stuff("wood", 0x8c4a28, .45, {}, { fine: .8 }));
  put(canoe, new THREE.SphereGeometry(1, 40, 10).scale(8.2, .22, .92), stuff("wood", 0x3f2415, .9), [0, .66, 0]);
  for (const x of [-4, 0, 4]) put(canoe, slab(1.1, 2, .2, .2, .06), plank, [x, .95, 0]);
  put(canoe, body([[7, .3, 0, 0, 0], [6.4, .1, .3, .3, .25], [0, -.1, .42, .42, .4], [-6.4, .1, .3, .3, .25], [-7, .3, 0, 0, 0]], 30, 14), plank, [0, -.6, 5.4]);
  for (const x of [-3.4, 3.4]) put(canoe, tube([[x, .8, -1], [x, 1.5, 2], [x, .9, 4.4], [x, -.3, 5.4]], .17), post);
  put(canoe, rod(.14, 8, .14, 8).rotateZ(Math.PI / 2), plank, [1, 1.3, .3], { y: .12 }); put(canoe, slab(2.6, 1.1, .16, .5, .06), plank, [5.9, 1.4, -.3], { y: .12 });

  // Logs round a place where a fire burned, and a guitar
  const fire = group(sea, on(28, 18), 0), ash = stuff("rock", 0x2c2724, 1);
  put(fire, rod(2, .2, 2, 26), ash, [0, .25, 0]);
  for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; put(fire, dent(lump(.62 + random() * .2, 3), at => 1 + .16 * Math.sin(at.x * 5 + i) * Math.sin(at.z * 6)), rock, [Math.cos(a) * 2.3, .4, Math.sin(a) * 2.3]); }
  for (let i = 0; i < 6; i++) put(fire, rod(.24, 2.6, .18, 9), i % 2 ? ash : plank, [Math.cos(i * 1.05) * .6, 1.1, Math.sin(i * 1.05) * .6], { x: Math.sin(i * 1.05) * -.6, z: Math.cos(i * 1.05) * .6 });
  for (const [x, z, turn] of [[-5, -1, 1.3], [1, -5.4, .1], [5.4, 1, -1.2]]) { shade(fire, x, .18, z, 7, 3, .45); put(fire, stem([[-3, .8, 0], [0, .9, 0], [3, .8, 0]], (t, a) => .85 * (1 + .07 * Math.sin(a * 5 + t * 8)), 26, 16), grey, [x, 0, z], { y: turn }); }
  const guitar = group(fire, [5.9, 2.1, .2], -1.2);
  guitar.rotation.x = -.42;
  const shape = new THREE.Shape().absellipse(0, 0, 1.15, 1, 0, Math.PI * 2), top = new THREE.Shape().absellipse(0, 1.45, .88, .8, 0, Math.PI * 2);
  for (const each of [shape, top]) put(guitar, new THREE.ExtrudeGeometry(each, { depth: .5, bevelSize: .05, bevelThickness: .05, curveSegments: 24 }), stuff("wood", 0xc9813a, .3));
  put(guitar, new THREE.CircleGeometry(.38, 20), ash, [0, .7, .57]); put(guitar, box(.32, 3.4, .16), ash, [0, 3.2, .6]); put(guitar, box(.5, .9, .18), plank, [0, 5.2, .56]);

  // Grass on the dunes at both sides, stones, and shells as far as the eye reaches
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, x = side * (44 + random() * 46), z = -14 + random() * 44, many = 9;
    for (let k = 0; k < many; k++) { const a = k / many * 6.283 + random(), long = 2.4 + random() * 2.4; put(sea, stem([[0, 0, 0], [Math.cos(a) * long * .2, long * .7, Math.sin(a) * long * .2], [Math.cos(a) * long * .62, long * .95, Math.sin(a) * long * .62]], t => .1 * (1 - t * .9), 6, 4), leaves[i % 3], on(x, z)); }
  }
  for (let i = 0; i < 40; i++) { const x = (random() - .5) * 90, z = 9 + random() * 27, r = .16 + random() * .3; put(sea, dent(new THREE.SphereGeometry(r, 12, 8).scale(1.3, .6, 1), at => 1 + .12 * Math.sin(at.x * 9 + i)), i % 4 ? rock : white, on(x, z, r * .2), { y: i }); }
  // A wall of sand that somebody has begun
  for (const [x, z, r] of [[16, 32, 1.5], [18.6, 31.2, 1.1], [13.8, 33, .9]]) put(sea, dent(new THREE.ConeGeometry(r, r * 1.5, 26, 8), at => 1 + .03 * Math.sin(at.y * 9 + at.x * 5)), sand, on(x, z, r * .6));

  // A pier of old planks
  const pier = group(sea, [66, SAND + 1.1, -34], .16);
  for (let i = 0; i < 46; i++) put(pier, box(8.4 + random() * .5, .34, 1.5), i % 3 ? grey : plank, [random() * .2, random() * .1, -i * 1.72], { y: (random() - .5) * .03 });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { put(pier, rod(.46, 12, .42, 12), grey, [s * 4.2, -3.2, -i * 9.6]); put(pier, rod(.6, .5, .5, 12), white, [s * 4.2, 3, -i * 9.6]); if (i) put(pier, tube([[s * 4.2, 2.3, -i * 9.6], [s * 4.2, 1.3, -i * 9.6 + 4.8], [s * 4.2, 2.3, -i * 9.6 + 9.6]], .1), straw); }
  put(pier, rod(.2, 7, .2, 8), iron, [-3.6, 3.6, -76]); put(pier, new THREE.SphereGeometry(.8, 16, 12), lamp[0], [-3.6, 7.4, -76]);

  // What swims on the sea
  const floats: { it: THREE.Object3D; x: number; z: number; slow: number; drift: number }[] = [], afloat = (x: number, z: number, slow = 1, drift = 1.5) => { const it = group(sea, [x, WATER, z]); it.userData.moves = true; floats.push({ it, x, z, slow, drift }); return it; };
  for (const [x, z] of [[-66, -92], [-38, -102], [30, -108], [96, -128]]) { const buoy = afloat(x, z, 1.2, .4); put(buoy, lathe([[0, -1.4], [1.9, -1.2], [2.3, .2], [1.5, 1.1], [.5, 3.8], [0, 4]], 26), coral); put(buoy, rod(2.34, .7, 2.2, 26), white, [0, .3, 0]); put(buoy, new THREE.SphereGeometry(.42, 12, 10), lamp[0], [0, 4.3, 0]); }
  // A swan full of air
  const swan = afloat(-52, -62, 1, 3);
  swan.rotation.y = -.5;
  put(swan, new THREE.TorusGeometry(3.2, 1.25, 20, 44).rotateX(Math.PI / 2).scale(1.15, 1, 1), white, [0, .6, 0]);
  put(swan, stem([[3.4, .8, 0], [5, 2.6, 0], [4.4, 5, 0], [4, 6.6, 0], [5.2, 7.5, 0], [6.1, 7.1, 0]], t => .88 - t * .26, 40, 18), white);
  put(swan, new THREE.ConeGeometry(.5, 1.5, 16).rotateZ(-Math.PI / 2), coral, [6.9, 6.9, 0]);
  for (const s of [-1, 1]) { put(swan, new THREE.SphereGeometry(.13, 10, 8), iron, [5.5, 7.7, s * .5]); put(swan, dent(new THREE.SphereGeometry(1, 20, 14).scale(2.4, 1.3, .5), at => 1 + .05 * Math.sin(at.x * 7)), white, [-.8, 1.9, s * 3.6], { x: s * .3, z: .3 }); }
  // A boat with oars beside the pier
  const dinghy = afloat(47, -66, .9, .5);
  dinghy.rotation.y = 1.2;
  put(dinghy, body([[6, 1.2, .5, .9, .2], [5, .9, .6, 1.3, 1.2], [2, .6, .6, 1.5, 2.1], [-3, .6, .6, 1.5, 2.2], [-5.4, .8, .6, 1.3, 1.7], [-5.6, .8, 0, 0, 0]], 40, 26), teal);
  put(dinghy, new THREE.SphereGeometry(1, 30, 10).scale(5, .25, 1.9), plank, [-.4, 1.05, 0]);
  for (const x of [-3, .6]) put(dinghy, slab(1.2, 3.8, .22, .2, .07), white, [x, 1.5, 0]);
  for (const s of [-1, 1]) put(dinghy, rod(.13, 8, .13, 8).rotateX(Math.PI / 2), post, [-1, 1.5, s * 3.6], { x: s * .22 });
  // Sails on the horizon
  for (const [x, z, size, tone] of [[36, -560, 1, coral], [250, -640, 1.25, teal], [-330, -560, 1.1, yellow], [330, -430, .8, white]] as const) {
    const ship = afloat(x, z, .6, 16);
    ship.scale.setScalar(size);
    put(ship, body([[17, 4, .1, .4, .1], [14, 3.4, .5, 3, 1.6], [0, 3, .5, 4, 3.8], [-12, 3.2, .5, 3, 2.8], [-13, 3.2, 0, 0, 0]], 24, 16), white);
    put(ship, rod(.35, 40, .2, 8), post, [2, 22, 0]);
    for (const [w, h, from] of [[-14, 33, 1], [11, 29, 3]]) { const cut = new THREE.PlaneGeometry(1, 1, 8, 10), p = cut.getAttribute("position"); for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5; p.setXYZ(i, u * (1 - v) * w, v * h, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * -2.4); } cut.computeVertexNormals(); put(ship, cut, w < 0 ? (tone === white ? straw : stuff("cloth", (tone as THREE.MeshPhysicalMaterial).color.getHex(), .9, { side: THREE.DoubleSide })) : stuff("cloth", 0xffffff, .9, { side: THREE.DoubleSide }), [from, 6, 0]); }
  }

  // Balloons in the sky
  const balloons = ([[-128, 92, -420, 1, ["#ff6b4a", "#fff3da"]], [-262, 168, -560, .9, ["#ffcf3f", "#e2483a"]], [128, 142, -520, 1.05, ["#1fb8d0", "#ffffff"]], [286, 108, -470, .8, ["#8a5bd6", "#ffd66a"]]] as const).map(([x, y, z, size, [one, two]], n) => {
    const it = group(sea, [x, y, z], n), skin = picture(512, 128, c => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? one : two; c.fillRect(i * 32, 0, 32, 128); } c.fillStyle = one; c.fillRect(0, 52, 512, 14); c.fillStyle = two; c.fillRect(0, 66, 512, 5); });
    it.userData.moves = true;
    it.scale.setScalar(size);
    put(it, lathe([[0, 34], [5, 33.4], [10.5, 30.6], [13.6, 25.6], [14, 20], [12, 13.8], [7.8, 7.2], [3.6, 2.4], [3, 1.6], [3, 1.2]], 48), stuff("cloth", 0xffffff, .8, { map: skin, side: THREE.DoubleSide }, { scatter: 0xffe0b0 }));
    for (const a of [.8, 2.4, 3.9, 5.5]) put(it, tube([[Math.cos(a) * 3, 1.6, Math.sin(a) * 3], [Math.cos(a) * 1.6, -5, Math.sin(a) * 1.6]], .08), iron);
    put(it, dent(slab(3.6, 3.6, 2.8, .5, .2), at => 1 + .02 * Math.sin(at.y * 12)), wicker, [0, -4.8, 0]);
    return { it, x, y, n };
  });

  // Crabs that run sideways, stop and wave, and a turtle on its way to the water
  const shellRed = stuff("shell", 0xd8482c, .4, {}, { fine: 1.4, scatter: 0xff8050 }), black = finish(0x14100e, .2);
  const crabs = ([[-4, 9, 7, .8], [-37, 15, 6, 1.2], [20, 27, 9, .9], [-9, 33, 7, 1.1], [34, 5, 5, 1]] as const).map(([x, z, reach, size], n) => {
    const it = group(sea, on(x, z)), legs: THREE.Group[] = [];
    it.userData.moves = true;
    it.scale.setScalar(size * .8);
    put(it, dent(new THREE.SphereGeometry(1, 30, 20).scale(1.3, .6, .95), at => 1 + .03 * Math.sin(at.x * 9) * Math.sin(at.z * 9)), shellRed, [0, 1, 0]);
    for (const s of [-1, 1]) {
      put(it, rod(.06, .5, .06, 6), shellRed, [s * .35, 1.7, .7]); put(it, new THREE.SphereGeometry(.16, 12, 10), black, [s * .35, 2, .7]);
      const arm = group(it, [s * 1.1, 1, .6]); legs.push(arm);
      put(arm, stem([[0, 0, 0], [s * .6, .1, .4], [s * .7, .5, .9]], () => .16, 10, 8), shellRed);
      for (const k of [-1, 1]) put(arm, stem([[s * .7, .5, .9], [s * .7 + k * .36, 1, 1.1], [s * .7 + k * .1, 1.5, 1.15]], t => .24 * Math.sqrt(1 - t * .96), 12, 8), shellRed);
      for (let k = 0; k < 3; k++) { const leg = group(it, [s * 1, .9, .3 - k * .45]); legs.push(leg); put(leg, stem([[0, 0, 0], [s * .8, .35, (1 - k) * .2], [s * 1.35, -.85, (1 - k) * .4]], t => .13 * (1.1 - t), 10, 6), shellRed); }
    }
    weldEach(it, legs);
    return { it, legs, x, z, reach, n };
  });
  const turtle = group(sea, on(-14, 14), 2.5), green = stuff("leather", 0x6d8a52, .7, {}, { fine: 1.6 }), fins: THREE.Group[] = [];
  turtle.userData.moves = true;
  const plates = picture(256, 256, c => { c.fillStyle = "#5b4a2a"; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) { const g = c.createRadialGradient(x * 40 + y % 2 * 20, y * 44 + 20, 2, x * 40 + y % 2 * 20, y * 44 + 20, 22); g.addColorStop(0, "#b08a48"); g.addColorStop(.8, "#7a5c30"); g.addColorStop(1, "#4a3a20"); c.fillStyle = g; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x * 40 + y % 2 * 20 + Math.cos(k * 1.047) * 21, y * 44 + 20 + Math.sin(k * 1.047) * 21); c.fill(); } });
  put(turtle, new THREE.SphereGeometry(1, 40, 20, 0, 7, 0, 1.75).scale(2.5, 1.15, 2), stuff("shell", 0xffffff, .5, { map: plates }, { fine: 1 }), [0, .9, 0]);
  put(turtle, body([[3.9, 1, 0, 0, 0], [3.7, 1, .3, .3, .3], [3.1, 1.05, .5, .42, .46], [2.4, .9, .34, .34, .36], [1.6, .8, .4, .4, .5]], 26, 18), green);
  for (const s of [-1, 1]) { put(turtle, new THREE.SphereGeometry(.1, 10, 8), black, [3.35, 1.2, s * .41]); for (const [x, long] of [[1.3, 2.6], [-1.7, 1.4]]) { const arm = group(turtle, [x, .6, s * 1.5]); fins.push(arm); put(arm, dent(new THREE.SphereGeometry(1, 18, 10).scale(.62, .16, long / 2), at => 1 + .04 * Math.sin(at.z * 6)), green, [-.3, 0, s * long * .45], { y: s * .5 }); } }
  weldEach(turtle, fins);
  for (const { it } of [...floats, ...balloons]) weldEach(it, []);

  const look = (it: THREE.Object3D, x: number, z: number, up = 0) => it.position.set(x, beach(x, z) + up, z);
  return {
    step(seconds: number) {
      for (const [i, { it, x, z, slow, drift }] of floats.entries()) {
        it.position.set(x + Math.sin(seconds * .07 * slow + i) * drift, WATER + Math.sin(seconds * 1.1 * slow + i * 2) * .5 * slow, z);
        it.rotation.x = Math.sin(seconds * .9 * slow + i) * .07 * slow; it.rotation.z = Math.sin(seconds * .75 * slow + i * 3) * .07 * slow;
      }
      for (const { it, x, y, n } of balloons) { it.position.x = x + Math.sin(seconds * .03 + n * 2) * 22; it.position.y = y + Math.sin(seconds * .17 + n) * 4; it.rotation.y = n + seconds * .03; }
      for (const { it, legs, x, z, reach, n } of crabs) {
        // They run for a while, and stand for a while.
        const beat = seconds * .22 + n * .37, whole = Math.floor(beat), run = Math.min(1, (beat - whole) * 2.6), ease = run * run * (3 - 2 * run), ends = [whole, whole + 1].map(k => Math.sin(k * 2.4 + n * 5) * reach * .5), walks = run < 1 && seconds > 0;
        look(it, x + ends[0] + (ends[1] - ends[0]) * ease, z + Math.sin(whole + n) * .6);
        it.rotation.y = Math.sin(whole * 1.7 + n) * .3;
        legs.forEach((leg, i) => { const arm = i % 4 === 0; leg.rotation.z = arm ? walks ? 0 : Math.max(0, Math.sin(seconds * 5 + i)) * .5 * (i ? 1 : -1) : walks ? Math.sin(seconds * 26 + i * 1.9) * .3 : 0; });
      }
      // The turtle comes back to where it began after a long walk.
      const on = (seconds * .16 + 3) % 30, tx = -14 - on * .42, tz = 16 - on * .78;
      look(turtle, tx, tz, .1 + Math.abs(Math.sin(seconds * 1.3)) * .12);
      turtle.scale.setScalar(Math.min(1, on * .6, (30 - on) * .6));
      turtle.rotation.y = 2.05;
      fins.forEach((arm, i) => { arm.rotation.y = Math.sin(seconds * 1.3 + (i === 1 || i === 2 ? Math.PI : 0)) * .5; });
    },
  };
}
/** Joins what belongs to one thing that moves as a whole; its own moving parts are joined for themselves. */
function weldEach(it: THREE.Object3D, parts: THREE.Object3D[]) {
  const moved = it.userData.moves;
  it.userData.moves = false;
  for (const part of parts) { weld(part); part.userData.moves = true; }
  weld(it);
  it.userData.moves = moved;
}
