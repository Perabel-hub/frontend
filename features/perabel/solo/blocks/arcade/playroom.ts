import * as THREE from "three";
import { shade } from "@/features/perabel/games/table/stage/places/kit";
import { box, group, lathe, put, rod, slab, tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import { picture } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { body, dent, lump, stem } from "@/features/perabel/solo/blocks/arcade/models";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

type Room = { room: THREE.Group; stuff: Stuff; random: () => number; desk: number; back: number; tones: number[]; chrome: THREE.Material; black: THREE.Material; cream: THREE.Material; grey: THREE.Material };
const css = (color: number) => `#${color.toString(16).padStart(6, "0")}`;

/** Treasures of a childhood long ago: a radio with two cassettes, a robot of tin, a cube of colours, a joystick, floppy disks, records on the wall, small lights and photographs. */
export function playroom({ room, stuff, random, desk, back, tones, chrome, black, cream, grey }: Room) {
  // The radio on the shelf: two loudspeakers, a deck, a dial, knobs and a handle
  const radio = group(room, [-25.5, 7.6, back + 3.4], .12), silver = stuff("brushed", 0xa9afb8, .35, { metalness: .8 }, { fine: 1.2 }), cone = stuff("cloth", 0x23232b, .9, {}, { fine: 2 });
  put(radio, slab(13, 3.4, 7, .5, .2), silver, [0, 7, 0]); put(radio, box(12.2, 6.2, .1), black, [0, 3.5, 1.78]);
  for (const s of [-1, 1]) {
    put(radio, lathe([[0, 0], [.55, .1], [1.5, .62], [1.7, .62], [1.75, .3], [1.95, .3], [1.95, 0]], 44).rotateX(Math.PI / 2), cone, [s * 3.9, 2.75, 1.84]); put(radio, new THREE.TorusGeometry(1.95, .13, 12, 48), chrome, [s * 3.9, 2.75, 1.9]);
    put(radio, new THREE.SphereGeometry(.55, 24, 12, 0, 6.3, 0, 1.57).rotateX(Math.PI / 2), chrome, [s * 3.9, 2.75, 1.95]);
    put(radio, rod(.42, .5, .36, 20).rotateX(Math.PI / 2), chrome, [s * 5, 5.7, 2]);
  }
  put(radio, slab(3.3, 2.3, .3, .2, .08).rotateX(Math.PI / 2), grey, [0, 2.7, 2.1]); put(radio, box(2.5, 1.3, .1), stuff("glaze", 0x11151c, .1), [0, 2.8, 2.16]);
  for (const x of [-.62, .62]) put(radio, new THREE.TorusGeometry(.3, .1, 6, 6), cream, [x, 2.8, 2.24]);
  for (let i = 0; i < 6; i++) put(radio, box(.44, .3, .3), i === 5 ? stuff("plastic", tones[0], .4) : chrome, [-1.35 + i * .54, 1.05, 1.95]);
  const dial = picture(512, 96, c => { c.fillStyle = "#1a120a"; c.fillRect(0, 0, 512, 96); c.fillStyle = "#ffb45a"; c.font = "700 26px monospace"; ["88", "92", "96", "100", "104", "108"].forEach((text, i) => c.fillText(text, 20 + i * 82, 38)); for (let i = 0; i < 46; i++) c.fillRect(20 + i * 10.4, 54, 2, i % 5 ? 12 : 24); c.fillStyle = "#ff4030"; c.fillRect(300, 8, 5, 80); });
  put(radio, new THREE.PlaneGeometry(7.4, 1.25), stuff("plain", 0xffffff, .4, { map: dial, emissive: 0xffffff, emissiveMap: dial, emissiveIntensity: .7 }), [0, 5.6, 1.86]);
  put(radio, tube([[-5.6, 6.6, 0], [-5.4, 8.5, 0], [0, 8.8, 0], [5.4, 8.5, 0], [5.6, 6.6, 0]], .26), black); put(radio, tube([[5.2, 7, -1], [8, 12.4, -1.6]], .08), chrome);

  // A robot of painted tin, with a key in its back
  const red = stuff("metal", 0xc8403a, .4, { metalness: .55 }, { depth: 1.2 }), teal = stuff("metal", 0x3c9aa4, .4, { metalness: .55 }, { depth: 1.2 }), lit = stuff("glaze", 0xffd75a, .3, { emissive: 0xffb52a, emissiveIntensity: 1.6 });
  const tin = group(room, [-33.5, desk, -7.5], .55);
  shade(tin, 0, .05, 0, 9, 8, .7);
  put(tin, slab(4.2, 2.8, 4.6, .3, .12), red, [0, 7.3, 0]); put(tin, slab(3, 2.5, 2.4, .3, .12), teal, [0, 10.4, 0]); put(tin, rod(.5, .6, .5, 20), chrome, [0, 7.6, 0]);
  const face = picture(256, 256, c => { c.fillStyle = "#e9dfc4"; c.fillRect(0, 0, 256, 256); c.lineWidth = 8; c.strokeStyle = "#2a2422"; for (const [x, tone] of [[74, css(tones[1])], [182, css(tones[0])]] as const) { c.beginPath(); c.arc(x, 84, 42, 0, 7); c.fillStyle = "#fff"; c.fill(); c.stroke(); c.beginPath(); c.moveTo(x, 84); c.lineTo(x + 22, 60); c.stroke(); c.fillStyle = tone; c.beginPath(); c.arc(x, 84, 9, 0, 7); c.fill(); } for (let i = 0; i < 5; i++) { c.fillStyle = css(tones[i]); c.fillRect(34 + i * 40, 158, 28, 62); c.strokeRect(34 + i * 40, 158, 28, 62); } });
  put(tin, new THREE.PlaneGeometry(3.3, 3.3), stuff("paper", 0xffffff, .5, { map: face }), [0, 5.05, 1.44]);
  for (const s of [-1, 1]) {
    put(tin, rod(.42, .3, .42, 22).rotateX(Math.PI / 2), lit, [s * .72, 9.5, 1.3]); put(tin, new THREE.TorusGeometry(.46, .08, 8, 26), chrome, [s * .72, 9.5, 1.4]);
    put(tin, stem([[s * 2.1, 6.5, 0], [s * 3.1, 5.6, .5], [s * 3.1, 4.2, 1.6]], t => .38 * (1 + .18 * Math.abs(Math.sin(t * 24))), 50, 16), chrome); put(tin, new THREE.TorusGeometry(.5, .17, 10, 22, 4.4), red, [s * 3.1, 3.9, 2], { x: .8, z: 2 });
    put(tin, rod(.62, 2.3, .62, 18), teal, [s * 1.05, 1.6, 0]); put(tin, slab(1.7, 2.9, .8, .3, .1), red, [s * 1.05, .8, .4]); put(tin, rod(.3, .5, .3, 14).rotateZ(Math.PI / 2), chrome, [s * 1.7, 9.4, 0]);
  }
  put(tin, rod(.07, 1.5, .07, 8), chrome, [0, 11.1, 0]); put(tin, new THREE.SphereGeometry(.3, 16, 12), lit, [0, 11.9, 0]); for (let i = 0; i < 5; i++) put(tin, box(.16, .5, .08), black, [-.6 + i * .3, 8.5, 1.28]);

  // The cube of colours, one side half turned
  const cube = group(room, [26.8, desk + 1.72, -3.4], .62), faces = [0xf4f2ea, 0xf2c62e, 0xd8392f, 0xef7d23, 0x2f9a4e, 0x2b62c4].map(color => stuff("plastic", color, .25, {}, { depth: .3 }));
  shade(room, 26.8, desk + .05, -3.4, 7, 7, .75);
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
    const layer = group(cube, [0, 0, 0], y > 0 ? .5 : 0), at: Place3 = [x * 1.12, y * 1.12, z * 1.12];
    put(layer, slab(1.1, 1.1, 1.1, .14, .07), black, [at[0], at[1] + .55, at[2]]);
    const side = (on: boolean, move: Place3, turn: { x?: number; y?: number }, of: number) => { if (on) put(layer, slab(.9, .9, .05, .14, .02).rotateX(Math.PI / 2), faces[(of + Math.floor(random() * 6)) % 6], [at[0] + move[0], at[1] + move[1], at[2] + move[2]], turn); };
    side(z > 0, [0, 0, .59], {}, 0); side(x > 0, [.59, 0, 0], { y: Math.PI / 2 }, 2); side(x < 0, [-.59, 0, 0], { y: -Math.PI / 2 }, 4); side(y > 0, [0, .59, 0], { x: -Math.PI / 2 }, 1);
  }
  // A joystick with a red button and a worn label, and floppy disks that lean against the wall of blocks
  const stick = group(room, [-20.5, desk, 2.4], .5);
  shade(stick, 0, .05, 0, 9, 9, .75);
  put(stick, slab(5, 5, 1.7, .5, .2), black, [0, 1.8, 0]); put(stick, lathe([[1.6, 0], [1.5, .25], [1.1, .34], [1, .8], [.72, .95], [.66, 1.5], [0, 1.5]], 36), cone, [.3, 1.8, .3]);
  put(stick, stem([[.3, 2.6, .3], [.34, 4.6, .36], [.4, 6.6, .46]], (t, a) => .42 + .12 * Math.sin(t * 3) + (t > .9 ? -.3 * (t - .9) * 10 : 0) + .02 * Math.cos(a * 4), 30, 18), black);
  put(stick, rod(.58, .34, .52, 26), stuff("glaze", 0xe0342c, .25), [-1.7, 1.95, -1.7]); put(stick, new THREE.TorusGeometry(1.72, .05, 8, 40).rotateX(Math.PI / 2), stuff("plastic", tones[0], .4), [.3, 1.84, .3]);
  for (const [i, tone] of [1, 3, 2].entries()) { const disk = group(room, [9.4 + i * .9, desk + .16 + i * .17, 9.6 - i * .5], .4 - i * .33), label = picture(128, 128, c => { c.fillStyle = "#fff8e6"; c.fillRect(0, 0, 128, 128); c.fillStyle = css(tones[tone]); c.fillRect(0, 0, 128, 26); c.fillStyle = "#3a3a44"; c.font = "700 22px monospace"; c.fillText(["SAVE", "GAME", "DISK"][i], 12, 64); for (let k = 0; k < 2; k++) c.fillRect(12, 84 + k * 18, 104, 2); });
    put(disk, slab(3.5, 3.5, .15, .1, .03), stuff("plastic", [0x23242c, 0x2f4c8c, 0x7b2b3c][i], .45)); put(disk, new THREE.PlaneGeometry(2.6, 1.7).rotateX(-Math.PI / 2), stuff("paper", 0xffffff, .8, { map: label }), [0, .02, .75]); put(disk, box(1.7, .05, 1.1), silver, [.1, .01, -1.15]); }

  // Records in their sleeves, and a string of small lights across the wall
  const record = (x: number, y: number, tone: number, name: string) => {
    const sleeve = picture(256, 256, c => { c.fillStyle = css(tones[tone]); c.fillRect(0, 0, 256, 256); for (let i = 0; i < 6; i++) { c.fillStyle = [`#fff4dc`, `#1c1b3a`, css(tones[(tone + 2) % 5])][i % 3]; c.beginPath(); c.arc(128, 150, 104 - i * 17, Math.PI, 0); c.fill(); } c.fillStyle = "#fff4dc"; c.font = "900 30px Arial, sans-serif"; c.textAlign = "center"; c.fillText(name, 128, 222); });
    put(room, new THREE.PlaneGeometry(8, 8), stuff("paper", 0xffffff, .55, { map: sleeve }), [x, y, back + .5]);
    put(room, lathe([[0, 0], [3.7, 0], [3.7, .1], [1.4, .12], [0, .12]], 64).rotateX(Math.PI / 2), stuff("glaze", 0x14141a, .22, {}, { fine: 3 }), [x + 2.6, y, back + .36]);
  };
  record(-9, 24.5, 4, "NIGHT BUS"); record(4, 24.5, 1, "SUMMER '85");
  const wire = stuff("plastic", 0x20242a, .7), hang = (x: number) => 30.5 - 1.7 * Math.abs(Math.sin((x + 58) * Math.PI / 29)), bulbs = [0xffb04a, 0xff6a5a, 0x7ad0ff, 0xb6f07a].map(color => stuff("glaze", color, .3, { emissive: color, emissiveIntensity: 2 })) as THREE.MeshStandardMaterial[];
  put(room, tube(Array.from({ length: 59 }, (_, i): Place3 => [-58 + i * 2, hang(-58 + i * 2), back + 1]), .07), wire);
  for (let i = 0; i < 39; i++) { const x = -57 + i * 3; put(room, rod(.14, .34, .14, 8), wire, [x, hang(x) - .2, back + 1]); put(room, new THREE.SphereGeometry(.34, 14, 10).scale(1, 1.35, 1), bulbs[i % 4], [x, hang(x) - .72, back + 1]); }
  // Photographs on small pegs between the records and the window
  for (let i = 0; i < 3; i++) {
    const x = 10.5 + i * .1, y = 18.5 - i * 5.4, shot = picture(160, 190, c => { c.fillStyle = "#fbf7ec"; c.fillRect(0, 0, 160, 190); const sky = c.createLinearGradient(0, 12, 0, 140); sky.addColorStop(0, ["#f7a04a", "#6ab0e8", "#b58ad8"][i]); sky.addColorStop(1, ["#ffdf9a", "#d8f0f8", "#ffc8b0"][i]); c.fillStyle = sky; c.fillRect(12, 12, 136, 128); c.fillStyle = ["#4a3a5a", "#3f7a4a", "#33406a"][i]; c.beginPath(); c.moveTo(12, 140); for (let k = 0; k <= 8; k++) c.lineTo(12 + k * 17, 104 - Math.sin(k * 1.4 + i) * 16); c.lineTo(148, 140); c.fill(); c.fillStyle = "#ffe9a8"; c.beginPath(); c.arc(100 - i * 22, 46, 13, 0, 7); c.fill(); });
    put(room, new THREE.PlaneGeometry(4, 4.75), stuff("paper", 0xffffff, .5, { map: shot }), [x, y, back + .42], { z: (i - 1) * .09 }); put(room, new THREE.SphereGeometry(.2, 12, 10), stuff("glaze", tones[i], .3), [x, y + 2, back + .55]);
  }
  // On the sill: a dinosaur, a small car and a cactus
  const sill = 3.2, green = stuff("plastic", 0x5fae4a, .55, {}, { fine: 2.2, depth: 1.4 }), board = stuff("wood", 0xe8dfcc, .6);
  put(room, box(34, .8, 5), board, [31, sill - .4, back + 2.6]);
  const dino = group(room, [22.5, sill, back + 3.2], .2);
  put(dino, body([[3.1, 4.9, 0, 0, 0], [3, 4.9, .34, .28, .3], [2.2, 5, .55, .5, .5], [1.5, 4.5, .6, .55, .5], [.9, 3.5, .75, .8, .7], [0, 2.7, 1, 1.1, .95], [-1.1, 2.1, .9, .9, .8], [-2.4, 1.2, .5, .5, .42], [-4, .7, .16, .16, .15], [-4.6, .8, 0, 0, 0]], 70, 26), green);
  for (const s of [-1, 1]) { put(dino, stem([[-.1, 2.3, s * .7], [.4, 1.4, s * .85], [-.1, .7, s * .85], [.5, .1, s * .85]], t => .55 - t * .25, 24, 14), green); put(dino, stem([[1, 3.3, s * .55], [1.7, 2.9, s * .7], [2, 3.2, s * .65]], t => .2 - t * .08, 14, 10), green); put(dino, new THREE.SphereGeometry(.13, 12, 10), black, [2.35, 5.3, s * .44]); }
  for (let i = 0; i < 9; i++) put(dino, new THREE.ConeGeometry(.24, .7, 4).scale(1, 1, .4), stuff("plastic", tones[2], .5), [1.3 - i * .5, 5.2 - i * .44 + (i > 4 ? (i - 4) * .05 : 0), 0], { z: .5 });
  const car = group(room, [31, sill, back + 3.6], -.35), paint = stuff("glaze", tones[1], .18, { metalness: .3 }), glass = stuff("glaze", 0x1b2a3a, .08);
  put(car, slab(5.4, 2.5, .95, .6, .18), paint, [0, 1.35, 0]); put(car, slab(2.9, 2.1, .95, .5, .22), glass, [-.2, 2.2, 0]); put(car, slab(2.3, 2, .12, .5, .05), paint, [-.2, 2.3, 0]);
  for (const x of [-1.65, 1.65]) for (const z of [-1.15, 1.15]) { put(car, rod(.56, .42, .56, 26).rotateX(Math.PI / 2), black, [x, .56, z]); put(car, rod(.3, .46, .3, 18).rotateX(Math.PI / 2), chrome, [x, .56, z]); }
  for (const z of [-.8, .8]) put(car, new THREE.SphereGeometry(.2, 12, 10), stuff("glaze", 0xfff2c0, .2, { emissive: 0xffe08a, emissiveIntensity: 1 }), [2.7, .95, z]);
  const pot = group(room, [39, sill, back + 3]);
  put(pot, lathe([[0, 0], [1, 0], [1.4, 1.7], [1.55, 1.7], [1.5, 2.1], [0, 1.9]], 32), stuff("stone", 0xc47c55, .85));
  for (const [x, y, r, tall] of [[0, 3.6, 1, 1.75], [1.15, 4.3, .5, 1.5], [-1, 3.9, .42, 1.5]]) put(pot, dent(lump(r, 14).scale(1, tall, 1), at => 1 + .09 * Math.cos(Math.atan2(at.z, at.x) * 11)), stuff("leather", 0x4f8f4a, .6, {}, { depth: 1 }), [x, y, 0]);
  put(pot, new THREE.SphereGeometry(.34, 14, 10).scale(1, .6, 1), stuff("cloth", 0xff7fae, .7), [0, 5.35, 0]);
  for (const it of [cube, tin]) { weld(it); it.userData.moves = true; }
  return {
    cube, tin,
    /** The small lights glow up in turns, and all of them with the beat. */
    wake(seconds: number, beat = 0) { bulbs.forEach((bulb, i) => { if (bulb.emissiveIntensity !== undefined) bulb.emissiveIntensity = 1.5 + .9 * Math.sin(seconds * 1.3 + i * 1.57) + 2.2 * beat; }); },
  };
}
