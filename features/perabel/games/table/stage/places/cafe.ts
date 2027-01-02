import * as THREE from "three";
import { madeOf } from "@/features/perabel/games/table/stage/effects/materials";
import { caustic } from "@/features/perabel/games/table/stage/effects/caustics";
import { chair, cup, draped, glowLight, onWall, plant, roundTable, shade, shell, type Setting } from "@/features/perabel/games/table/stage/places/kit";
import { box, finish, group, lathe, matte, put, rod, shine, tube } from "@/features/perabel/games/table/stage/shapes";
import { grain, picture, planks } from "@/features/perabel/games/table/stage/textures";

/** A bright corner café in the afternoon. */
export function cafe(): Setting {
  const table = new THREE.Group(), room = new THREE.Scene(), floor = 16, half = 64;
  const oak = madeOf(finish(0xffffff, 0.68, { map: grain("#c39a6b", "#7f5530", 1, 21, 200), clearcoat: 0.1, clearcoatRoughness: 0.6 }), "wood", { mirror: 0.32 });
  put(table, lathe([[0, -0.9], [13.3, -0.9], [13.7, -0.7], [13.8, -0.4], [13.7, -0.12], [13.45, 0], [0, 0]], 96), finish(0x7b5130, 0.5));
  const top = put(table, new THREE.CircleGeometry(13.46, 96), oak, [0, 0.004, 0], { x: -Math.PI / 2 });
  top.castShadow = false;

  // Two coffees, a slice of cake, sugar and a small vase
  const china = finish(0xf7f1e6, 0.25, { clearcoat: 0.6 }), coffee = finish(0x5a2f17, 0.25), steel = finish(0xd9d9d6, 0.25, { metalness: 0.9 });
  const saucer = lathe([[0, 0], [0.8, 0], [1.45, 0.2], [1.5, 0.28], [1.4, 0.27], [0.8, 0.1], [0, 0.1]]);
  const latte = finish(0xffffff, 0.3, { map: picture(256, 256, c => {
    c.fillStyle = "#a8683a"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#f6e3c6";
    // Milk poured in the shape of a leaf
    for (let k = 0; k < 5; k++) {
      c.beginPath(); c.ellipse(128, 78 + k * 27, 74 - k * 11, 17, 0, 0, Math.PI); c.ellipse(128, 78 + k * 27, 62 - k * 10, 5, 0, Math.PI, 0, true); c.fill();
    }
    c.beginPath(); c.arc(128, 62, 15, 0, 7); c.fill();
  }) });
  for (const [x, z, turn] of [[-8.7, -6.8, 0.5], [8.9, 5.6, 2.6]]) {
    const set = group(table, [x, 0, z], turn);
    put(set, saucer, china);
    cup(set, [0, 0.1, 0], 0.95, 1.05, china, x < 0 ? latte : coffee);
    put(set, new THREE.TorusGeometry(0.34, 0.09, 10, 24), china, [1.12, 0.68, 0]);
    put(set, rod(0.045, 1.7, 0.045, 8), steel, [0.2, 0.32, 1.12], { z: Math.PI / 2, y: 0.3 });
  }
  const plate = group(table, [8.6, 0, -6.6], -0.5);
  put(plate, lathe([[0, 0], [1.1, 0], [1.75, 0.2], [1.8, 0.27], [1.7, 0.26], [1.1, 0.1], [0, 0.1]]), china);
  const wedge = new THREE.Shape([[0, 1.25], [0.62, -0.85], [-0.62, -0.85]].map(([x, y]) => new THREE.Vector2(x, y)));
  const layer = (deep: number) => new THREE.ExtrudeGeometry(wedge, { depth: deep, bevelEnabled: false }).rotateX(-Math.PI / 2);
  [[0.34, 0xc98b4e], [0.14, 0xfff4df], [0.34, 0xc98b4e], [0.2, 0xfff4df]].reduce((y, [deep, color]) => {
    put(plate, layer(deep), finish(color, 0.8), [-0.2, y, 0]);
    return y + deep;
  }, 0.12);
  put(plate, new THREE.SphereGeometry(0.24, 16, 12), finish(0xb3202a, 0.35), [-0.2, 1.3, 0.35]);
  put(plate, box(0.12, 0.05, 2), steel, [1, 0.24, 0.1], { y: 0.12 });
  const vase = group(table, [-5.6, 0, -11]);
  put(vase, lathe([[0, 0], [0.5, 0], [0.68, 0.5], [0.4, 1.2], [0.3, 1.5], [0.38, 1.65]]), finish(0x9db8ac, 0.35, { side: THREE.DoubleSide }));
  const stem = finish(0x5d7d4a, 0.8);
  [[0.5, 2.9, 0.1, 0xf4c95d], [-0.45, 3.2, -0.2, 0xfff6e2], [0.05, 2.6, 0.5, 0xe88a6a]].forEach(([x, y, z, color]) => {
    put(vase, tube([[0, 1.2, 0], [x * 0.4, y * 0.7, z * 0.4], [x, y, z]], 0.045), stem);
    for (let k = 0; k < 7; k++) put(vase, new THREE.SphereGeometry(0.17, 10, 8), finish(color, 0.7), [x + Math.cos(k * 0.9) * 0.23, y, z + Math.sin(k * 0.9) * 0.23]);
    put(vase, new THREE.SphereGeometry(0.15, 10, 8), finish(0x8d5a21, 0.8), [x, y + 0.1, z]);
  });
  const paper = finish(0xf1e6d2, 0.9);
  // One thing, so that its stripe does not stay behind when a game needs the room
  const menu = group(table, [-9.4, 0.02, 5.4], 0.35);
  put(menu, box(3, 0.03, 4), paper);
  put(menu, box(2.6, 0.02, 0.5), finish(0x9a5a35, 0.9), [0.2, 0.025, -0.99]);
  // A glass of water that throws the sun on the table, and a bowl of bread under a linen cloth
  const lamp: [number, number, number] = [-11, 24, -5], glass = madeOf(finish(0xf2faf8, 0.04, { transparent: true, opacity: 0.3, clearcoat: 1 }), "glaze", { clear: true });
  cup(table, [-11.2, 0, -3.4], 0.62, 1.7, glass, glass, 0.82, 0.8);
  caustic(table, [-11.2, 0, -3.4], 0.6, 1.4, [-19, 13, -9], 0xffe9c4);
  draped(table, [10.8, 0, -2.2], 4.2, 1.15, 1.1, true, madeOf(finish(0xffffff, 0.92, { map: picture(256, 256, c => {
    c.fillStyle = "#f4ecdb"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#c4674c99"; for (const at of [22, 40, 216, 234]) { c.fillRect(at - 4, 0, 8, 256); c.fillRect(0, at - 4, 256, 8); }
  }) }), "cloth", { fine: 1.6 }), 0.5);

  // The room
  const boards = matte(0xffffff, { map: planks(["#c9a274", "#bf9567", "#d2ad80", "#b98c5d"], "#8a6239", 16, 3, 4) });
  shell(room, half, floor, 62, boards, matte(0xf0e3cd));
  const sage = matte(0x7f9a86), white = matte(0xf8f0e2), walnut = matte(0x6d4528), black = matte(0x33291f), green = matte(0x4f7f4b), clay = matte(0xc47a52);
  const view = shine(0xffffff, 1.6);
  view.userData.window = true;
  view.map = picture(512, 512, c => {
    const sky = c.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, "#cfe6f5"); sky.addColorStop(0.5, "#fdf3dc"); sky.addColorStop(1, "#d9cfae");
    c.fillStyle = sky; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = ["#9dbb7d99", "#7fa56a99", "#c0cf8f99"][i % 3];
      c.beginPath(); c.arc((i * 137) % 512, 250 + (i * 71) % 170, 18 + (i * 13) % 34, 0, 7); c.fill();
    }
  });
  for (let side = 0; side < 4; side++) {
    const wall = onWall(room, side, half - 0.2, -floor);
    put(wall, box(half * 2, 17, 1), sage, [0, 8.5, 0]);
    put(wall, box(half * 2, 1, 1.6), white, [0, 17.4, 0]);
    if (side === 3) continue;
    for (const x of [-40, 0, 40]) {
      put(wall, box(31, 34, 1), white, [x, 36, 0.2]);
      put(wall, new THREE.PlaneGeometry(28, 31), view, [x, 36, 0.8]);
      put(wall, box(0.8, 31, 0.6), white, [x, 36, 1]);
      put(wall, box(28, 0.8, 0.6), white, [x, 42, 1]);
    }
    // Light from the windows on the floor
    if (side < 2) for (const x of [-40, 0, 40]) {
      const patch = put(wall, new THREE.PlaneGeometry(25, 30), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.32, depthWrite: false }), [x + 7, 0.2, 25], { x: -Math.PI / 2 });
      patch.renderOrder = 2;
    }
  }
  // Counter, shelves and coffee machine on the right
  const bar = onWall(room, 3, half, -floor);
  shade(bar, 0, 0.1, 17, 96, 24, 0.6);
  put(bar, box(80, 21, 9), sage, [0, 10.5, 15]);
  put(bar, box(83, 1.4, 11), walnut, [0, 21.6, 15]);
  put(bar, box(15, 9, 7), matte(0xd6d3cb), [-14, 27, 14]);
  put(bar, box(16, 1.4, 8), black, [-14, 32, 14]);
  for (const y of [32, 43]) {
    put(bar, box(70, 1, 5), walnut, [0, y, 3]);
    for (let i = 0; i < 17; i++) put(bar, rod(1, 2.6, 1.3, 14), [white, clay, sage][i % 3], [-32 + i * 4, y + 1.8, 3]);
  }
  for (const x of [8, 18]) {
    put(bar, lathe([[0, 0], [4, 0], [4.2, 5], [2.6, 7.4], [0, 8]], 28), matte(0xe9eeea, { transparent: true, opacity: 0.45 }), [x, 22.3, 15]);
    for (let k = 0; k < 5; k++) put(bar, new THREE.SphereGeometry(1.1, 12, 10), matte(0xc98645), [x + Math.cos(k * 1.26) * 2, 23.4, 15 + Math.sin(k * 1.26) * 2]);
  }
  for (const [x, z] of [[-27, -34], [21, -40], [-42, 4], [30, 30], [-30, 36]]) {
    const other = roundTable(room, [x, -floor, z], 9, 15.4, walnut, black);
    put(other, rod(1.1, 1.5, 1.2, 16), white, [2.6, 16.2, 1]);
    put(other, rod(1.9, 0.25, 1.9, 20), white, [2.6, 15.5, 1]);
    chair(room, [x, -floor, z - 13], 0, black, clay);
    chair(room, [x + 13, -floor, z + 1], -Math.PI / 2, black, sage);
  }
  chair(room, [0, -floor, -19], 0, walnut, clay);
  chair(room, [-20, -floor, 2], Math.PI / 2, walnut, sage);
  chair(room, [20, -floor, 1], -Math.PI / 2, walnut, sage);
  shade(room, 0, -floor + 0.1, 0, 44, 44, 0.55);
  for (const [x, z, size] of [[-52, -52, 8], [50, -54, 7], [2, -56, 5], [-54, 30, 7]]) plant(room, [x, -floor, z], size, clay, green, x + 99);
  for (const [x, z] of [[-27, -34], [21, -40], [-42, 4]]) {
    put(room, rod(0.12, 20, 0.12, 6), black, [x, 38, z]);
    put(room, lathe([[0.4, 5], [1.2, 4.6], [5, 0], [4.8, 0], [1, 4.3]], 32), matte(0xe9b872, { side: THREE.DoubleSide, emissive: 0x7a4a18 }), [x, 24, z]);
    put(room, new THREE.SphereGeometry(1.4, 16, 12), shine(0xffdf9c, 3), [x, 25, z]);
  }
  room.add(new THREE.HemisphereLight(0xfff6e6, 0xb58c5e, 2.6));
  const sun = new THREE.DirectionalLight(0xffe7bd, 1.5);
  sun.position.set(-30, 40, -20);
  room.add(sun);
  glowLight(room, 0xffcf8a, 260, [40, 26, 0]);
  room.fog = new THREE.Fog(0xf3e6cf, 60, 190);
  return { table, room, light: { exposure: 1.02, lamp: { color: 0xffedcf, intensity: 3300, at: lamp, angle: 0.62 }, sky: 0xfff5e4, ground: 0xb08a62, ambient: 1.35, rim: 0xcfe2ff, rimStrength: 0.5, mirror: 0.35, size: 1.5, cookie: "window" }, walls: { half: 64, high: 46 },
    sky: { name: "noon", strength: 1 },
    air: { drift: { look: "dust", count: 150, color: 0xffe9bd, size: 0.1, strength: 0.5 }, steam: [[-8.7, 1, -6.8], [8.9, 1, 5.6]] },
    beams: { strength: 0.0003, rays: 0.8 },
    grade: { shadows: 0xf6f8ff, lights: 0xfffbf0, contrast: 0.16, saturation: 1.07, vignette: 0.16 },
  };
}
