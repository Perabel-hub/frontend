import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { caustic } from "@/features/perabel/games/table/stage/effects/caustics";
import { cup, glowLight, onWall, roundTable, shade, shell, type Setting } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, matte, put, rod, shine, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, planks, seeded } from "@/features/perabel/games/table/stage/textures";

/** A small Korean pub at night, with rice wine in a brass-coloured kettle and paper lanterns. */
export function tavern(): Setting {
  const table = new THREE.Group(), room = new THREE.Scene(), floor = 16, half = 58;
  put(table, slab(42, 25, 1.7, 1.2, 0.25), madeOf(finish(0xffffff, 0.66, { map: grain("#5e3d25", "#20110a", 1, 31, 300), clearcoat: 0.15, clearcoatRoughness: 0.5 }), "wood", { mirror: 0.4, depth: 1.2 }));
  for (const z of [-4.6, 4.6]) put(table, box(41.6, 0.012, 0.09), finish(0x1b0c05, 0.9), [0, 0.004, z]);

  // Kettle and bowls
  const alloy = finish(0xe0b04c, 0.32, { metalness: 0.85, side: THREE.DoubleSide }), milk = finish(0xf4ecd8, 0.45), dark = finish(0x2a1a12, 0.5);
  const kettle = group(table, [-9.2, 0, -7.4], 0.55);
  put(kettle, lathe([[0, 0], [1.5, 0], [2.05, 0.5], [2.2, 1.2], [1.9, 2], [1.2, 2.45], [1.1, 2.5]]), alloy);
  put(kettle, lathe([[1.2, 2.45], [1.1, 2.62], [0.4, 2.85], [0, 2.9]]), alloy);
  put(kettle, new THREE.SphereGeometry(0.22, 16, 12), dark, [0, 3.05, 0]);
  put(kettle, tube([[1.9, 1, 0], [2.7, 1.4, 0], [3.1, 2.3, 0], [3.6, 2.7, 0]], 0.26), alloy);
  put(kettle, tube([[-1.5, 2.2, 0], [-1.5, 3.9, 0], [0, 4.6, 0], [1.5, 3.9, 0], [1.5, 2.2, 0]], 0.13), alloy);
  for (const [x, z] of [[-5.6, -10.6], [9.6, 5.2]]) cup(table, [x, 0, z], 1.25, 0.95, alloy, milk, 0.55, 0.7);
  // Green bottle and two small glasses
  const green = madeOf(finish(0x2f8f55, 0.12, { transparent: true, opacity: 0.82, clearcoat: 1 }), "glaze", { clear: true }), glass = madeOf(finish(0xeaf4f0, 0.06, { transparent: true, opacity: 0.35, clearcoat: 1 }), "glaze", { clear: true });
  const bottle = group(table, [11, 0, -8.6]);
  put(bottle, lathe([[0, 0], [0.66, 0], [0.7, 0.12], [0.7, 2.6], [0.55, 3.2], [0.3, 3.7], [0.28, 4.5], [0.33, 4.52], [0.33, 4.75], [0, 4.75]]), green);
  put(bottle, rod(0.715, 1.3), finish(0xf3ead2, 0.8), [0, 1.5, 0]);
  put(bottle, rod(0.722, 0.35), finish(0xb8372b, 0.8), [0, 1.55, 0]);
  for (const [x, z] of [[8.6, -10.4], [-9.8, 6.4]]) {
    cup(table, [x, 0, z], 0.52, 1.1, glass, glass, 0.75, 0.6);
    caustic(table, [x, 0, z], 0.45, 0.8, [-4, 16, 1], 0xffd9a8);
  }
  caustic(table, [11, 0, -8.6], 0.66, 2.6, [-4, 16, 1], 0x4fd08a, 0.7);
  // A green onion pancake, and spoons and chopsticks
  const dish = group(table, [7.8, 0, -6.6]);
  put(dish, lathe([[0, 0], [1.6, 0], [2.3, 0.2], [2.4, 0.3], [2.25, 0.29], [1.6, 0.1], [0, 0.1]]), finish(0x31353a, 0.45));
  put(dish, rod(1.85, 0.16, 1.8, 40), finish(0xffffff, 0.75, { map: picture(256, 256, c => {
    const random = seeded(17);
    c.fillStyle = "#e0a646"; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 150; i++) { c.fillStyle = ["#b06a2166", "#f3cf7e88", "#8b4c1755"][i % 3]; c.beginPath(); c.arc(random() * 256, random() * 256, 5 + random() * 13, 0, 7); c.fill(); }
    c.lineWidth = 9; c.lineCap = "round";
    for (let i = 0; i < 17; i++) { c.strokeStyle = i % 2 ? "#4d8a3a" : "#77a84c"; const y = 20 + i * 13.5; c.beginPath(); c.moveTo(30 + random() * 50, y); c.lineTo(170 + random() * 60, y + random() * 14 - 7); c.stroke(); }
    c.fillStyle = "#c93b25"; for (let i = 0; i < 12; i++) c.fillRect(40 + random() * 170, 40 + random() * 170, 13, 6);
  }) }), [0, 0.18, 0]);
  const steel = finish(0xcfcac0, 0.3, { metalness: 0.9 });
  for (const dx of [0, 0.3]) put(table, box(0.13, 0.1, 4.6), steel, [-8 + dx, 0.06, 5.4], { y: 0.1 });
  put(table, box(0.16, 0.07, 3.3), steel, [-7.2, 0.05, 5.9], { y: 0.1 });
  put(table, new THREE.SphereGeometry(0.5, 20, 12).scale(0.8, 0.2, 1.1), steel, [-7.4, 0.12, 3.9], { y: 0.1 });

  // The room
  shell(room, half, floor, 50, matte(0xffffff, { map: planks(["#4a3324", "#3f2a1d", "#543a29", "#45301f"], "#1d110a", 12, 3, 4, 8) }), matte(0xb08a5a));
  const timber = matte(0x3b2114), light = matte(0x7a4a28), paper = shine(0xff6a3a, 1.9), cream = shine(0xffc27a, 1.7), black = matte(0x1e120c);
  for (let side = 0; side < 4; side++) {
    const wall = onWall(room, side, half - 0.2, -floor);
    put(wall, box(half * 2, 18, 1), timber, [0, 9, 0]);
    for (let x = -half; x <= half; x += 29) put(wall, box(3, 50, 2.4), timber, [x, 25, 0]);
    put(wall, box(half * 2, 3, 2.4), timber, [0, 46, 0]);
    // The menu hangs on strips of paper
    if (side !== 0) ["막걸리", "파전", "두부김치", "도토리묵", "어묵탕"].forEach((name, i) => {
      const strip = matte(0xffffff, { map: picture(96, 320, c => {
        c.fillStyle = "#f3e2bd"; c.fillRect(0, 0, 96, 320);
        c.fillStyle = "#3a1c10"; c.font = '800 56px "Malgun Gothic", "Apple SD Gothic Neo", serif'; c.textAlign = "center";
        [...name].forEach((letter, k) => c.fillText(letter, 48, 76 + k * 66));
      }) });
      put(wall, new THREE.PlaneGeometry(4.6, 15.4), strip, [-24 + i * 12, 31, 1.6]);
    });
    for (const x of [-43, -14.5, 14.5, 43]) {
      put(wall, rod(0.1, 6, 0.1, 6), black, [x, 43, 8]);
      put(wall, new THREE.SphereGeometry(3.4, 24, 18).scale(1, 1.25, 1), side % 2 ? cream : paper, [x, 36, 8]);
      for (const y of [32, 40]) put(wall, rod(1.7, 0.9, 1.7, 20), black, [x, y, 8]);
    }
  }
  // Two windows on the evening street
  for (const side of [1, 3]) {
    const wall = onWall(room, side, half - 0.2, -floor), view = shine(0x6a4a5a, 0.6);
    view.userData.window = true;
    for (const x of [-36, 36]) {
      put(wall, box(16, 19, 1), timber, [x, 31, 0.6]);
      put(wall, new THREE.PlaneGeometry(14, 17), view, [x, 31, 1.2]);
      put(wall, box(0.7, 17, 0.6), timber, [x, 31, 1.4]);
      put(wall, box(14, 0.7, 0.6), timber, [x, 31, 1.4]);
    }
  }
  // The bar opposite, with its bottles and stools
  const bar = onWall(room, 0, half, -floor), random = seeded(41);
  shade(bar, 0, 0.1, 17, 104, 26, 0.8);
  put(bar, box(88, 21, 8), light, [0, 10.5, 15]);
  put(bar, box(92, 1.6, 11), matte(0x9a6236), [0, 21.8, 16]);
  for (const y of [24, 33]) {
    put(bar, box(84, 1, 5), light, [0, y, 3.4]);
    for (let i = 0; i < 34; i++) put(bar, lathe([[0, 0], [1, 0], [1, 4], [0.4, 5.4], [0.4, 7], [0, 7]], 12), matte([0x3a8a58, 0x7a4320, 0xe6dcc0, 0x2d5d74, 0x9a2f22][Math.floor(random() * 5)], { emissive: 0x1a0c04 }), [-40 + i * 2.42, y + 0.5, 3.6]);
  }
  for (let x = -36; x <= 36; x += 18) {
    shade(bar, x, 0.12, 27, 12, 12, 0.7);
    put(bar, rod(3.6, 1.6, 3.8, 24), matte(0x6d3b2a), [x, 14.6, 27]);
    put(bar, rod(0.6, 14, 0.6, 12), black, [x, 7, 27]);
    put(bar, rod(3, 0.6, 2.6, 20), black, [x, 0.3, 27]);
  }
  // Oil drum tables with stools around them
  for (const [x, z] of [[-36, -14], [37, -12], [-34, 28], [36, 30], [0, 40]]) {
    const other = roundTable(room, [x, -floor, z], 9, 15.6, matte(0xb9873f), black);
    put(other, rod(5.6, 14.6, 5.6, 28), matte(0x6f3526), [0, 7.4, 0]);
    for (const y of [4.6, 9.6]) put(other, new THREE.TorusGeometry(5.7, 0.28, 8, 32), black, [0, y, 0], { x: Math.PI / 2 });
    put(other, rod(1.2, 0.9, 1.4, 20), matte(0xe0b04c), [3, 16, 2]);
    put(other, lathe([[0, 0], [1.8, 0], [2.3, 1.2], [1.4, 2.6], [0, 3]], 24), matte(0xe0b04c), [-3, 15.6, -2]);
    for (let k = 0; k < 3; k++) {
      const angle = k * 2.1 + x, sx = Math.cos(angle) * 14, sz = Math.sin(angle) * 14;
      shade(other, sx, 0.12, sz, 12, 12, 0.7);
      put(other, rod(3.2, 9, 3.6, 22), light, [sx, 4.5, sz]);
      put(other, rod(3.7, 1, 3.7, 22), matte(0x6d3b2a), [sx, 9.5, sz]);
    }
  }
  // Benches at this table
  for (const z of [-21, 21]) {
    shade(room, 0, -floor + 0.12, z, 50, 18, 0.7);
    put(room, slab(38, 8, 1.4, 1), light, [0, -6, z]);
    for (const x of [-15, 15]) put(room, box(2, 9, 6.4), timber, [x, -11.5, z]);
    for (const x of [-9, 9]) put(room, slab(9, 7, 0.9, 1.6), matte(0x3c4a5e), [x, -5.2, z]);
  }
  shade(room, 0, -floor + 0.1, 0, 66, 46, 0.75);
  room.add(new THREE.HemisphereLight(0xffdcb8, 0x5a3a22, 1.5));
  glowLight(room, 0xffc080, 420, [0, 22, -34]);
  glowLight(room, 0xffb070, 280, [-42, 18, 6]);
  glowLight(room, 0xffb878, 280, [42, 18, 6]);
  room.fog = new THREE.Fog(0x2a140a, 45, 170);
  return { table, room, light: { exposure: 1.06, lamp: { color: 0xffd9a8, intensity: 1550, at: [-4, 16, 1], angle: 0.8 }, sky: 0xffd9b0, ground: 0x5a2f18, ambient: 1.05, rim: 0xffa070, rimStrength: 0.55, mirror: 0.5, size: 1.1, cookie: "lantern" }, walls: { half: 58, high: 34 },
    sky: { name: "dusk", strength: 1.3 },
    air: { drift: { look: "dust", count: 110, color: 0xffb870, size: 0.12, strength: 0.42 }, steam: [[-5.6, 0.7, -10.6], [9.6, 0.7, 5.2], [7.8, 0.3, -6.6]] },
    beams: { strength: 0.00045, rays: 0.35 },
    grade: { shadows: 0xeff2ff, lights: 0xfff4e2, contrast: 0.22, saturation: 1.08, vignette: 0.28 },
  };
}
