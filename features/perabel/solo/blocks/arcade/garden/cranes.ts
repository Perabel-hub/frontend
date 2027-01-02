import * as THREE from "three";
import { rod } from "@/features/perabel/games/table/stage/shapes";
import { body, dye, fin, join } from "@/features/perabel/solo/blocks/arcade/models";
import { winged } from "@/features/perabel/solo/blocks/arcade/outdoors/winged";

const MANY = 5;
/** White cranes that seldom pass over the garden in a slanting line, with slow beats of their wings. They look along -z. */
export function createCranes(parent: THREE.Object3D) {
  const white = (_at: THREE.Vector3, _n: THREE.Vector3, out: THREE.Color) => out.setHex(0xffffff), trunk = dye(body([[6.4, 1, 0, 0, 0], [6.2, .98, .07, .07, .07], [5.2, .96, .18, .2, .17], [4.9, .96, .24, .24, .22], [4.4, .9, .15, .15, .14], [2.8, .5, .17, .18, .16], [1.8, .2, .4, .42, .4], [.4, 0, .74, .76, .72], [-1.2, 0, .62, .6, .6], [-2.6, .06, .26, .2, .34], [-3.2, .08, 0, 0, .1]], 34, 14), (at, _, out) => out.setHex(at.x > 5.2 ? 0xd9a94a : at.x > 4.7 && at.y > 1.05 ? 0xc8262a : at.x > 2.2 && at.x < 4.8 ? 0x2c2f38 : at.x < -2 ? 0x2c2f38 : 0xffffff));
  const wing = (s: number) => dye(fin([[1, .3, s * .3, -1, 0, s * .3, .2], [1.3, .4, s * 2.6, -1.2, .1, s * 2.6, .14], [1, .4, s * 5, -1.3, .1, s * 5, .09], [-.2, .3, s * 7.6, -1.5, .1, s * 7.6, .02]], 18, 8), (at, n, out) => at.x < -.6 || Math.abs(at.z) > 6.4 ? out.setHex(0x2c2f38) : white(at, n, out));
  const shape = join([trunk, wing(-1), wing(1), ...[-.14, .14].map(z => dye(rod(.05, 3.6, .05, 5).rotateZ(Math.PI / 2).translate(-3.8, -.1, z), (_at, _n, out) => out.setHex(0x3a3530)))]).rotateY(Math.PI / 2);
  const { material, pose } = winged(shape, MANY), mesh = new THREE.InstancedMesh(shape, material, MANY), dummy = new THREE.Object3D();
  // They fly against the light, and are still seen to be white.
  material.emissive.setHex(0x8a7264);
  mesh.frustumCulled = false; mesh.visible = false; mesh.userData.moves = true; parent.add(mesh);
  let t = Infinity, way = 1;
  return {
    call() { if (t > 15) { t = 0; way = Math.random() < .5 ? 1 : -1; } },
    step(passed: number) {
      if (t > 15) { mesh.visible = false; return; }
      t += passed; mesh.visible = true;
      for (let i = 0; i < MANY; i++) {
        const own = i * 1.9, along = -150 + t * 20 - Math.abs(i - 1) * 12;
        dummy.position.set(way * along, 39 + i * 2.2 + Math.sin(t * .7 + own) * 1.6 + t * .4, -168 - i * 7 + Math.sin(t * .3 + own) * 4); dummy.rotation.set(.04, -way * Math.PI / 2 + Math.sin(t * .4 + own) * .08, Math.sin(t * .5 + own) * .08); dummy.scale.setScalar(1.3);
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        // Some beats, then they glide.
        const glide = Math.max(0, Math.sin(t * .8 + own)) ** 2; pose.setXY(i, 1, Math.sin(t * 4.2 + own) * .5 * (1 - glide * .8) + .12);
      }
      mesh.instanceMatrix.needsUpdate = pose.needsUpdate = true;
    },
  };
}
