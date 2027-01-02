import * as THREE from "three";
import { createLuck } from "@/features/perabel/solo/blocks/arcade/fx/flight";
import { patched } from "@/features/perabel/solo/blocks/arcade/patch";

const HOMES: [x: number, z: number][] = [[-9, -23], [-4.5, -26], [16, -20], [19.5, -24], [31, -21], [34, -17], [-17.5, -23], [-34, -12], [-28, -25], [45, -18], [11, -24.5], [-41, -19], [26, -25]];

/** Gulls that stand about on the wet sand, look around and pick at things. When something great happens they take off one after another, circle over the bay and come back. */
export function createFlock(parent: THREE.Object3D, bird: THREE.BufferGeometry, ground: (x: number, z: number) => number) {
  const luck = createLuck(23), many = HOMES.length, pose = new THREE.InstancedBufferAttribute(new Float32Array(many * 2), 2).setUsage(THREE.DynamicDrawUsage), made = bird.clone();
  made.setAttribute("pose", pose);
  // `pose` is how wide the wings are spread and how far up they are.
  const skin = patched(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .8, side: THREE.DoubleSide }), "gull", { vertexHead: "attribute vec2 pose;", move: "{ float out_ = max(0.0, abs(position.x) - 0.3), side = sign(position.x), turn = pose.y * (1.0 - 0.25 * smoothstep(2.5, 6.0, out_)), wing = step(0.31, abs(position.x)); transformed.x = mix(position.x, side * (0.3 + out_ * mix(0.03, 1.0, pose.x) * cos(turn)), wing); transformed.y += wing * (out_ * sin(turn) * pose.x + (1.0 - pose.x) * 0.25); transformed.z += wing * (1.0 - pose.x) * out_ * 0.5; }" });
  const mesh = new THREE.InstancedMesh(made, skin, many), dummy = new THREE.Object3D(), last = new THREE.Vector3();
  mesh.frustumCulled = false; mesh.userData.moves = true;
  parent.add(mesh);
  const birds = HOMES.map(([x, z], i) => ({ x, z, y: ground(x, z), turn: luck.any() * 6.28, from: Infinity, lasts: luck.span(10, 15), wide: luck.span(26, 48), deep: luck.span(50, 95), high: luck.span(20, 38), size: luck.span(.52, .68), phase: luck.any() * 9, side: i % 2 ? 1 : -1 }));
  const way = (one: (typeof birds)[number], u: number, out: THREE.Vector3) => { const a = (u * u * (3 - 2 * u) * .35 + u * .65) * Math.PI * 2; return out.set(one.x + Math.sin(a) * one.wide * one.side, one.y + one.high * Math.sin(Math.PI * u) ** .75, one.z - (1 - Math.cos(a)) * one.deep * .5); };
  return {
    /** They fly up; `scatter` sends them further and higher. */
    rise(now: number, scatter: number) { for (const one of birds) if (one.from === Infinity) { one.from = now + luck.any() * .9; one.lasts = luck.span(9, 13) * (1 + scatter * .4); one.high = luck.span(18, 32) * (1 + scatter * .6); } },
    step(now: number) {
      birds.forEach((one, i) => {
        const u = (now - one.from) / one.lasts;
        dummy.rotation.order = "YXZ";
        dummy.scale.setScalar(one.size);
        if (u >= 1) { one.from = Infinity; one.turn = one.side * 1.2; }
        if (u > 0 && u < 1) {
          way(one, Math.min(1, u + .004), last); way(one, u, dummy.position);
          last.sub(dummy.position);
          const fast = last.length() / (.004 * one.lasts), climbs = Math.min(1, Math.max(0, last.y / (last.length() + 1e-4) + .25)), near = Math.min(1, u * 14, (1 - u) * 12);
          // The model looks along -z.
          dummy.rotation.set(Math.asin(Math.max(-.7, Math.min(.7, last.y / (last.length() + 1e-4)))) * .7, Math.atan2(-last.x, -last.z), -one.side * .35 * near);
          pose.setXY(i, near, Math.sin(now * (9 + climbs * 5) + one.phase) * (.18 + .55 * Math.max(climbs, 1 - near)) + .1 - Math.min(0, fast - 8) * .01);
        } else {
          // A step now and then, a look around, a peck
          const t = now * .5 + one.phase, look = Math.sin(t * 1.7) * Math.sin(t * .6), peck = Math.max(0, Math.sin(t * 1.1 + one.phase) - .93) * 9;
          dummy.position.set(one.x + Math.sin(t * .21) * 1.1, one.y + one.size * 1.25, one.z + Math.cos(t * .17) * .7);
          dummy.rotation.set(-peck * .9 + .1, one.turn + look * .7, 0);
          pose.setXY(i, 0, 0);
        }
        dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = pose.needsUpdate = true;
    },
  };
}
