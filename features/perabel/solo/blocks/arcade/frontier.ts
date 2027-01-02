import * as THREE from "three";
import { box, group, lathe, put, rod, slab, tube } from "@/features/perabel/games/table/stage/shapes";
import { picture, seeded } from "@/features/perabel/games/table/stage/textures";
import { weld } from "@/features/perabel/games/table/stage/weld";
import { dent, lump } from "@/features/perabel/solo/blocks/arcade/models";
import { added } from "@/features/perabel/solo/blocks/arcade/heavens";
import { plates, solar } from "@/features/perabel/solo/blocks/arcade/hulls";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

/** The sky far to the right and to the left, where the player looks past the board: a town that turns in a wheel, a comet, a wreck in two pieces, and dishes that listen. */
export function createFrontier(space: THREE.Object3D, stuff: Stuff, stone: THREE.Material) {
  const random = seeded(977), hull = stuff("brushed", 0xe6ebf1, .42, { metalness: .4, map: plates(41) }, { fine: .5 }), dark = stuff("metal", 0x3c4350, .5, { metalness: .6 }), gold = stuff("metal", 0xd9a548, .35, { metalness: .85 }), cells = stuff("glaze", 0xffffff, .18, { metalness: .35, map: solar(8, 3) }), lamp = stuff("glaze", 0xbfe9ff, .2, { emissive: 0x7fd6ff, emissiveIntensity: 2 }), warm = stuff("glaze", 0xffe2a8, .2, { emissive: 0xffbf5a, emissiveIntensity: 1.8 });
  // A town in a wheel: it turns so that people inside can stand
  const town = group(space, [212, 20, -66]), wheel = group(town, [0, 0, 0]); town.rotation.set(.5, -.7, .2); put(wheel, new THREE.TorusGeometry(26, 3.6, 18, 90), hull); put(wheel, new THREE.TorusGeometry(26, 2.2, 10, 90).scale(1, 1, 2), dark); for (let i = 0; i < 6; i++) put(wheel, rod(1, 50, 1, 12), hull, [0, 0, 0], { z: i * .524 }); for (let i = 0; i < 60; i++) { const a = i * .1047; for (const s of [-1, 1]) put(wheel, box(1.5, .7, .3), i % 4 ? lamp : warm, [Math.cos(a) * 26, Math.sin(a) * 26, s * 4.5], { z: a + 1.57 }); if (i % 10 === 0) put(wheel, slab(6, 5, 7, .6), dark, [Math.cos(a) * 30, Math.sin(a) * 30, 0], { z: a }); }
  put(town, lathe([[0, -22], [3, -20], [5, -12], [5, 12], [3.4, 18], [0, 21]], 36).rotateX(Math.PI / 2), hull); put(town, new THREE.SphereGeometry(4.6, 30, 20), lamp, [0, 0, 20]); for (const s of [-1, 1]) { put(town, box(34, 11, .5), cells, [s * 23, 0, -24]); put(town, rod(.6, 56, .6, 10).rotateZ(Math.PI / 2), dark, [0, 0, -24]); for (let i = 0; i < 7; i++) put(town, box(.4, 11.4, .7), gold, [s * (7 + i * 5.4), 0, -24]); }
  // A wreck, broken in two, among its own splinters
  const wreck = group(space, [-196, 24, -70], .5); wreck.rotation.z = .32; wreck.rotation.x = .3; const wing = (x: number, turn: number, flip: number) => { const it = group(wreck, [x, 0, 0]); it.rotation.set(turn, turn * .6, turn * .8); put(it, dent(new THREE.CylinderGeometry(7, 9, 34, 10, 12, true), at => 1 + (at.y * flip > 13 ? .3 * Math.sin(at.x * 3) * Math.sin(at.z * 4) : .02 * Math.sin(at.y * 2))).rotateZ(Math.PI / 2), hull); put(it, new THREE.CylinderGeometry(6, 8, 33, 10, 1).rotateZ(Math.PI / 2), dark); for (let i = 0; i < 5; i++) put(it, new THREE.TorusGeometry(7.8, .4, 6, 10).rotateY(Math.PI / 2), dark, [-13 + i * 6.4, 0, 0]); for (let i = 0; i < 9; i++) put(it, box(1.5, .9, .3), i % 4 ? dark : warm, [-12 + i * 3, 3, 7.6]); return it; };
  const bow = wing(-27, .1, 1), stern = wing(25, -.3, -1); put(bow, lathe([[9, 0], [7, 10], [2, 20], [0, 21]], 10).rotateZ(Math.PI / 2), hull, [-17, 0, 0]); for (const a of [0, 2.1, 4.2]) put(stern, lathe([[2, 0], [2.6, 3], [4, 8], [3.6, 8]], 26).rotateZ(-Math.PI / 2), dark, [16, Math.cos(a) * 5, Math.sin(a) * 5]); put(stern, slab(20, 30, 1.4, 2), hull, [4, 0, 16]); put(stern, slab(14, 16, 1.4, 2), hull, [6, 0, -14]);
  for (let i = 0; i < 44; i++) put(wreck, i % 3 ? box(1 + random() * 4, .4, 1 + random() * 3) : dent(lump(1 + random() * 2, 3), at => 1 + .2 * Math.sin(at.x * 4 + i)), i % 3 ? [hull, dark, cells][i % 3] : stone, [(random() - .5) * 60, (random() - .5) * 46, (random() - .5) * 50], { x: random() * 6, y: random() * 6 });
  // Dishes that listen, nearer to the board
  const dishes = ([[78, 24, -30, .9], [-84, -14, -18, .8], [112, -22, 2, .7]] as const).map(([x, y, z, size], n) => { const it = group(space, [x, y, z], n); it.scale.setScalar(size); put(it, slab(6, 6, 7, .5), gold, [0, 3.5, 0]); put(it, lathe([[0, 0], [3, .5], [6, 2.2], [7.4, 4], [7.2, 4], [5.8, 2.6], [0, .4]], 44).rotateX(Math.PI / 2), hull, [0, 0, 3]); for (let i = 0; i < 3; i++) put(it, tube([[Math.cos(i * 2.1) * 6, Math.sin(i * 2.1) * 6, 6], [0, 0, 11]], .16), dark); put(it, new THREE.SphereGeometry(.8, 16, 12), lamp, [0, 0, 11]); for (const s of [-1, 1]) { put(it, rod(.4, 5, .4, 8).rotateZ(Math.PI / 2), dark, [s * 5, 0, 0]); put(it, box(14, 6, .3), cells, [s * 14, 0, 0]); for (let i = 0; i < 5; i++) put(it, box(.24, 6.2, .5), gold, [s * (7.2 + i * 3.4), 0, 0]); } weld(it); it.userData.moves = true; return { it, y, n }; });
  // A comet with two tails
  const comet = group(space, [-250, 190, -240]), tail = (long: number, wide: number, color: number, turn: number) => { const made = new THREE.Mesh(new THREE.PlaneGeometry(long, wide).translate(long / 2, 0, 0), new THREE.MeshBasicMaterial({ color, ...added, side: THREE.DoubleSide, map: picture(256, 64, c => { for (let y = 0; y < 64; y++) { const g = c.createLinearGradient(0, 0, 256, 0), k = Math.exp(-(((y - 32) / 13) ** 2)); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, y, 256, 1); } }) })); made.rotation.z = turn; made.userData.unlit = true; comet.add(made); }; tail(150, 22, 0x6fb4ff, .5); tail(110, 30, 0xffe0b0, .36); put(comet, new THREE.SphereGeometry(2.6, 20, 14), lamp); comet.userData.moves = true;
  weld(wheel); wheel.userData.moves = true; weld(town); town.userData.moves = true; weld(wreck); wreck.userData.moves = true;
  let flight = Infinity, last = 0;
  return {
    /** The comet leaves its place and crosses the whole sky, slowly. */
    call() { if (flight > 1) flight = 0; },
    step(seconds: number) { wheel.rotation.z = seconds * .09; wreck.rotation.y = .5 + Math.sin(seconds * .05) * .2; for (const { it, y, n } of dishes) { it.position.y = y + Math.sin(seconds * .2 + n * 2) * 1.6; it.rotation.y = n * 2 + seconds * .05; it.rotation.x = Math.sin(seconds * .11 + n) * .3; } const passed = Math.min(.1, Math.max(0, seconds - last)); last = seconds;
      if (flight <= 1) { flight += passed / 13; comet.position.set(250 - flight * 520, 30 + 20 * Math.sin(flight * Math.PI), -330); comet.scale.setScalar(.75); comet.rotation.z = -.36 - .12 * Math.cos(flight * Math.PI); }
      else { comet.position.set(-250 - seconds % 400 * .12, 190, -240); comet.scale.setScalar(1); comet.rotation.z = 0; }
    },
  };
}
