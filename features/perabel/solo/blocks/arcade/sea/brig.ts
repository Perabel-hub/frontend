import * as THREE from "three";
import { box, group, put, rod, tube } from "@/features/perabel/games/table/stage/shapes";
import { body, dye } from "@/features/perabel/solo/blocks/arcade/models";
import type { Stuff } from "@/features/perabel/solo/blocks/arcade/stuff";

/** How far the yards are turned to the wind */
const BRACED = -.95;
/** A square sail that the wind has filled */
function square(w: number, h: number, belly: number) {
  const made = new THREE.PlaneGeometry(1, 1, 12, 10), place = made.getAttribute("position");
  for (let i = 0; i < place.count; i++) { const u = place.getX(i), v = place.getY(i) + .5; place.setXYZ(i, Math.cos(u * Math.PI) * Math.sin(Math.min(1, v + .15) * Math.PI * .87) * belly, v * h + (1 - v) * (1 - v) * Math.cos(u * Math.PI) * h * .12, u * w * (1.1 - v * .22)); }
  made.computeVertexNormals();
  return made;
}

/** A tall ship with three masts that seldom comes by, far out. It sails towards x. */
export function createBrig(sea: THREE.Object3D, level: number, stuff: Stuff) {
  const ship = group(sea, [0, level, -380]), wood = stuff("wood", 0x6e4526, .55), cloth = stuff("cloth", 0xfff4dc, .9, { side: THREE.DoubleSide }, { fine: .2, scatter: 0xffe3b0 }), rope = stuff("plastic", 0x3a2c20, .8);
  const hull = body([[40, 12, .2, .4, .2], [37, 10, 1.6, 4, 1.4], [30, 8.4, 2.2, 8, 4.4], [16, 7, 2, 9.4, 7.4], [0, 6.6, 2, 9.8, 8.4], [-16, 7.2, 2.6, 9.4, 8], [-28, 9, 4, 8.4, 6.8], [-35, 10.6, 5, 6.4, 5.6], [-36.5, 11, 4.6, 5, 5], [-36.6, 11, 0, 0, 0]], 70, 60);
  dye(hull, (at, _, out) => out.setHex(at.y < 2 ? 0x7a3026 : Math.abs(at.y - 7 - (at.x / 36) ** 2 * 2) < .9 ? 0xe9d2a0 : 0x4a2d1b));
  put(ship, hull, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .6 }));
  put(ship, box(11, 5, 9), wood, [-28, 15, 0]); put(ship, rod(.5, 26, .25, 8), wood, [47, 17, 0], { z: -1.2 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) put(ship, box(1.7, 1.5, .5), rope, [-20 + i * 5, 7.4 + ((-20 + i * 5) / 36) ** 2 * 2, s * (8.6 - Math.abs(i - 4) * .12)]);
  for (const [x, tall] of [[22, 62], [0, 70], [-22, 54]]) {
    put(ship, rod(.9, tall, .35, 10), wood, [x, tall / 2 + 6, 0]);
    for (const [k, part] of [.13, .42, .68].entries()) { const wide = (27 - k * 6.4) * tall / 66, h = tall * [.27, .24, .19][k]; put(ship, square(wide, h, 4.6 - k), cloth, [x + 1, 6 + tall * part, 0], { y: BRACED }); put(ship, rod(.3, wide * 1.02, .3, 8).rotateX(Math.PI / 2), wood, [x + .6, 6 + tall * part + h, 0], { y: BRACED }); }
    for (const s of [-1, 1]) put(ship, tube([[x, tall * .86 + 6, 0], [x - 3, 9, s * 8.4]], .12), rope);
  }
  for (const [x, y] of [[57, 21], [50, 18]]) put(ship, tube([[x, y, 0], [22, 62, 0]], .1), rope);
  put(ship, box(7, 3.6, .1), stuff("cloth", 0x1fa9bd, .8), [-25, 62, 0]);
  ship.userData.moves = true;
  ship.visible = false;
  let from = Infinity;
  return {
    call(now: number) { if (from === Infinity) from = now; },
    step(now: number) {
      const t = (now - from) / 46;
      ship.visible = t > 0 && t < 1;
      if (t >= 1) from = Infinity;
      if (!ship.visible) return;
      ship.position.set(-430 + t * 860, level + Math.sin(now * .8) * 1.2, -400); ship.rotation.set(Math.sin(now * .55) * .04, .12, Math.sin(now * .7) * .025);
    },
  };
}
