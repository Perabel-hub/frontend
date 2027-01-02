import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { BACK, seatAt, SIDE, type Neon } from "@/features/perabel/solo/blocks/arcade/hall/neon";
import type { Swing } from "@/features/perabel/solo/blocks/arcade/life/swings";
import { NEON } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

/** Posters of games that never were, in large dots */
function poster(kind: number) {
  return picture(256, 360, c => {
    const random = seeded(90 + kind), dot = 8, sky = c.createLinearGradient(0, 0, 0, 360), tones = [["#28115e", "#ff6a8b"], ["#06263f", "#35c9b0"], ["#3a0f3a", "#ffb347"], ["#10142f", "#6a7bff"]][kind % 4];
    sky.addColorStop(0, tones[0]); sky.addColorStop(1, tones[1]); c.fillStyle = sky; c.fillRect(0, 0, 256, 360);
    const px = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x * dot, y * dot, w * dot, h * dot); };
    for (let i = 0; i < 40; i++) px(Math.floor(random() * 32), Math.floor(random() * 22), 1, 1, "#ffffff55");
    if (kind % 4 === 0) { for (let i = 0; i < 7; i++) px(16 - (7 - i), 14 + i, (7 - i) * 2, 1, "#ffe08a"); for (let i = 0; i < 9; i++) px(0, 26 + i * 2, 32, 1, "#1b0a3c"); px(13, 30, 6, 3, "#35e6ff"); px(14, 28, 4, 2, "#dffaff"); }
    else if (kind % 4 === 1) { for (let i = 0; i < 6; i++) px(3 + i * 5, 30 - i * 2, 4, 2, "#0b3b3a"); px(14, 15, 5, 5, "#ffd23f"); px(13, 20, 7, 5, "#ff5f5f"); px(15, 16, 1, 1, "#111"); px(13, 25, 2, 3, "#2b3fc2"); px(18, 25, 2, 3, "#2b3fc2"); }
    else if (kind % 4 === 2) { for (let j = 0; j < 9; j++) for (let i = 0; i < 9 - Math.abs(4 - j) * 1.6; i++) px(8 + Math.abs(4 - j) + i * 1.7, 12 + j * 2, 1.4, 1.6, NEON[(i + j) % 5]); }
    else { px(10, 20, 12, 8, "#c9d4ff"); px(12, 14, 8, 6, "#8d9bff"); px(13, 16, 2, 2, "#ffd23f"); px(17, 16, 2, 2, "#ffd23f"); px(8, 22, 2, 5, "#8d9bff"); px(22, 22, 2, 5, "#8d9bff"); px(12, 28, 3, 4, "#5866c0"); px(17, 28, 3, 4, "#5866c0"); }
    c.font = "900 38px Arial, sans-serif"; c.textAlign = "center"; c.lineWidth = 9; c.lineJoin = "round"; c.strokeStyle = "#0b0620"; const name = ["SUNSET GP", "FROG KNIGHT", "GEM FALL", "ROBO MITTS"][kind % 4]; c.strokeText(name, 128, 62, 232); c.fillStyle = "#fff3c4"; c.fillText(name, 128, 62, 232);
    c.font = "700 15px Arial, sans-serif"; c.fillStyle = "#ffffffcc"; c.fillText("PERABEL GAMES · INSERT COIN", 128, 346);
  });
}

/** What makes a room out of walls: pipes, a duct with vents, cables that hang and can swing, posters in frames, sockets, and a machine with cold drinks. */
export function fitHall(hall: THREE.Group, stuff: Stuff, neon: Neon, detailed: boolean, { high, front, low, vending }: { high: number; front: number; low: THREE.Material; vending: number }): Swing[] {
  const steel = stuff("brushed", 0x565c78, .42, { metalness: detailed ? .75 : 0 }), pipe = stuff("metal", 0x6b3f8c, .5, { metalness: detailed ? .5 : 0 }), rubber = stuff("plastic", 0x0b0a14, .6), frame = stuff("plastic", 0x12101f, .35), swings: Swing[] = [], long = front - BACK, middle = (front + BACK) / 2;
  for (const side of [-1, 1]) {
    put(hall, rod(4.2, long, 4.2, 28).rotateX(Math.PI / 2), steel, [side * 62, high - 9, middle]);
    for (let z = BACK + 14; z < front; z += 22) { put(hall, rod(4.5, 1, 4.5, 28).rotateX(Math.PI / 2), low, [side * 62, high - 9, z]); put(hall, rod(.3, 6, .3, 8), low, [side * 62, high - 2.6, z]); }
    for (let z = BACK + 36; z < front - 20; z += 60) { const vent = group(hall, [side * 62 - side * 3.6, high - 11.6, z]); put(vent, box(1, 5, 11), low); for (let k = 0; k < 5; k++) put(vent, box(1.3, .4, 10), steel, [0, -2 + k, 0], { z: side * .5 }); }
    for (const [k, r] of [1.1, .8, .8].entries()) put(hall, rod(r, long, r, 14).rotateX(Math.PI / 2), k ? steel : pipe, [side * (SIDE - 4 - k * 2.6), high - 14 - k * .4, middle]);
    // Loose cables hang from beam to beam, each on a hinge of its own.
    for (let i = 0; i < 4; i++) {
      const z = BACK + 24 + i * 40, deep = 9 + i % 3 * 4, hinge = group(hall, [side * (26 + i % 2 * 13), high - 3, z + 20]), points: Place3[] = Array.from({ length: 9 }, (_, k) => { const t = k / 4 - 1; return [0, -deep * (1 - t * t), t * 20]; });
      hinge.userData.moves = true;
      put(hinge, tube(points, .34), rubber).castShadow = false; put(hinge, tube(points.map(([, y, zz]): Place3 => [.5, y * .86, zz]), .22), pipe).castShadow = false;
      swings.push({ object: hinge, axis: "z", often: .62 + .07 * i, rub: .9, give: .09, most: .2, late: .16 + i * .05 });
    }
  }
  const spots: [Place3, number, number][] = [[[SIDE - .5, 71, -104], -1, 0], [[SIDE - .5, 71, -6], -1, 1], [[SIDE - .5, 71, 26], -1, 2], [[.5 - SIDE, 71, -106], 1, 3], [[.5 - SIDE, 71, -8], 1, 2], [[.5 - SIDE, 71, 24], 1, 0]];
  for (const [at, side, kind] of spots) {
    const board = group(hall, at, side * Math.PI / 2);
    put(board, box(19, 26, .8), frame); put(board, new THREE.PlaneGeometry(17, 24), stuff("paper", 0xffffff, .35, { map: poster(kind), emissive: 0xffffff, emissiveMap: poster(kind), emissiveIntensity: .32 }), [0, 0, .45]);
    for (const x of [-8.8, 8.8]) for (const y of [-12.2, 12.2]) put(board, rod(.35, .3, .35, 10).rotateX(Math.PI / 2), steel, [x, y, .5]);
    put(board, rod(.9, 8, .9, 16).rotateZ(Math.PI / 2), low, [0, 15, 3.4]); put(board, rod(.25, 3.4, .25, 8).rotateX(Math.PI / 2), low, [0, 15, 1.7]);
  }
  // Sockets on the floor behind the machines
  for (const seat of [1, 4, 5, 8, 13, 15]) { const { x, z, turn } = seatAt(seat), strip = group(hall, [x, 0, z], turn); const bar = group(strip, [14, .5, -8], .2); put(bar, box(2, 1, 9), stuff("plastic", 0xd8d2c4, .5)); for (let k = 0; k < 4; k++) { put(bar, box(1.1, .2, 1.1), low, [0, .55, -3.2 + k * 1.9]); if (k < 3) put(bar, box(.9, 1.1, 1), rubber, [0, 1, -3.2 + k * 1.9]); } put(bar, box(.6, .25, .5), neon.own(new THREE.MeshBasicMaterial({ color: 0xff4030 }), 1), [0, .6, 3.9]); put(strip, tube([[14, .4, -3.4], [14.6, .3, 2], [11, .3, 3], [9, .3, -8]], .26), rubber); }

  // Cold drinks behind a lit window
  const { x, z, turn } = seatAt(vending), shop = group(hall, [x - 2 * Math.sign(x), 0, z], turn), shell = stuff("plastic", 0xc9265a, .3, {}, { fine: .5 }), lamp = neon.own(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe8f4ff).multiplyScalar(1.15) }), 1.2), random = seeded(8);
  shade(shop, 0, .15, 0, 42, 40, .85);
  put(shop, slab(27, 22, 66, 1.2, .5), shell, [0, 66, 0]); put(shop, box(25, 1.6, 20), low, [0, .8, .4]);
  put(shop, box(18, 37, 1), low, [-3, 42, 11]); put(shop, box(16.8, 35.6, .4), stuff("plain", 0xdfe9ff, .6, { emissive: 0xbcd4ff, emissiveIntensity: .55 }), [-3, 42, 11.2]);
  for (let j = 0; j < 4; j++) {
    put(shop, box(16.8, .4, 3), steel, [-3, 26.4 + j * 8.6, 12.4]);
    for (let i = 0; i < 6; i++) {
      const tone = NEON[Math.floor(random() * 5)], can = stuff("metal", Number(tone.replace("#", "0x")), .3, { metalness: detailed ? .55 : 0 }), cx = -9.8 + i * 2.72;
      put(shop, rod(.98, 4.4, .98, 20), can, [cx, 29 + j * 8.6, 12.6]); put(shop, rod(.98, .35, .8, 20), steel, [cx, 31.4 + j * 8.6, 12.6]); put(shop, rod(1, .7, 1, 20), stuff("paper", 0xffffff, .5), [cx, 29.6 + j * 8.6, 12.6]);
      put(shop, box(1.3, .5, .3), lamp, [cx, 25.7 + j * 8.6, 14]);
    }
  }
  put(shop, box(16.8, 35.6, .1), new THREE.MeshStandardMaterial({ color: 0xbfe4ff, transparent: true, opacity: .1, roughness: .06, depthWrite: false }), [-3, 42, 14.3]).castShadow = false;
  put(shop, slab(5.4, 12, .8, .4, .15).rotateX(Math.PI / 2), steel, [9.6, 46, 11.9]); put(shop, box(.5, 2.4, .3), low, [9.6, 49.4, 12.1]); put(shop, box(3.6, 1.7, .3), lamp, [9.6, 44.4, 12.1]); for (let k = 0; k < 6; k++) put(shop, rod(.42, .3, .42, 14).rotateX(Math.PI / 2), low, [8.5 + k % 2 * 2.1, 41.8 - Math.floor(k / 2) * 1.3, 12.1]);
  put(shop, box(19, 6.4, 1.2), low, [-2, 13, 10.9]); put(shop, box(17.6, 5, .3), rubber, [-2, 13, 11.7], { x: -.12 });
  const plate = new THREE.MeshBasicMaterial({ map: picture(512, 128, c => { const g = c.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, "#ffd23f"); g.addColorStop(1, "#ff7ab8"); c.fillStyle = g; c.fillRect(0, 0, 512, 128); c.font = "italic 900 82px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#3a0d4a"; c.fillText("PERA COLA", 256, 68, 480); }) });
  plate.color.setScalar(1.2);
  put(shop, new THREE.PlaneGeometry(25, 5), neon.own(plate, 1.1), [0, 62.4, 11.2]);
  return swings;
}
