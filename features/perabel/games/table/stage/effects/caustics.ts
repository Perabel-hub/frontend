import * as THREE from "three";
import { put, type Place3 } from "@/features/perabel/games/table/stage/shapes";

const SIZE = 192, RAYS = 90000;

/** Light that a full glass gathers beside itself. Rays from the lamp are bent on their way in and out, and where many of them meet the table is bright. */
export function caustic(parent: THREE.Object3D, [x, y, z]: Place3, radius: number, high: number, lamp: Place3, color: number, strength = 1) {
  const dx = x - lamp[0], dz = z - lamp[2], flat = Math.hypot(dx, dz) || 1, fall = (lamp[1] - y) / flat;
  const wide = Math.max(radius * 5, radius * 2.4 + high / fall * 1.3), light = new Float32Array(SIZE * SIZE), BEND = 1.4;
  for (let i = 0; i < RAYS; i++) {
    // The numbers of a sequence that fills the front of the glass evenly
    const b = ((i * .754877666) % 1 * 2 - 1) * .995, up = ((i * .569840291) % 1) * high;
    const a = Math.asin(b), inside = Math.asin(b / BEND), from = -Math.sqrt(1 - b * b) * radius, turn = a - inside;
    const chord = 2 * Math.cos(inside) * radius, out = turn * 2;
    const ex = from + Math.cos(-turn) * chord, ez = b * radius + Math.sin(-turn) * chord, steep = fall / BEND;
    const level = up - chord * steep;
    if (level < 0) continue;
    const far = level / fall, px = ex + Math.cos(-out) * far, pz = ez + Math.sin(-out) * far;
    const cx = Math.floor((px + radius) / wide * SIZE), cz = Math.floor((pz / wide + .5) * SIZE);
    if (cx < 1 || cz < 1 || cx > SIZE - 2 || cz > SIZE - 2) continue;
    const through = (1 - Math.abs(b) ** 5) ** 2, at = cz * SIZE + cx;
    light[at] += through * .4; light[at - 1] += through * .15; light[at + 1] += through * .15; light[at - SIZE] += through * .15; light[at + SIZE] += through * .15;
  }
  // As bright as the lamp alone would be is 1
  const each = RAYS / (2 * radius * high) / fall * (wide / SIZE) ** 2, data = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < light.length; i++) {
    const edge = Math.min(1, (SIZE - i % SIZE) / 30);
    data.fill(Math.min(255, light[i] / each * 46 * edge), i * 4, i * 4 + 4);
  }
  const map = new THREE.DataTexture(data, SIZE, SIZE);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const shine = put(parent, new THREE.PlaneGeometry(wide, wide).rotateX(-Math.PI / 2).translate(wide / 2 - radius, 0, 0),
    new THREE.MeshBasicMaterial({ map, color: new THREE.Color(color).multiplyScalar(1.6 * strength), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), [x, y + .02, z], { y: -Math.atan2(dz, dx) });
  shine.castShadow = shine.receiveShadow = false;
  shine.renderOrder = 1;
  shine.userData.unlit = shine.userData.lens = true;
  return shine;
}
