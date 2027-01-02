import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { kelp } from "@/features/perabel/solo/blocks/arcade/lagoon/kelp";
import { ridged } from "@/features/perabel/solo/blocks/arcade/land";
import { body, dent, fin, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import { ruinOf } from "@/features/perabel/solo/blocks/arcade/lagoon/current";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Abyss = { deep: THREE.Group; detailed: boolean; stuff: Stuff; random: () => number; high: (x: number, z: number) => number; sway: (material: THREE.Material, strength: number) => THREE.Material; rock: THREE.Material; corals: THREE.Material[]; boulder: (at: Place3, size: number, wide?: number, fine?: number) => void; coral: (kind: number, at: Place3, size: number, made: THREE.Material, far?: boolean) => void };

/** The sea floor at both sides of the reef, which the player sees from the side: a plane that fell, an arch of rock, a forest of kelp and a small submarine at the right;
 *  the bones of a whale, a stone head, steps of a sunken temple and a diver's bell at the left; gardens of coral everywhere, and large animals that pass. */
export function abyss({ deep, detailed, stuff, random, high, sway, rock, corals, boulder, coral }: Abyss) {
  const marble = ruinOf(stuff("stone", 0xb9c4b8, .85, {}, { fine: .7, depth: 1.5 })), moss = stuff("foliage", 0x4f8f68, .9, {}, { fine: 1.6, depth: 1.6 }), bone = stuff("shell", 0xe6dfc8, .7, {}, { fine: .8, depth: 1.2 }), rust = stuff("metal", 0x8d5a3e, .8, { metalness: .5, side: THREE.DoubleSide }, { depth: 2 }), brass = stuff("metal", 0xe0ac4d, .35, { metalness: .9, emissive: 0x3a2404 }), iron = stuff("metal", 0x5b6468, .7, { metalness: .5 }), clay = stuff("stone", 0xb0714c, .9, {}, { depth: 1.4 }), lamp = stuff("glaze", 0xfff0bd, .2, { emissive: 0xffe6a0, emissiveIntensity: 2.2 });
  const on = (x: number, z: number, turn = 0, up = 0) => group(deep, [x, high(x, z) + up, z], turn);

  // Gardens of coral on stones, close together near the board and larger far away
  for (const [x, z, size] of [[46, 2, 4.5], [50, -13, 5.5], [70, -2, 6], [94, -40, 9], [96, -20, 9], [84, 12, 6], [44, 18, 3.6], [104, -50, 13], [-45, 3, 4.5], [-52, -12, 5.5], [-70, -4, 6], [-88, -44, 9], [-96, -2, 8], [-82, 14, 6], [-43, 19, 3.6], [34, 31, 2.8], [-35, 32, 2.8], [60, 29, 4], [-60, 30, 4], [-106, -48, 13], [30, -36, 5], [-44, -30, 5.5]]) {
    boulder([x, high(x, z) + size * .15, z], size, 1.4, 8);
    for (let i = 0; i < (detailed ? 7 : 4); i++) { const a = i * .9 + x, out = i % 2, r = size * (out ? 1.25 : .5), cx = x + Math.cos(a) * r * 1.3, cz = z + Math.sin(a) * r; coral((i + Math.round(Math.abs(x))) % 3, [cx, out ? high(cx, cz) : high(x, z) + size * .82, cz], size * (.4 + random() * .34), corals[Math.floor(random() * 6)], true); }
  }
  // Sponges like vases and table corals: wide plates on a stalk
  for (const [x, z, size, tone] of [[38, 8, 3, 1], [60, 6, 4, 5], [76, -16, 5.4, 2], [-38, 9, 3, 4], [-60, 5, 4.2, 3], [-77, -12, 5.6, 0], [52, -42, 5, 3], [-54, -40, 5, 5]] as const) {
    const it = on(x, z, x);
    for (let i = 0; i < 3; i++) { const r = size * (1.1 - i * .24), y = size * (.55 + i * .46), dx = Math.sin(i * 2.4) * size * .3; put(it, dent(lathe([[0, 0], [r * .3, .02], [r * .9, size * .1], [r, size * .2], [r * .92, size * .22], [0, size * .12]], 50), at => 1 + .06 * Math.sin(Math.atan2(at.z, at.x) * 7 + i) + .02 * Math.sin(Math.atan2(at.z, at.x) * 23)), corals[tone], [dx, y, 0], { x: .08 * (i - 1), z: .1 * (1 - i) }); put(it, rod(size * .2, size * .5, size * .12, 12), corals[tone], [dx * .7, y - size * .2, 0]); }
  }

  // Small things on the open sand in front: single corals, stars, shells and pebbles
  const star = new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .38 : 1, a = i * Math.PI / 5; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })), { depth: .12, bevelSize: .12, bevelThickness: .12, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  for (let i = 0; i < (detailed ? 64 : 30); i++) {
    const x = (i % 2 ? 1 : -1) * (19 + random() * 62), z = 2 + random() * 40, y = high(x, z), kind = i % 8;
    if (kind < 3) coral(kind, [x, y, z], 1.3 + random() * 1.5, corals[i % 6], true);
    else if (kind < 5) put(deep, star.clone().scale(.6 + random() * .6, 1, .6 + random() * .6), corals[i % 5], [x, y + .1, z], { y: x });
    else if (kind === 5) put(deep, dent(new THREE.SphereGeometry(1, 40, 12, 0, 7, 0, 1.57), at => 1 + .07 * Math.sin(Math.atan2(at.x, at.z + 1) * 22)).scale(.9, .34, .8), bone, [x, y + .05, z], { y: x });
    else { const r = .4 + random() * .9; put(deep, dent(lump(r, 4), at => 1 + .14 * Math.sin(at.x * 5 / r + i)).scale(1.4, .6, 1), rock, [x, y + r * .15, z], { y: x }); }
  }

  // --- Right: a plane that lies on the sand ---
  const plane = on(63, -33, -2.45, 2.8), skin = stuff("metal", 0x8fa3a4, .6, { metalness: .5, side: THREE.DoubleSide }, { depth: 1.6 });
  plane.rotation.z = .12; plane.rotation.x = -.14;
  put(plane, body([[17, -.2, 0, 0, 0], [16.6, -.2, 1, 1, 1], [14, 0, 2.5, 2.5, 2.4], [8, .3, 3, 3, 3], [0, .4, 2.8, 3, 2.8], [-9, .9, 1.9, 2.2, 1.7], [-17, 1.7, .8, 1.1, .7], [-19, 1.9, 0, 0, 0]], 60, 36), skin);
  for (const s of [-1, 1]) {
    const long = s < 0 ? 21 : 12;
    put(plane, fin([[9, 0, s * 2, 2, 0, s * 2, .5], [8, .8, s * long * .5, 2.3, .8, s * long * .5, .38], [6.6, 1.5, s * long, 3, 1.5, s * long, .2]], 20, 18), skin);
    put(plane, body([[11.4, .4, 0, 0, 0], [11, .4, 1, 1, 1], [8, .4, 1.4, 1.4, 1.4], [3, .5, .8, .8, .8], [1, .6, 0, 0, 0]], 24, 20).translate(0, 0, s * 7.4), iron);
    for (let i = 0; i < 3; i++) put(plane, slab(.5, 3.8, .16, .24, .05), iron, [11.5, .4 + Math.cos(i * 2.094) * 1.8, s * 7.4 + Math.sin(i * 2.094) * 1.8], { x: i * 2.094 + Math.PI / 2 });
    put(plane, fin([[-14.6, 1.8, s * .6, -18, 1.8, s * .6, .3], [-15.8, 2, s * 6, -18, 2, s * 6, .14]], 10, 12), skin);
    for (let i = 0; i < 6; i++) put(plane, new THREE.CircleGeometry(.62, 22), iron, [7 - i * 2.6, 1.3, s * 3.06], { y: s > 0 ? 0 : Math.PI });
  }
  put(plane, fin([[-14, 2.4, 0, -18.6, 2.4, 0, .34], [-16.6, 8, 0, -19.4, 8, 0, .16]], 12, 12), skin); put(plane, new THREE.SphereGeometry(1, 26, 14).scale(2.6, 1.2, 1.7), iron, [11.4, 2.6, 0]);
  // An arch of rock with weed that hangs from it
  const arch = (x: number, z: number, wide: number, tall: number, turn: number) => {
    const it = on(x, z, turn, -2), points: Place3[] = [[-wide, -3, 0], [-wide * .94, tall * .4, 1], [-wide * .6, tall * .86, 0], [0, tall, -1], [wide * .62, tall * .8, 0], [wide * .95, tall * .36, 1], [wide * 1.05, -3, 0]];
    put(it, stem(points, (t, a) => tall * (.15 + .1 * Math.abs(t - .5) * 2) * (1 + .18 * Math.sin(a * 3 + t * 17) + .1 * Math.sin(a * 5 - t * 31) + .05 * Math.sin(a * 11 + t * 53)), 90, 40), rock);
    for (let i = 0; i < 12; i++) { const t = (i + 1) / 13 * 2 - 1, y = tall * (1 - t * t * .55) - tall * .13, long = 3 + random() * 5; put(it, stem([[t * wide * .8, y, random() * 3 - 1], [t * wide * .8 + .5, y - long * .5, random() * 2], [t * wide * .8 - .3, y - long, random() * 2]], u => .34 * (1.05 - u), 12, 6), moss); }
    for (let i = 0; i < 9; i++) { const t = (i + .5) / 9 * 2 - 1, up = tall * (1.1 - t * t * .5); const spot = new THREE.Vector3(t * wide * .8, up, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn); coral(i % 3, [x + spot.x, high(x, z) - 2 + spot.y, z + spot.z], 2.6 + random() * 2, corals[i % 6], true); }
  };
  arch(88, 6, 13, 21, 1.0); arch(-84, -66, 17, 28, -.6);
  // A wreck with a hole in its side, and its boxes
  const wreck = on(100, -64, 2.5, 2); wreck.rotation.x = .2;
  put(wreck, body([[32, 9, 0, 0, 0], [31, 8, 1, 5, 5], [24, 5, 4.4, 7.6, 8], [6, 4, 7, 8, 9], [-18, 4, 7, 8, 9], [-28, 5, 6, 8, 8], [-30, 6, 0, 0, 0]], 60, 30), rust);
  put(wreck, box(17, 7, 9), rust, [-12, 15, 0]); put(wreck, box(11, 5, 7), rust, [-12, 21, 0]); put(wreck, rod(2.2, 11, 2, 22), rust, [-15, 27, 0]); put(wreck, rod(.5, 24, .4, 10), iron, [12, 21, 0], { z: -.14 }); put(wreck, tube([[13.6, 32, 0], [2, 26, 0], [-12, 27, 0]], .12), iron);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) put(wreck, new THREE.CircleGeometry(.9, 20), iron, [-18 + i * 3, 15.6, s * 4.55], { y: s > 0 ? 0 : Math.PI });
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) put(wreck, rod(.16, 3, .16, 6), iron, [-2 + i * 2.4, 13.2, s * (7.6 - i * .36)]);
  // --- Left: what is left of a whale ---
  const whale = on(-63, -36, .5, .5);
  for (let i = 0; i < 24; i++) { const x = 15 - i * 1.9, r = 1.1 - Math.abs(i - 7) * .035; put(whale, dent(lump(1, 5), at => 1 + .1 * Math.sin(at.y * 6 + i)).scale(.72, r, r), bone, [x, 2.2 + Math.sin(i * .22) * 1.6, Math.sin(i * .3) * .8]); put(whale, rod(.3, 1.8 * r, .1, 8), bone, [x, 3.6 + Math.sin(i * .22) * 1.6, Math.sin(i * .3) * .8], { z: .35 }); }
  for (let i = 0; i < 11; i++) { const x = 13 - i * 2.1, wide = 7.4 - Math.abs(i - 4) * .55, tall = 11 - Math.abs(i - 4) * .8; for (const s of [-1, 1]) if (!(s > 0 && (i === 5 || i === 8))) put(whale, stem([[x, 3, 0], [x - .4, tall * .8, s * wide * .5], [x - 1, tall, s * wide * .85], [x - 1.6, tall * .6, s * wide * 1.15], [x - 2, -.6, s * wide]], t => .46 * (1.12 - t * .6), 34, 12), bone); }
  put(whale, body([[33, 1.4, 0, 0, 0], [32, 1.5, .8, .6, 1], [26, 2.6, 1.2, 1.2, 2.4], [20, 4, 2.6, 3, 4.4], [16.6, 3.6, 2.4, 2.8, 3.6], [15.4, 3, 0, 0, 0]], 40, 30), bone); for (const s of [-1, 1]) { put(whale, stem([[17, 1, s * 4.4], [24, .6, s * 5], [32, .9, s * 1.2]], t => .8 - t * .4, 30, 12), bone); put(whale, new THREE.SphereGeometry(1.3, 20, 14).scale(1.2, .8, .5), iron, [18.8, 4.6, s * 3.7]); }
  // Heads of stone that look up, half in the sand
  const head = (x: number, z: number, size: number, turn: number, tilt: number) => {
    const it = on(x, z, turn, -size * .5); it.rotation.x = -tilt; it.scale.setScalar(size);
    put(it, dent(new THREE.SphereGeometry(1, 60, 50), at => { const face = Math.max(0, at.z), eyes = Math.exp(-((Math.abs(at.x) - .36) ** 2) * 30 - (at.y - .28) ** 2 * 60), mouth = Math.exp(-(at.x ** 2) * 9 - (at.y + .5) ** 2 * 190); return 1 - face * (.18 * eyes + .07 * mouth) + .02 * Math.sin(at.x * 21) * Math.sin(at.y * 17); }).scale(.86, 1.9, .95), marble, [0, 1.5, 0]);
    put(it, stem([[0, 2.5, .8], [0, 1.9, 1.08], [0, 1.3, 1.22], [0, 1.16, 1]], t => .15 + t * .1, 24, 14), marble); put(it, slab(1.5, .5, .24, .1, .05), marble, [0, 2.62, .78], { x: .2 }); for (const y of [.78, .58]) put(it, new THREE.CapsuleGeometry(.1, .5, 6, 12).rotateZ(Math.PI / 2), marble, [0, y, .94]);
    for (const s of [-1, 1]) put(it, slab(.24, .5, 1.3, .08, .04), marble, [s * .86, 2.3, 0]);
  };
  head(-36, -46, 5, .75, .26); head(-74, 13, 4.6, 1.3, .1); head(76, 24, 4, -1.5, .2);
  // Steps that lead up to a gate with columns, behind the bones
  const gate = on(-102, -22, 1.15, -1);
  for (let i = 0; i < 7; i++) put(gate, slab(40 - i * 3, 30 - i * 3, 2, .3, .12), marble, [0, 2 + i * 2, -i * .6]);
  for (const x of [-10, -3.5, 3.5, 10]) { const tall = x === 10 ? 9 : 18; put(gate, dent(new THREE.CylinderGeometry(1.35, 1.65, tall, 60, 8), at => 1 - .05 * Math.abs(Math.sin(Math.atan2(at.z, at.x) * 9)) * Number(Math.hypot(at.x, at.z) > .8)), marble, [x, 14 + tall / 2, -4]); put(gate, box(4, 1, 4), marble, [x, 14.4, -4]); if (x !== 10) put(gate, box(4.2, 1.2, 4.2), marble, [x, 32.4, -4]); }
  put(gate, box(18, 2.6, 4.6), marble, [-3.5, 34.2, -4], { z: -.03 }); const roof = new THREE.Shape([new THREE.Vector2(-9, 0), new THREE.Vector2(9, 0), new THREE.Vector2(0, 5)]); put(gate, new THREE.ExtrudeGeometry(roof, { depth: 3.6, bevelEnabled: false }), marble, [-3.5, 35.5, -5.8], { z: -.03 });
  // A bell for divers on its chain, and a suit that somebody left
  const bell = on(-40, -16, .5, .2); put(bell, lathe([[3, 0], [3.1, .4], [2.9, .5], [2.8, 3.6], [2.3, 5.4], [1.2, 6.5], [0, 6.8]], 44), brass); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .5; put(bell, new THREE.TorusGeometry(.72, .17, 10, 28), iron, [Math.cos(a) * 2.9, 3, Math.sin(a) * 2.9], { y: -a + Math.PI / 2 }); put(bell, new THREE.CircleGeometry(.66, 24), lamp, [Math.cos(a) * 2.88, 3, Math.sin(a) * 2.88], { y: -a + Math.PI / 2 }); } for (let i = 0; i < 30; i++) put(bell, new THREE.TorusGeometry(.4, .12, 7, 16).scale(.8, 1.25, 1), iron, [Math.sin(i * .2) * .5, 7.2 + i * .84, 0], { y: i * 1.57 });
  for (const [x, z, size, tilt] of [[41, -6, 1.3, 1.35], [48, -28, 1.7, .2], [-47, -6, 1.3, 1.1], [-58, -24, 1.6, .15], [62, 14, 1.2, 1.5]]) { const pot = on(x, z, x, size * .8); pot.rotation.z = tilt; pot.scale.setScalar(size); put(pot, lathe([[0, -1], [.5, -1], [1.8, 1.4], [2, 2.8], [1.1, 4.3], [.65, 4.9], [.7, 5.9], [1, 6.2], [.6, 6]], 32), clay); for (const s of [-1, 1]) put(pot, tube([[s * .7, 5.6, 0], [s * 1.7, 5.4, 0], [s * 1.8, 3.7, 0]], .17), clay); }
  // Cliffs that stand in the haze round everything
  for (const [x, z, size, tall] of [[150, -30, 26, 1.7], [172, -84, 34, 2], [136, -130, 30, 1.5], [70, -142, 26, 1.1], [0, -152, 30, .9], [-74, -140, 28, 1.3], [-142, -118, 32, 1.9], [-170, -52, 32, 1.8], [-158, 14, 26, 1.5], [158, 30, 24, 1.4]]) put(deep, dent(new THREE.SphereGeometry(size, detailed ? 90 : 40, detailed ? 70 : 30), at => { const k = 1 / size, u = at.x * k * 1.5 + x, v = at.z * k * 1.5 + at.y * k * 1.1 + z; return .78 + .5 * ridged(u, v) + .1 * ridged(u * 4, v * 4 + at.y * k * 6, 3); }).scale(1, tall, 1), rock, [x, high(x, z) - size * .3, z], { y: x });

  // Forests of kelp, tall enough to be seen from everywhere
  const veins = picture(32, 128, c => { const g = c.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, "#8a9a58"); g.addColorStop(.5, "#ffffff"); g.addColorStop(1, "#8a9a58"); c.fillStyle = g; c.fillRect(0, 0, 32, 128); });
  const axis = new THREE.Vector3(0, 1, 0), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), at = new THREE.Vector3();
  for (const [color, all, long, wide, strength, beds] of [[0x7a7c36, 84, 30, 2.3, .0016, [[46, -52, 14], [-56, -60, 16], [84, -38, 14], [-84, -38, 12], [112, -30, 16]]], [0x2f9a62, 320, 8, .6, .011, [[52, -2, 16], [-52, -3, 16], [76, 4, 20], [-76, 6, 20], [92, -12, 16], [-92, -8, 16]]], [0xb0567a, 130, 5, .5, .016, [[48, 12, 12], [-49, 12, 12], [66, -20, 14], [-66, -18, 14]]]] as const) {
    const many = detailed ? all : all >> 1, tall = long > 12, blade = tall ? kelp(long, detailed ? 32 : 16, wide) : new THREE.PlaneGeometry(1, long, 4, 24).translate(0, long / 2, 0), p = blade.getAttribute("position");
    if (!tall) for (let i = 0; i < p.count; i++) { const t = p.getY(i) / long, u = p.getX(i) * 2, half = wide / 2 * Math.min(1, .3 + t * 2.4) * Math.sqrt(Math.max(0, 1 - t ** 3)); p.setX(i, u * half + Math.sin(t * 8) * wide * .4); p.setZ(i, Math.abs(u) * half * .4 + Math.sin(t * 34 + u * 1.5) * wide * .18 * Math.abs(u)); }
    if (!tall) blade.computeVertexNormals();
    const weed = new THREE.InstancedMesh(blade, sway(new THREE.MeshStandardMaterial({ color, roughness: .55, side: THREE.DoubleSide, map: veins, emissive: color, emissiveIntensity: .14 }), strength), many);
    for (let i = 0; i < many; i++) { const [cx, cz, r] = beds[i % beds.length], a = random() * 6.283, d = Math.sqrt(random()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * .7; weed.setMatrixAt(i, matrix.compose(at.set(x, high(x, z) - .1, z), turn.setFromAxisAngle(axis, random() * 6), size.setScalar(.6 + random() * .7))); }
    weed.frustumCulled = false; weed.userData.moves = true; deep.add(weed);
  }

  // A yellow submarine with its lamps, and large animals: a shark and a whale shark with spots
  const sub = group(deep, [0, 0, 0]), yellow = stuff("plastic", 0xf2b52c, .35), glass = stuff("glaze", 0x9fe8f2, .08, { emissive: 0x3f9fb0, emissiveIntensity: .6 });
  put(sub, body([[6, 0, 0, 0, 0], [5.6, 0, 1.2, 1.2, 1.2], [3.6, 0, 2.5, 2.5, 2.5], [0, 0, 2.8, 2.8, 2.8], [-3.6, 0, 2, 2, 2], [-6.2, 0, .6, .6, .6], [-6.6, 0, 0, 0, 0]], 44, 32), yellow); put(sub, new THREE.SphereGeometry(1.9, 30, 20), glass, [4.1, .3, 0]); put(sub, new THREE.TorusGeometry(1.95, .24, 12, 40).rotateY(Math.PI / 2), iron, [4.5, .3, 0]);
  put(sub, rod(1.3, 1.8, 1.1, 26), yellow, [-.4, 3.4, 0]); put(sub, tube([[-.4, 4.2, 0], [-.4, 6, 0], [.7, 6.2, 0]], .18), iron); for (const s of [-1, 1]) { for (const x of [-2.2, .2]) { put(sub, new THREE.TorusGeometry(.72, .16, 10, 26), iron, [x, .6, s * 2.66]); put(sub, new THREE.CircleGeometry(.66, 24), lamp, [x, .6, s * 2.7], { y: s > 0 ? 0 : Math.PI }); } put(sub, rod(.34, 8, .34, 12).rotateZ(Math.PI / 2), iron, [0, -3.1, s * 1.7]); put(sub, rod(.5, .9, .7, 16).rotateZ(Math.PI / 2), iron, [4, -2, s * 1.7]); put(sub, new THREE.CircleGeometry(.62, 20).rotateY(Math.PI / 2), lamp, [4.5, -2, s * 1.7]); put(sub, fin([[-4.4, 0, s * 1, -6.4, 0, s * 1, .2], [-5.4, 0, s * 3, -6.8, 0, s * 3, .1]], 8, 10), iron); }
  const screw = group(sub, [-6.9, 0, 0]); for (let i = 0; i < 4; i++) put(screw, slab(.3, 2.2, .14, .14, .04), iron, [0, Math.cos(i * 1.571) * .95, Math.sin(i * 1.571) * .95], { x: i * 1.571 + Math.PI / 2 });
  const swimmer = (color: number, belly: string, spotted: boolean, wide: number) => {
    const it = group(deep, [0, 0, 0]), tail = group(it, [-6.4, .1, 0]), tone = new THREE.Color(color).getStyle(), coat = stuff("skin", 0xffffff, .42, { side: THREE.DoubleSide, map: picture(256, 256, c => {
      const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, belly); g.addColorStop(.1, belly); g.addColorStop(.22, tone); g.addColorStop(.78, tone); g.addColorStop(.9, belly); g.addColorStop(1, belly); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
      if (spotted) for (let i = 0; i < 190; i++) { c.fillStyle = "#dff4f4cc"; c.beginPath(); c.arc(20 + random() * 220, 56 + random() * 144, 1.4 + random() * 2.4, 0, 7); c.fill(); }
    }) }, { fine: .6, depth: .25 }), dull = stuff("skin", color, .42, { side: THREE.DoubleSide });
    put(it, body([[7, .1, 0, 0, 0], [6.7, .1, .3, .3, .5 * wide], [5, .2, .9, .85, .9 * wide], [2, .3, 1.4, 1.3, 1.25 * wide], [-1.5, .25, 1.25, 1.1, 1 * wide], [-4.6, .15, .6, .55, .5], [-6.6, .1, .26, .2, .2], [-7, .1, 0, 0, 0]], 54, 32), coat);
    put(it, fin([[1, 1.4, 0, -1, 1.3, 0, .2], [-.4, 2.6, 0, -1.3, 2.5, 0, .12], [-1, 3.5, 0, -1.5, 3.4, 0, .04]], 14, 12), dull); for (const s of [-1, 1]) { put(it, fin([[3, -.3, s * 1, 1.2, -.3, s * 1, .22], [1.4, -.9, s * 3.2, .1, -.9, s * 3.2, .12], [-.2, -1.3, s * 4.8, -.7, -1.3, s * 4.8, .04]], 14, 12), dull); put(it, new THREE.SphereGeometry(.15, 12, 10), iron, [5.3, .4, s * .86 * wide]); for (let i = 0; i < 5; i++) put(it, box(.07, 1, .05), iron, [3.9 - i * .32, .2, s * 1.08 * wide], { z: -.16 }); }
    put(tail, fin([[.4, .1, 0, -.6, 0, 0, .18], [-1.2, 1.8, 0, -2, 1.7, 0, .1], [-2.4, 3.6, 0, -2.8, 3.6, 0, .03]], 14, 12), dull); put(tail, fin([[.3, 0, 0, -.6, 0, 0, .16], [-1, -1.3, 0, -1.7, -1.3, 0, .08], [-1.5, -2.1, 0, -1.8, -2.1, 0, .03]], 12, 12), dull);
    return { it, tail };
  };
  const sharks = [{ ...swimmer(0x5f7f92, "#dfeae8", false, 1), scale: 1.2, rx: 86, rz: 22, y: 9, z: -38, pace: .085, late: 1 }, { ...swimmer(0x4f7f94, "#d4e6e6", true, 1.3), scale: 2.5, rx: 108, rz: 44, y: 20, z: -64, pace: -.045, late: 3.9 }, { ...swimmer(0x6a8a94, "#dfeae8", false, 1), scale: .95, rx: 72, rz: 14, y: 2, z: -28, pace: -.1, late: 5.6 }];
  for (const { it, tail, scale } of sharks) { it.scale.setScalar(scale); weld(tail); tail.userData.moves = true; weld(it); it.userData.moves = true; }
  weld(screw); screw.userData.moves = true; weld(sub); sub.userData.moves = true; sub.scale.setScalar(1.25);
  for (const [x, z, s] of [[63, -33, 46], [-63, -36, 54], [-40, -16, 11], [-36, -46, 15]]) shade(deep, x, high(x, z) + .12, z, s, s * .55, .4);
  const way = (it: THREE.Object3D, a: number, rx: number, rz: number, pace: number) => it.rotation.set(0, Math.atan2(-Math.cos(a) * rz * Math.sign(pace), -Math.sin(a) * rx * Math.sign(pace)), 0);
  return {
    swim(seconds: number) {
      for (const { it, tail, rx, rz, y, z, pace, late } of sharks) { const a = seconds * pace + late; it.position.set(Math.cos(a) * rx, y + Math.sin(seconds * .2 + late) * 2.4, z + Math.sin(a) * rz); way(it, a, rx, rz, pace); it.rotation.y += Math.sin(seconds * 2 + late) * .05; tail.rotation.y = Math.sin(seconds * 2 + late - 1) * .4; }
      // The submarine goes to and fro in front of the kelp at the right, then visits the left.
      const a = seconds * .05 + .2; sub.position.set(Math.cos(a) * 66, 5 + Math.sin(seconds * .31) * 2, -26 + Math.sin(a) * 17); way(sub, a, 66, 17, 1); sub.rotation.z = Math.sin(seconds * .5) * .04; screw.rotation.x = seconds * 7;
    },
  };
}
