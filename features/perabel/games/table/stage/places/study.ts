import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { caustic } from "@/features/perabel/games/table/stage/effects/caustics";
import { books, glowLight, onWall, plant, shade, shell, type Setting } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, matte, put, rod, shine, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, planks, seeded } from "@/features/perabel/games/table/stage/textures";

/** A quiet study at night: a reading lamp, walls of books and a fire. */
export function study(): Setting {
  const table = new THREE.Group(), room = new THREE.Scene(), floor = 16, half = 56;
  put(table, slab(44, 25, 1.5, 1.4, 0.3), madeOf(finish(0xffffff, 0.42, { map: grain("#4a2a19", "#170a05", 1, 27, 300), clearcoat: 0.5, clearcoatRoughness: 0.35 }), "wood", { mirror: 0.55 }));
  // A leather mat with a gold line lies under the board.
  put(table, slab(22, 20.5, 0.08, 0.7, 0.03), madeOf(finish(0x1f3a2f, 0.75), "leather"), [0, 0.06, 0]);
  const gold = finish(0xd0a350, 0.32, { metalness: 0.9 });
  for (const [w, d, x, z] of [[20.8, 0.07, 0, -9.65], [20.8, 0.07, 0, 9.65], [0.07, 19.3, -10.4, 0], [0.07, 19.3, 10.4, 0]]) put(table, box(w, 0.02, d), gold, [x, 0.064, z]);
  // Reading lamp
  const lamp = group(table, [-13, 0, -8.6], 0.5);
  put(lamp, lathe([[0, 0], [1.7, 0], [1.75, 0.25], [1.2, 0.5], [0.3, 0.7], [0.2, 1], [0.18, 5], [0, 5]]), gold);
  put(lamp, new THREE.CylinderGeometry(1.5, 1.5, 6, 36, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2 + 0.25),
    finish(0x1d7a4c, 0.18, { side: THREE.DoubleSide, clearcoat: 1, emissive: 0x0f5a34, emissiveIntensity: 0.9 }), [0, 5, 0.5]);
  put(lamp, rod(0.3, 4.6, 0.3, 14), shine(0xffdf9a, 2.4), [0, 5.2, 0.5], { z: Math.PI / 2 });
  put(lamp, tube([[1, 4.4, 0.8], [1.02, 3.6, 0.8], [1, 2.8, 0.8]], 0.03), gold);
  // Books, an hourglass, and a letter with a pen
  const pile = group(table, [12.6, 0, -8], -0.2), page = finish(0xeee0c0, 0.9);
  [[4.6, 0.75, 3.3, 0x7b2a26, 0.1], [4.2, 0.6, 3, 0x26466b, -0.16], [3.7, 0.55, 2.7, 0xa87a35, 0.24]].reduce((y, [w, h, d, color, turn]) => {
    const book = group(pile, [0, y, 0], turn);
    put(book, box(w - 0.16, h - 0.16, d - 0.1), page, [0.04, h / 2, 0.02]);
    for (const side of [0.05, h - 0.05]) put(book, box(w, 0.1, d + 0.1), finish(color, 0.6), [0, side, 0]);
    put(book, box(0.12, h, d + 0.1), finish(color, 0.6), [-w / 2, h / 2, 0]);
    return y + h;
  }, 0);
  const sand = group(table, [7.4, 0, -11]);
  for (const y of [0.1, 2.9]) put(sand, rod(0.85, 0.2, 0.85, 28), gold, [0, y, 0]);
  for (let k = 0; k < 3; k++) put(sand, rod(0.07, 2.8, 0.07, 8), gold, [Math.cos(k * 2.1) * 0.7, 1.5, Math.sin(k * 2.1) * 0.7]);
  put(sand, lathe([[0, 0.2], [0.55, 0.25], [0.6, 0.8], [0.07, 1.5], [0.6, 2.2], [0.55, 2.75], [0, 2.8]]), madeOf(finish(0xffffff, 0.05, { transparent: true, opacity: 0.3, clearcoat: 1 }), "glaze", { clear: true }));
  caustic(table, [7.4, 0, -11], 0.6, 2.4, [-7, 14.5, -2], 0xffdcae, 0.8);
  put(sand, lathe([[0, 0.24], [0.5, 0.26], [0.5, 0.55], [0, 0.95]]), finish(0xe2bd78, 0.95));
  put(table, box(4, 0.03, 5.2), page, [-13.4, 0.02, 4.6], { y: 0.22 });
  for (let k = 0; k < 7; k++) put(table, box(2.9 - (k === 6 ? 1.2 : 0), 0.01, 0.06), finish(0x4a4038, 1), [-13.75 + k * 0.12, 0.045, 3 + k * 0.52], { y: 0.22 });
  put(table, rod(0.13, 3, 0.09, 14), finish(0x16211d, 0.2, { clearcoat: 1 }), [-11.6, 0.15, 6.2], { x: Math.PI / 2, z: 0.5 });
  put(table, rod(0.14, 0.4, 0.14, 14), gold, [-11.65, 0.15, 6.1], { x: Math.PI / 2, z: 0.5 });

  // The room
  shell(room, half, floor, 56, matte(0xffffff, { map: planks(["#54351f", "#4a2e1b", "#5e3c24", "#452917"], "#1c0f07", 14, 4, 4, 11) }), matte(0x2c4a3e));
  const walnut = matte(0x4a2917), deep = matte(0x2c170c), leather = matte(0x7d3c22), brass = matte(0xc99a48);
  const covers = [0x7b2a26, 0x26466b, 0x2f5a42, 0xa87a35, 0x4b2f52, 0xc9b890, 0x59321d];
  for (let side = 0; side < 4; side++) {
    const wall = onWall(room, side, half - 0.2, -floor);
    for (const x of side === 0 ? [-37, 37] : side === 2 ? [-37, 0, 37] : [-30, 30]) {
      const shelf = group(wall, [x, 0, 3]);
      put(shelf, box(33, 49, 0.6), deep, [0, 24.5, -2.4]);
      for (const dx of [-16.6, 16.6]) put(shelf, box(1.2, 50, 6), walnut, [dx, 25, 0]);
      for (let y = 0; y <= 48; y += 8) put(shelf, box(33, 0.9, 6), walnut, [0, y + 0.5, 0]);
      const row = group(shelf, [0, 1, 0]);
      books(row, 31, 6, 8, covers, 9 + side * 7 + Math.abs(x) + (x > 0 ? 3 : 0));
      shade(wall, x, 0.12, 6, 44, 14, 0.7);
    }
  }
  // The fire opposite the player
  const hearth = onWall(room, 0, half, -floor);
  put(hearth, box(32, 28, 8), matte(0x8c8375), [0, 14, 3]);
  put(hearth, box(37, 2.2, 11), walnut, [0, 28.6, 4]);
  put(hearth, box(19, 18, 1), matte(0x120a06), [0, 9, 7]);
  const flame = shine(0xffffff, 2.2);
  flame.transparent = true;
  flame.map = picture(256, 256, c => {
    const random = seeded(3);
    for (const [color, high] of [["#c93a08", 230], ["#ff7a1a", 185], ["#ffc04a", 130], ["#fff1b8", 70]] as const) {
      c.fillStyle = color;
      for (let k = 0; k < 7; k++) {
        const x = 40 + k * 29, h = high * (0.6 + random() * 0.4) * (1 - Math.abs(k - 3) * 0.13);
        c.beginPath(); c.moveTo(x - 24, 256); c.quadraticCurveTo(x - 26, 256 - h * 0.5, x + random() * 20 - 10, 256 - h); c.quadraticCurveTo(x + 26, 256 - h * 0.45, x + 24, 256); c.fill();
      }
    }
  });
  put(hearth, new THREE.PlaneGeometry(14, 12), flame, [0, 7.6, 7.9]);
  for (const [x, turn] of [[-3, 0.3], [3, -0.3]]) put(hearth, rod(1.1, 13, 1.1, 12), deep, [x * 0.4, 1.8, 9], { z: Math.PI / 2, y: turn });
  put(hearth, box(24, 0.8, 9), matte(0x6d665b), [0, 0.4, 11]);
  put(hearth, rod(3, 0.8, 3, 28), brass, [0, 35, 2], { x: Math.PI / 2 });
  put(hearth, rod(2.6, 0.9, 2.6, 28), matte(0xf3ead2), [0, 35, 2.1], { x: Math.PI / 2 });
  const warm = put(hearth, new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.14, depthWrite: false }), [0, 0.3, 14], { x: -Math.PI / 2 });
  warm.renderOrder = 2;
  // A tall window with the moon on each side
  const night = shine(0xffffff, 0.9);
  night.userData.window = true;
  night.map = picture(256, 512, c => {
    const sky = c.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#142a4d"); sky.addColorStop(1, "#3c5f86"); c.fillStyle = sky; c.fillRect(0, 0, 256, 512);
    c.fillStyle = "#fff6d8"; c.beginPath(); c.arc(176, 110, 26, 0, 7); c.fill();
    for (let i = 0; i < 40; i++) c.fillRect((i * 97) % 256, (i * 61) % 300, 2, 2);
    c.fillStyle = "#12241f"; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(i * 21, 500 - (i * 37) % 60, 48, 0, 7); c.fill(); }
  });
  for (const side of [1, 3]) {
    const wall = onWall(room, side, half, -floor);
    put(wall, box(21, 40, 1.4), walnut, [0, 27, 0.4]);
    put(wall, new THREE.PlaneGeometry(18, 37), night, [0, 27, 1.2]);
    put(wall, box(0.7, 37, 0.6), walnut, [0, 27, 1.4]);
    for (const y of [21, 33]) put(wall, box(18, 0.7, 0.6), walnut, [0, y, 1.4]);
    for (const x of [-12, 12]) for (let k = 0; k < 4; k++) put(wall, rod(1.3, 46, 1.1, 12), matte(0x7a2b2b), [x + (k - 1.5) * 1.7, 26, 2.6]);
  }
  const rug = picture(512, 512, c => {
    c.fillStyle = "#6e2322"; c.fillRect(0, 0, 512, 512);
    [["#d0a861", 16, 6], ["#20333f", 44, 26], ["#d0a861", 72, 4]].forEach(([color, inset, line]) => { c.strokeStyle = color as string; c.lineWidth = line as number; c.strokeRect(inset as number, inset as number, 512 - 2 * (inset as number), 512 - 2 * (inset as number)); });
    for (let y = 110; y < 420; y += 48) for (let x = 110; x < 420; x += 48) { c.fillStyle = (x + y) % 96 ? "#d0a861" : "#33505c"; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-9, -9, 18, 18); c.restore(); }
  });
  put(room, new THREE.PlaneGeometry(84, 72), matte(0xffffff, { map: rug }), [0, -floor + 0.08, -2], { x: -Math.PI / 2 });
  shade(room, 0, -floor + 0.12, 0, 62, 44, 0.75);
  const armchair = (x: number, z: number, turn: number) => {
    const seat = group(room, [x, -floor, z], turn);
    shade(seat, 0, 0.14, 0, 28, 28, 0.7);
    put(seat, slab(16, 15, 5, 2, 0.8), leather, [0, 9.5, 0]);
    put(seat, slab(12, 12, 2.4, 2, 0.9), matte(0x8f4a2b), [0, 11.4, 1]);
    put(seat, slab(16, 4, 17, 1.8, 0.9), leather, [0, 20, -6.6]);
    for (const dx of [-7.6, 7.6]) { put(seat, slab(3.4, 14, 9.6, 1.5, 0.8), leather, [dx, 14, 0.4]); }
  };
  armchair(0, -25, 0);
  armchair(-37, -20, 0.8);
  armchair(38, -18, -0.8);
  armchair(34, 28, -2.3);
  const globe = group(room, [-28, -floor, -40]);
  shade(globe, 0, 0.13, 0, 16, 16, 0.6);
  put(globe, lathe([[0, 0], [3.6, 0], [3.4, 0.8], [0.7, 1.6], [0.6, 11], [0, 11]], 24), walnut);
  put(globe, new THREE.SphereGeometry(4.6, 28, 20), matte(0x4f7d86), [0, 16, 0]);
  put(globe, new THREE.TorusGeometry(5.1, 0.3, 10, 40), brass, [0, 16, 0], { z: 0.4 });
  plant(room, [27, -floor, -42], 5.6, brass, matte(0x3f6b45), 14);
  room.add(new THREE.HemisphereLight(0xdfe3d2, 0x4a3422, 1.15));
  glowLight(room, 0xff8a3c, 620, [0, -4, -40]);
  glowLight(room, 0xffcf8c, 330, [-30, 22, 14]);
  glowLight(room, 0xffcf8c, 260, [34, 22, 8]);
  room.fog = new THREE.Fog(0x14201b, 50, 180);
  return { table, room, light: { exposure: 1.05, lamp: { color: 0xffdcae, intensity: 1350, at: [-7, 14.5, -2], angle: 0.82 }, sky: 0xfff0d8, ground: 0x4c3a28, ambient: 1.1, rim: 0x9db2ff, rimStrength: 0.55, mirror: 0.5, size: 0.9, cookie: "reading" }, walls: { half: 56, high: 40 },
    sky: { name: "night", strength: 0.8 },
    air: { drift: { look: "spark", count: 46, color: 0xff9a45, size: 0.16, strength: 0.9 }, steam: [] },
    beams: { strength: 0.0005, rays: 0.3 },
    grade: { shadows: 0xeaf1ff, lights: 0xfff3df, contrast: 0.24, saturation: 1.06, vignette: 0.3 },
  };
}
