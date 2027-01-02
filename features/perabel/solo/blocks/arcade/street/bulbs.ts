import * as THREE from "three";
import { tube, type Place3 } from "@/features/perabel/games/table/stage/shapes";
import type { Batch } from "@/features/perabel/solo/blocks/arcade/outdoors/batch";
import type { Outdoors } from "@/features/perabel/solo/blocks/arcade/outdoors/light";
import type { Town } from "@/features/perabel/solo/blocks/arcade/street/town";

/** Strings of small lamps over the tables. They light up one after the other. */
export function createBulbs(batch: Batch, parent: THREE.Object3D, outdoors: Outdoors, f: Town, lines: readonly (readonly [Place3, Place3])[]) {
  const on = { value: new THREE.Vector2(0, 0) }, spots: THREE.Vector3[] = [];
  for (const [a, b] of lines) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), long = from.distanceTo(to), many = Math.round(long / 7.5), at = (t: number) => from.clone().lerp(to, t).add(new THREE.Vector3(0, -4 * t * (1 - t) * long * .06, 0));
    batch.add(f.iron, tube(Array.from({ length: 13 }, (_, i) => at(i / 12).toArray() as Place3), .13), [0, 0, 0], { tint: 0x1d211f });
    for (let i = 1; i < many; i++) spots.push(at(i / many));
  }
  const finish = outdoors.paint("bulbs", { clear: true, uniforms: { bulbs: on }, vertexHead: "varying float vOwn;", move: "vOwn = float(gl_InstanceID);", head: "varying float vOwn; uniform vec2 bulbs;", look: "float burns = smoothstep(vOwn, vOwn + 1.5, bulbs.x) * bulbs.y; tone = vec3(0.75, 0.66, 0.5); glow = vec3(1.0, 0.70, 0.34) * (0.12 + 2.4 * burns); rough = 0.3;" });
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(.78, 10, 8).scale(1, 1.25, 1).translate(0, -1.1, 0), finish, spots.length), matrix = new THREE.Matrix4();
  spots.forEach((spot, i) => mesh.setMatrixAt(i, matrix.makeTranslation(spot))); mesh.userData.moves = mesh.userData.clear = true; mesh.userData.mirrored = 0; mesh.frustumCulled = false; parent.add(mesh);
  return { /** How many burn, as a share, and how brightly */ burn(share: number, much: number) { on.value.set(share * (spots.length + 2), much); } };
}
