import * as THREE from "three";
import { box, group, lathe, rod, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import type { Indoors } from "@/features/perabel/solo/blocks/arcade/cafe/finish";
import { plantPot } from "@/features/perabel/solo/blocks/arcade/cafe/things";
import type { Batch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";

export const COUNTER = -13.8, BACK = -58, FRONT = 90, SIDE = 86, LOW = -40, HIGH = 46;
const tall = HIGH - LOW, middle = (HIGH + LOW) / 2;
/** Windows: one in the wall behind the counter, two at the left where the sun comes in. Each by its middle along the wall, its width, and where it begins and ends. */
export const WINDOWS = { back: { x: -50, w: 46 }, left: [{ z: -28, w: 40 }, { z: 29, w: 44 }, { z: 74, w: 26 }], low: -19, high: 36 } as const;
const H = WINDOWS.high - WINDOWS.low, MID = (WINDOWS.high + WINDOWS.low) / 2;

/** A wall along x with a hole in it, seen from +z */
function pierced(batch: Batch, finish: THREE.Material, from: number, to: number, holes: readonly (readonly [number, number])[], tint: number, bottom: number) {
  let x = from; const face = (a: number, b: number, lo: number, hi: number) => { if (b - a > .01) batch.add(finish, new THREE.PlaneGeometry(b - a, hi - lo), [(a + b) / 2, (lo + hi) / 2, 0], { tint, along: "x" }); };
  for (const [at, w] of holes) { face(x, at - w / 2, bottom, HIGH); face(at - w / 2, at + w / 2, bottom, WINDOWS.low); face(at - w / 2, at + w / 2, WINDOWS.high, HIGH); x = at + w / 2; }
  face(x, to, bottom, HIGH);
}
/** A tall window of two wings, set deep into the wall: frame, bars, hinges, a latch, a sill with pots, and a board below it. */
function window_(batch: Batch, f: Indoors, w: number, deep: number, seed: number) {
  const white = 0xe9dfca, random = seeded(seed), bar = (x: number, y: number, a: number, b: number, d = 1.3, z = -2.4) => batch.add(f.painted, box(a, b, d), [x, y, z], { tint: white, along: a > b ? "x" : "y" });
  // The reveal, a little crooked as in every old house
  for (const s of [-1, 1]) batch.add(f.plaster, box(.5, H + .6, deep), [s * (w / 2 + .2), MID, -deep / 2], { turn: [0, s * .05, 0], tint: 0xe4d3b4 });
  batch.add(f.plaster, box(w + 1, .5, deep), [0, WINDOWS.high + .2, -deep / 2], { tint: 0xe4d3b4 });
  batch.add(f.walnut, box(w + 7, 1.3, deep + 4.6), [0, WINDOWS.low - .5, -deep / 2 + 2], { tint: 0x8a5a3a, along: "x" }); batch.add(f.painted, box(w + 4, 1.6, .8), [0, WINDOWS.low - 2, .6], { tint: white, along: "x" });
  // A moulding around it on the wall
  for (const s of [-1, 1]) { batch.add(f.painted, box(2.6, H + 3, .9), [s * (w / 2 + 1.4), MID + 1, .4], { tint: white, along: "y" }); batch.add(f.painted, box(.8, H + 3.6, 1.5), [s * (w / 2 + 2.6), MID + 1, .6], { tint: white, along: "y" }); }
  batch.add(f.painted, box(w + 7, 2.8, 1), [0, WINDOWS.high + 1.5, .5], { tint: white, along: "x" }); batch.add(f.painted, box(w + 8.6, .9, 2), [0, WINDOWS.high + 3.2, .9], { tint: white, along: "x" });
  const wing = w / 2, top = WINDOWS.high - 14;
  for (const s of [-1, 1]) bar(s * (w / 2 - .7), MID, 1.4, H, 2.2); bar(0, WINDOWS.high - .7, w, 1.4, 2.2); bar(0, WINDOWS.low + .8, w, 1.8, 2.2); bar(0, top, w, 2.2, 2.4); bar(0, MID - 7, 1.9, H - 14, 1.9, -2.2);
  for (const s of [-1, 1]) { const x = s * wing / 2; bar(s * 1.5, MID - 7, 1.1, H - 15, 1.4); bar(s * (w / 2 - 1.9), MID - 7, 1.1, H - 15, 1.4); bar(x, WINDOWS.low + 2.3, wing - 3, 1.5, 1.4); bar(x, top - 1.7, wing - 3, 1.2, 1.4); for (const y of [.34, .67]) bar(x, WINDOWS.low + (top - WINDOWS.low) * y, wing - 3, .75, .9); bar(x, (WINDOWS.low + top) / 2, .75, top - WINDOWS.low - 3, .9); bar(x, (top + WINDOWS.high) / 2, .75, 12, .9); for (const y of [WINDOWS.low + 6, (WINDOWS.low + top) / 2, top - 6]) { batch.add(f.brass, rod(.34, 2.4, .34, 10), [s * (w / 2 - 1.3), y, -1.4], { tint: 0xb58a44 }); for (const e of [-1, 1]) batch.add(f.brass, new THREE.SphereGeometry(.36, 8, 6), [s * (w / 2 - 1.3), y + e * 1.3, -1.4], { tint: 0xb58a44 }); } }
  // The bolt that runs over the whole height, with its handle
  const grip = MID - 9; batch.add(f.brass, rod(.22, top - WINDOWS.low - 2, .22, 8), [.1, (top + WINDOWS.low) / 2, -.95], { tint: 0xb58a44 }); batch.add(f.brass, box(1.3, 3.6, .3), [0, grip, -1.1], { tint: 0xc09650 }); batch.add(f.brass, tube([[0, grip, -.8], [0, grip - .2, .1], [1.2, grip - .5, .3], [2.6, grip - .8, .2]], .28), [0, 0, 0], { tint: 0xc09650 }); for (const y of [WINDOWS.low + 4, top - 4]) batch.add(f.brass, box(1, 1, .6), [0, y, -1], { tint: 0xb58a44 });
  // Herbs on the sill
  const pots = [[-.4, 1.75], [-.25, 1.35], [.3, 1.6], [.43, 1.25]] as const; pots.forEach(([t, size], i) => plantPot(batch, f, [t * w, WINDOWS.low + .15, .6 + random() * .8], size, (["basil", "rosemary", "flower", "succulent"] as const)[(i + seed) % 4], seed * 10 + i));
}
/** Where the lamps hang. Those over the counter come first. */
export const LAMPS: readonly Place3[] = [[-24, 24, -24], [25, 25, -24], [1, 31, -36], [52, 25, -32], [-58, 27, 4], [-36, 26, 44], [44, 26, 40], [6, 28, 58]];
/** The room: bricks behind the counter, lime plaster over a panel of olive wood at the sides, boards of oak, beams, pipes of copper, and three windows that are open to the street. */
export function createRoom(batch: Batch, parent: THREE.Object3D, f: Indoors, detailed: boolean) {
  const olive = 0x515a3c, dark = 0x3f472f, walnut = 0x74492e, long = FRONT - BACK, mid = (FRONT + BACK) / 2, random = seeded(18);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(SIDE * 2, long, 1, 1).rotateX(-Math.PI / 2), f.floor); floor.position.set(0, LOW, mid); floor.userData.moves = true; parent.add(floor);
  const white = new Float32Array(12).fill(1); floor.geometry.setAttribute("color", new THREE.BufferAttribute(white, 3));
  // The wall of bricks
  batch.at([0, 0, BACK]); pierced(batch, f.brick, -SIDE, SIDE, [[WINDOWS.back.x, WINDOWS.back.w]], 0xffffff, LOW); batch.at([WINDOWS.back.x, 0, BACK]); window_(batch, f, WINDOWS.back.w, 6, 1); batch.at();
  // Left, right, behind the player, and above
  batch.at([-SIDE, 0, 0], Math.PI / 2); pierced(batch, f.plaster, -FRONT, -BACK, [...WINDOWS.left].reverse().map(({ z, w }) => [-z, w] as const), 0xe9d8ba, LOW); batch.at(); for (const [i, { z, w }] of WINDOWS.left.entries()) { batch.at([-SIDE, 0, z], Math.PI / 2); window_(batch, f, w, 6, i + 2); } batch.at();
  batch.add(f.plaster, new THREE.PlaneGeometry(long, tall), [SIDE, middle, mid], { turn: [0, -Math.PI / 2, 0], tint: 0xe9d8ba }); batch.add(f.plaster, new THREE.PlaneGeometry(SIDE * 2, tall), [0, middle, FRONT], { turn: [0, Math.PI, 0], tint: 0xe9d8ba });
  // Panels at the sides with a rail, and a foot of wood all around
  for (const s of [-1, 1]) { const high = s < 0 ? WINDOWS.low - LOW - 2.4 : 24, many = 15; batch.add(f.painted, box(.6, high, long), [s * (SIDE - .2), LOW + high / 2, mid], { tint: dark, along: "y" }); batch.add(f.walnut, box(1.8, 1.1, long), [s * (SIDE - .7), LOW + high + .5, mid], { tint: walnut, along: "z" }); batch.add(f.walnut, box(1.1, .9, long), [s * (SIDE - .5), LOW + high - .5, mid], { tint: walnut, along: "z" }); for (let i = 0; i < many; i++) { const z = BACK + (i + .5) * long / many, w = long / many - 1.9; for (const [y, h] of [[LOW + 3.6 + (high - 6) / 2, high - 6]]) { batch.add(f.painted, box(.5, h, w), [s * (SIDE - .6), y, z], { tint: olive, along: "y" }); batch.add(f.painted, box(.5, h - 3, w - 3), [s * (SIDE - .95), y, z], { tint: olive, along: "y" }); for (const e of [-1, 1]) { batch.add(f.painted, box(.5, .4, w - 1.8), [s * (SIDE - 1), y + e * (h / 2 - .9), z], { tint: 0x626c49, along: "z" }); batch.add(f.painted, box(.5, h - 1.8, .4), [s * (SIDE - 1), y, z + e * (w / 2 - .9)], { tint: 0x626c49, along: "y" }); } } } }
  for (const [x, z, w, d] of [[0, BACK + .5, SIDE * 2, 1], [-SIDE + .7, mid, 1.4, long], [SIDE - .7, mid, 1.4, long]]) { batch.add(f.walnut, box(w, 3.2, d), [x, LOW + 1.6, z], { tint: 0x5f3b25, along: w > d ? "x" : "z" }); batch.add(f.walnut, box(w + (w > d ? 0 : .7), .6, d + (w > d ? .7 : 0)), [x, LOW + 3.4, z], { tint: 0x6b4329, along: w > d ? "x" : "z" }); }
  // A ceiling of boards on beams that are not quite straight, with iron shoes where they meet the wall
  for (let i = 0; i < 29; i++) batch.add(f.walnut, box(5.8, .8, long), [(i - 14) * 5.95, HIGH + .3 + random() * .12, mid], { tint: [0x8a6446, 0x7c583c, 0x957052, 0x836044][i * 3 % 4], along: "z" });
  for (let i = 0; i < 7; i++) { const z = BACK + 10 + i * 21; batch.add(f.walnut, box(SIDE * 2, 3.5 + random() * .3, 3.1), [0, HIGH - 1.7, z], { turn: [0, (random() - .5) * .012, (random() - .5) * .008], tint: [0x5c3a24, 0x66422a, 0x533420][i % 3], along: "x" }); for (const s of [-1, 1]) { batch.add(f.iron, box(3, 4.4, 3.8), [s * (SIDE - 1.4), HIGH - 2.3, z], { tint: 0x2a2a2c }); for (const y of [-1, 1]) batch.add(f.iron, new THREE.SphereGeometry(.4, 8, 6), [s * (SIDE - 3), HIGH - 2.2 + y * 1.3, z + 1.95], { tint: 0x3a3a3c }); } }
  for (const s of [-1, 1]) batch.add(f.walnut, box(2, 1.8, long), [s * (SIDE - .8), HIGH - .6, mid], { tint: 0x5c3a24, along: "z" }); batch.add(f.walnut, box(SIDE * 2, 1.8, 2), [0, HIGH - .6, BACK + .9], { tint: 0x5c3a24, along: "x" });
  // Pipes of copper and steel under the ceiling, with collars, elbows, a valve and clamps
  const pipe = (line: Place3[], r: number, tint: number, finish = f.brass) => { for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], way = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), size = way.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize())), turn: Place3 = [e.x, e.y, e.z]; batch.add(finish, rod(r, size, r, 14), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], { turn, tint }); batch.add(finish, new THREE.SphereGeometry(r * 1.14, 14, 10), b, { tint }); for (let t = 9; t < size - 5; t += 26) { const at: Place3 = [a[0] + (b[0] - a[0]) * t / size, a[1] + (b[1] - a[1]) * t / size, a[2] + (b[2] - a[2]) * t / size]; batch.add(finish, rod(r * 1.35, r * 1.8, r * 1.35, 14), at, { turn, tint }); } } };
  pipe([[86, 40.6, BACK + 2.6], [-20, 40.6, BACK + 2.6], [-20, 46, BACK + 2.6]], .72, 0xb06a42); pipe([[86, 38.2, BACK + 2], [66, 38.2, BACK + 2], [66, -14, BACK + 2]], .46, 0xb8764a); pipe([[86, 42.9, BACK + 3.4], [10, 42.9, BACK + 3.4], [10, 42.9, 80]], 1.05, 0x8e9294, f.steel);
  for (const x of [-10, 14, 38, 74]) batch.add(f.iron, tube([[x, 46, BACK + 2.6], [x, 39.7, BACK + 1.6], [x, 39.7, BACK + 3.6], [x, 41.4, BACK + 3.5]], .2), [0, 0, 0], { tint: 0x2f2f31 });
  batch.add(f.brass, new THREE.TorusGeometry(1.5, .24, 8, 24), [66, 30, BACK + 4.4], { tint: 0xa8352a }); for (let i = 0; i < 3; i++) batch.add(f.brass, box(2.8, .22, .22), [66, 30, BACK + 4.4], { turn: [0, 0, i * 1.047], tint: 0xa8352a }); batch.add(f.brass, rod(.3, 2.4, .3, 10).rotateX(Math.PI / 2), [66, 30, BACK + 3.2], { tint: 0xb58a44 });
  // Glass in the windows
  const pane = (w: number, at: Place3, turn: number) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, H), f.pane); mesh.position.set(...at); mesh.rotation.y = turn; mesh.renderOrder = -1; mesh.userData.moves = true; parent.add(mesh); };
  if (detailed) { pane(WINDOWS.back.w, [WINDOWS.back.x, MID, BACK - 2.5], 0); for (const { z, w } of WINDOWS.left) pane(w, [-SIDE - 2.5, MID, z], Math.PI / 2); }

  // --- Lamps of copper on long cords ---
  const spots = LAMPS, hung = group(parent, [0, 0, 0]), part = (shape: THREE.BufferGeometry, finish: THREE.Material) => { const n = shape.getAttribute("position").count; shape.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const mesh = new THREE.InstancedMesh(shape, finish, spots.length); mesh.userData.moves = true; mesh.frustumCulled = false; hung.add(mesh); return mesh; };
  const copper = f.make("lamp shade", "metal", { color: 0xb5683c, rough: .3, metalness: .95, side: THREE.DoubleSide, surface: { depth: .6 } }), cord = f.make("cord", "cloth", { color: 0x2a241f, rough: .9 }), lit = f.glow;
  const parts = [part(lathe([[.5, 4.6], [.62, 4.5], [.7, 3.9], [1, 3.6], [2, 3.1], [3.5, 1.7], [4.3, 0], [4.46, -.1], [4.3, -.16], [4.16, 0], [3.3, 1.6], [1.8, 2.9], [.4, 3.4]], 44), copper), part(new THREE.SphereGeometry(1, 20, 14).scale(1, 1.25, 1).translate(0, 1.1, 0), lit), part(rod(.1, 1, .1, 6).translate(0, .5, 0), cord)];
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), e = new THREE.Euler(), size = new THREE.Vector3(1, 1, 1), matrix = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  /** Lets every lamp hang from its hook, turned by what `swing` says for it. */
  const hang = (swing: (i: number) => number) => { for (const [i, [x, y, z]] of spots.entries()) { const cordLong = HIGH - y - 4.6, a = swing(i), b = swing(i + 20) * .5; turn.setFromEuler(e.set(b, 0, a)); at.set(0, -(HIGH - y), 0).applyQuaternion(turn); at.x += x; at.y += HIGH; at.z += z; matrix.compose(at, turn, one); parts[0].setMatrixAt(i, matrix); parts[1].setMatrixAt(i, matrix); at.set(0, -cordLong, 0).applyQuaternion(turn); at.x += x; at.y += HIGH; at.z += z; matrix.compose(at, turn, size.set(1, cordLong, 1)); parts[2].setMatrixAt(i, matrix); } for (const mesh of parts) mesh.instanceMatrix.needsUpdate = true; };
  hang(() => 0);
  for (const [x, , z] of spots) batch.add(f.iron, lathe([[1.5, 0], [1.4, -.7], [.3, -1.1], [0, -1.1]], 20), [x, HIGH - .1, z], { tint: 0x2a2a2c });
  return { hang, spots };
}
