import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { cup, draped, onWall, shade, type Setting } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, matte, put, rod, shine, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, planks, seeded } from "@/features/perabel/games/table/stage/textures";

/** The open wooden hall of a traditional house, looking out on its garden in the morning. */
export function hanok(): Setting {
  const table = new THREE.Group(), room = new THREE.Scene(), floor = 7.4, half = 46;
  put(table, slab(38, 25, 1.1, 2.6, 0.3), madeOf(finish(0xffffff, 0.62, { map: grain("#744329", "#38190d", 1, 23, 240), clearcoat: 0.2, clearcoatRoughness: 0.5 }), "wood", { mirror: 0.42 }));
  // Tea on a small tray
  const white = finish(0xf6f4ea, 0.22, { clearcoat: 0.8 }), celadon = finish(0x9cc0ad, 0.25, { clearcoat: 0.8, side: THREE.DoubleSide }), tea = finish(0xb98a35, 0.15), bamboo = finish(0xc9a566, 0.6);
  const tray = group(table, [-10, 0, -7.6], 0.22);
  put(tray, slab(6.6, 4.8, 0.3, 0.7, 0.08), bamboo, [0, 0.3, 0]);
  const pot = group(tray, [-1, 0.3, -0.2], -0.5);
  put(pot, lathe([[0, 0], [0.9, 0], [1.35, 0.5], [1.4, 1], [1, 1.6], [0.6, 1.75], [0.55, 1.85], [0.2, 1.95], [0, 1.97]]), white);
  put(pot, new THREE.SphereGeometry(0.17, 14, 10), white, [0, 2.08, 0]);
  put(pot, tube([[1.2, 0.7, 0], [1.75, 0.95, 0], [2, 1.5, 0]], 0.17), white);
  put(pot, tube([[-1.2, 1.3, 0], [-2, 1.4, 0], [-2, 0.7, 0], [-1.3, 0.5, 0]], 0.13), white);
  cup(tray, [2.1, 0.3, 0.9], 0.66, 0.72, white, tea);
  cup(table, [9.6, 0, 5.6], 0.72, 0.78, white, tea);
  put(table, lathe([[0, 0], [0.9, 0], [1.05, 0.1], [0, 0.1]]), bamboo, [9.6, -0.04, 5.6]);
  // Tea sweets, a vase with plum blossom, and a folded fan
  const dish = group(table, [9.2, 0, -6.4]);
  put(dish, lathe([[0, 0], [0.9, 0], [0.9, 0.35], [1.8, 0.62], [1.85, 0.72], [1.7, 0.7], [0, 0.45]]), celadon);
  [[0, 0, 0xf2dc9a], [0.85, 0.1, 0xd98f9c], [-0.8, 0.2, 0x8fae73], [0.2, 0.85, 0x8a5a3c], [-0.1, -0.85, 0xf2dc9a]].forEach(([x, z, color]) =>
    put(dish, lathe([[0, 0], [0.38, 0], [0.42, 0.14], [0.34, 0.34], [0, 0.36]], 10), finish(color, 0.8), [x, 0.56, z]));
  const vase = group(table, [7, 0, -11]);
  put(vase, lathe([[0, 0], [0.55, 0], [0.85, 0.7], [1.05, 1.7], [0.8, 2.4], [0.35, 2.8], [0.33, 3.1], [0.45, 3.2]]), celadon);
  const bark = finish(0x4a3226, 0.9), petal = finish(0xf6c5cf, 0.7), random = seeded(12);
  for (const [x, y, z] of [[2.3, 6.2, 0.2], [-1.6, 6.8, -0.5], [0.8, 5.2, 0.9]]) {
    put(vase, tube([[0, 2.4, 0], [x * 0.35, y * 0.62, z * 0.2], [x, y, z]], 0.07), bark);
    for (let k = 0; k < 9; k++) {
      const t = 0.45 + random() * 0.55;
      put(vase, new THREE.SphereGeometry(0.17 + random() * 0.08, 10, 8), petal, [x * t * t + random() * 0.3 - 0.15, 2.4 + (y - 2.4) * t + 0.1, z * t + random() * 0.4 - 0.2]);
    }
  }
  const fan = new THREE.CircleGeometry(3.4, 40, Math.PI * 0.2, Math.PI * 0.6);
  put(table, fan, finish(0xffffff, 0.9, { side: THREE.DoubleSide, map: picture(512, 512, c => {
    c.fillStyle = "#f7f1de"; c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "#3c5148"; c.lineWidth = 7; c.beginPath(); c.moveTo(110, 170); c.quadraticCurveTo(210, 90, 290, 150); c.quadraticCurveTo(350, 80, 430, 160); c.stroke();
    c.strokeStyle = "#c9b98f"; c.lineWidth = 2;
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.2 + 0.03 * i); c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.cos(a) * 256, 256 - Math.sin(a) * 256); c.stroke(); }
    c.fillStyle = "#7d3f24"; c.beginPath(); c.arc(256, 256, 95, 0, 7); c.fill();
  }) }), [-9.6, 0.05, 7.4], { x: -Math.PI / 2, z: 0.35 });
  // A small box wrapped in a patchwork cloth
  draped(table, [-12.4, 0, -1.6], 4.8, 0.95, 1.15, false, madeOf(finish(0xffffff, 0.8, { map: picture(256, 256, c => {
    const random = seeded(5), tones = ["#b8405a", "#e6b45a", "#4d7f8c", "#efe3cc", "#6f8f58", "#7a4f86"];
    for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256;) { const w = 32 + Math.floor(random() * 3) * 24; c.fillStyle = tones[Math.floor(random() * 6)]; c.fillRect(x, y, w, 64); c.strokeStyle = "#fff6"; c.lineWidth = 2; c.strokeRect(x, y, w, 64); x += w; }
  }) }), "cloth", { fine: 1.8, depth: 0.7 }), 0.35);

  // The hall: a raised wooden floor, pillars, and paper doors behind
  const pine = matte(0xffffff, { map: planks(["#b98652", "#ad7a47", "#c4925d", "#a87443"], "#5f3c1e", 14, 2, 3, 6) });
  put(room, new THREE.PlaneGeometry(half * 2, half * 2), pine, [0, -floor, 0], { x: -Math.PI / 2 });
  put(room, box(half * 2 + 2, 6, half * 2 + 2), matte(0x8a5b33), [0, -floor - 3.1, 0]);
  const post = matte(0x7a4b2a), beam = matte(0x6b3f22);
  for (const x of [-half, -15.5, 15.5, half]) for (const z of [-half, half]) {
    put(room, rod(1.9, 54, 1.9, 18), post, [x, 20, z]);
    shade(room, x, -floor + 0.1, z, 12, 12, 0.5);
  }
  for (const z of [-half, half]) put(room, box(half * 2 + 6, 4, 3), beam, [0, 45, z]);
  const lattice = picture(256, 512, c => {
    c.fillStyle = "#fbf3dc"; c.fillRect(0, 0, 256, 512);
    c.strokeStyle = "#7a4b2a"; c.lineWidth = 6;
    for (let x = 0; x <= 256; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 360); c.stroke(); }
    for (let y = 0; y <= 360; y += 36) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); }
    c.fillStyle = "#8a5a34"; c.fillRect(0, 360, 256, 152);
    c.strokeStyle = "#5f3a1e"; c.lineWidth = 8; c.strokeRect(5, 5, 246, 502); c.strokeRect(26, 385, 204, 104);
  });
  const door = matte(0xffffff, { map: lattice, emissive: 0xffffff, emissiveMap: lattice, emissiveIntensity: 0.3 });
  // Doors stand on both sides and behind the player; the front stays open.
  for (const side of [1, 2, 3]) {
    const wall = onWall(room, side, half, -floor);
    put(wall, box(half * 2, 11, 1), matte(0xf2e8cf), [0, 46.5, -0.6]);
    put(wall, box(half * 2, 3, 2), beam, [0, 41, 0]);
    for (let i = 0; i < 6; i++) if (side === 2 || i !== 1) put(wall, box(15, 39, 0.8), door, [-38 + i * 15.2, 19.8, 0]);
  }
  // Folded doors at the edges of the open front
  for (const x of [-40, 40]) put(room, box(11, 39, 0.8), door, [x, 12.4, -half + 6], { y: x > 0 ? -0.9 : 0.9 });
  const cushion = (x: number, z: number, color: number, trim: number) => {
    shade(room, x, -floor + 0.1, z, 24, 22, 0.5);
    put(room, slab(16, 15, 1.7, 2.6, 0.7), matte(color), [x, -floor + 1.75, z]);
    put(room, slab(9, 8.4, 0.3, 1.6, 0.1), matte(trim), [x, -floor + 1.95, z]);
  };
  cushion(0, -23, 0x36607a, 0xe9dcc0);
  cushion(0, 23, 0x9c3f3a, 0xe9dcc0);
  shade(room, 0, -floor + 0.1, 0, 58, 44, 0.6);
  // A chest with a white moon jar
  const chest = group(room, [35, -floor, -24], -0.5);
  shade(chest, 0, 0.12, 0, 26, 18, 0.55);
  put(chest, box(17, 11, 8), matte(0x5d311b), [0, 6.4, 0]);
  for (const y of [3.8, 8.8]) { put(chest, box(16, 4.4, 0.3), matte(0x7b4526), [0, y, 4]); put(chest, rod(0.8, 0.3, 0.8, 18), matte(0xd2a44c), [0, y, 4.3], { x: Math.PI / 2 }); }
  put(chest, lathe([[0, 0], [2, 0], [4, 3], [4.1, 4.6], [2.4, 7.6], [2.3, 8.2], [0, 8]], 36), matte(0xfbf8ee), [0, 12, 0]);

  // The garden
  const down = -floor - 6;
  const lawn = matte(0xffffff, { map: planks(["#8fae62", "#88a75c", "#97b56a", "#82a158"], "#8fae62", 24, 24, 5, 9) });
  put(room, new THREE.PlaneGeometry(420, 420), lawn, [0, down, 0], { x: -Math.PI / 2 });
  const stone = matte(0xb9b6a8), needle = matte(0x4c7a48), trunk = matte(0x6a4a33), blossom = matte(0xf3b7c4);
  put(room, box(34, 3.4, 9), stone, [0, down + 1.7, -half - 6]);
  for (let i = 0; i < 7; i++) put(room, rod(5.4, 0.9, 5, 9), stone, [Math.sin(i * 1.1) * 7, down + 0.5, -half - 18 - i * 12], { y: i });
  for (const z of [-120]) {
    put(room, box(260, 17, 4), matte(0xd9c9a6), [0, down + 8.5, z]);
    for (let y = 2; y < 16; y += 4.4) put(room, box(260, 1.2, 4.4), stone, [0, down + y, z]);
    put(room, box(262, 2.4, 9), matte(0x4c5257), [0, down + 18, z]);
  }
  const water = put(room, new THREE.CircleGeometry(15, 40).scale(1.5, 1, 1), shine(0x9fc9d6, 0.95), [36, down + 0.2, -78], { x: -Math.PI / 2 });
  water.renderOrder = 1;
  for (let i = 0; i < 15; i++) put(room, new THREE.DodecahedronGeometry(2.6 + i % 3), stone, [36 + Math.cos(i * 0.42) * 23, down + 1, -78 + Math.sin(i * 0.42) * 16], { y: i, x: i });
  for (const [x, z, size, flower] of [[-38, -74, 1.2, 0], [-68, -98, 1.5, 0], [74, -102, 1.4, 1], [10, -108, 1, 1], [-96, -40, 1.5, 1], [98, -30, 1.5, 0]]) {
    const tree = group(room, [x, down, z]);
    shade(tree, 0, 0.15, 0, 44 * size, 34 * size, 0.4);
    put(tree, tube([[0, 0, 0], [2 * size, 10 * size, 0], [-1 * size, 19 * size, 1], [2 * size, 28 * size, 0]], 1.3 * size), trunk);
    for (let k = 0; k < 9; k++) put(tree, new THREE.SphereGeometry(1, 14, 10).scale(8.5 * size, 3.4 * size, 7.5 * size), flower ? blossom : needle,
      [Math.cos(k * 2.4) * 8 * size * (k % 3 + 1) / 3, (17 + k * 1.9) * size, Math.sin(k * 2.4) * 7 * size * (k % 3 + 1) / 3]);
  }
  room.background = new THREE.Color(0xd6eaf2).multiplyScalar(1.1);
  room.fog = new THREE.Fog(0xe2ecdf, 90, 330);
  room.add(new THREE.HemisphereLight(0xf4f8ff, 0xb39b72, 2.5));
  const sun = new THREE.DirectionalLight(0xffefcf, 1.7);
  sun.position.set(-30, 46, -50);
  room.add(sun);
  return { table, room, light: { exposure: 1, lamp: { color: 0xfff0d4, intensity: 3400, at: [-9, 24, -8], angle: 0.62 }, sky: 0xf6faff, ground: 0xa88e68, ambient: 1.4, rim: 0xd8ecff, rimStrength: 0.6, mirror: 0.35, size: 1.6, cookie: "maple" }, walls: { half: 46, high: 40 },
    sky: { name: "morning", strength: 0.95 },
    air: { drift: { look: "petal", count: 42, color: 0xf6bccb, size: 0.34, strength: 0.9 }, steam: [[-7.5, 0.9, -7.2], [9.6, 0.7, 5.6]] },
    beams: { strength: 0.0003, rays: 0.85 },
    grade: { shadows: 0xf4fbff, lights: 0xfffcf2, contrast: 0.15, saturation: 1.06, vignette: 0.13 },
  };
}
