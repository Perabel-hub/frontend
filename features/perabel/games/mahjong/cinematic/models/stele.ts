import * as THREE from "three";
import type { Stage } from "@/features/perabel/games/mahjong/cinematic/core/set";
import { engraved, signPicture } from "@/features/perabel/games/mahjong/cinematic/models/carved";
import { rockShape } from "@/features/perabel/games/mahjong/cinematic/models/rocks";

/** An old slab of stone, 3 high and 1.9 wide, into which two signs are cut. Gold runs into them as far as `filled` says. */
export function createStele(set: Stage, signs: string, { color = "#8a735a", glow = "#ffae3c" } = {}) {
  const { map } = signPicture(signs, { column: true }), filled = { value: 0 }, shape = rockShape(21, 6, 0, 0.02), spots = shape.attributes.position as THREE.BufferAttribute, p = new THREE.Vector3(); set.kept.push(map);
  // A ball is pulled out to a block whose edges are worn and whose top is a little round.
  for (let i = 0; i < spots.count; i++) { p.fromBufferAttribute(spots, i).normalize(); p.divideScalar(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z))); const worn = 0.03 * Math.sin(p.y * 9 + p.x * 4) + 0.02 * Math.sin(p.y * 23); spots.setXYZ(i, p.x * (0.95 + worn), p.y * 1.5 + 0.12 * (1 - p.x * p.x) * Number(p.y > 0.9), p.z * (0.26 + worn * 0.5)); } shape.computeVertexNormals();
  const stele = new THREE.Mesh(shape, engraved(map, { filled, time: set.time }, { at: "vec2(rest.x / 1.15 + 0.5, rest.y / 2.3 + 0.5) + (restN.z > 0.2 ? 0.0 : 9.0)", color, deep: 0.09, glow })); stele.castShadow = stele.receiveShadow = true; set.scene.add(stele); return { stele, filled };
}
