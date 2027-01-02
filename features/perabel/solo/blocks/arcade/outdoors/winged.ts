import * as THREE from "three";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";

/** Lets many birds of one shape beat their wings, which lie along x. `pose` tells of each how wide they are spread, from 0 to 1, and how far up they are. */
export function winged(shape: THREE.BufferGeometry, many: number) {
  const pose = new THREE.InstancedBufferAttribute(new Float32Array(many * 2), 2).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute("pose", pose);
  const material = patched(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .8, side: THREE.DoubleSide }), "winged", { vertexHead: "attribute vec2 pose;", move: "{ float out_ = max(0.0, abs(position.x) - 0.3), side = sign(position.x), turn = pose.y * (1.0 - 0.25 * smoothstep(2.5, 6.0, out_)), wing = step(0.31, abs(position.x)); transformed.x = mix(position.x, side * (0.3 + out_ * mix(0.03, 1.0, pose.x) * cos(turn)), wing); transformed.y += wing * (out_ * sin(turn) * pose.x + (1.0 - pose.x) * 0.25); transformed.z += wing * (1.0 - pose.x) * out_ * 0.5; }" });
  return { material, pose };
}
