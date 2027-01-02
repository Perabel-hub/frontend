import * as THREE from "three";
import { shardFragment, shardVertex } from "@/features/perabel/games/yacht/effects/shaders/crystal";

export const shardShapes = ["splinter", "plate", "crystal", "square", "triangle", "hexagon", "coin"] as const;
export type ShardShape = (typeof shardShapes)[number];
export type Stuff = "metal" | "glass" | "crystal" | "prism";
const STUFFS: Stuff[] = ["metal", "glass", "crystal", "prism"];
export type Shard = {
  live: boolean; at: THREE.Vector3; speed: THREE.Vector3; turn: THREE.Quaternion; axis: THREE.Vector3; spin: number;
  size: number; long: number; life: number; age: number; wait: number; gravity: number; drag: number; /** How much of its speed is left after it has met the table. */ bounce: number; rub: number;
  color: THREE.Color; stuff: Stuff; /** How hot it is when it starts. It cools down on its way. */ heat: number; landed: number;
};
const flat = (geometry: THREE.BufferGeometry) => { const made = geometry.index ? geometry.toNonIndexed() : geometry; made.computeVertexNormals(); return made; };
/** A flat piece with cut edges. */
const cut = (sides: number, thick: number, turn = 0) => flat(new THREE.CylinderGeometry(0.42, 0.5, thick, sides, 1).rotateY(turn));
const makers: Record<ShardShape, () => THREE.BufferGeometry> = {
  // Torn off: no two sides are equal.
  splinter: () => { const made = new THREE.TetrahedronGeometry(0.6), at = made.getAttribute("position"); for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) * 0.5, at.getY(i) * 0.28 + at.getX(i) * 0.1, at.getZ(i) * 1.25); return flat(made); },
  plate: () => { const made = new THREE.BoxGeometry(0.9, 0.07, 0.6, 3, 1, 2), at = made.getAttribute("position"); for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i); at.setXYZ(i, x + z * 0.35, at.getY(i) + x * x * 0.5 - z * z * 0.3, z + Math.sin(x * 9) * 0.07); } return flat(made); },
  crystal: () => { const made = new THREE.CylinderGeometry(0.2, 0.26, 0.7, 6, 1), tip = new THREE.ConeGeometry(0.2, 0.36, 6).translate(0, 0.53, 0), foot = new THREE.ConeGeometry(0.26, 0.24, 6).rotateX(Math.PI).translate(0, -0.47, 0); return flat(join([made, tip, foot])); },
  square: () => cut(4, 0.16, Math.PI / 4),
  triangle: () => cut(3, 0.18),
  hexagon: () => cut(6, 0.14),
  coin: () => { const made = new THREE.CylinderGeometry(0.5, 0.5, 0.11, 20, 1); return flat(made); },
};
function join(parts: THREE.BufferGeometry[]) {
  const open = parts.map((part) => part.toNonIndexed()), made = new THREE.BufferGeometry(), count = open.reduce((sum, part) => sum + part.getAttribute("position").count, 0), all = new Float32Array(count * 3);
  let at = 0;
  for (const part of open) { all.set(part.getAttribute("position").array, at); at += part.getAttribute("position").count * 3; }
  made.setAttribute("position", new THREE.BufferAttribute(all, 3));
  return made;
}
const matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), turned = new THREE.Quaternion();

/** Pieces of metal, glass and crystal that fly, turn, fall onto the table, bounce and lie still. Each shape is drawn in one call. */
export function createDebris(parent: THREE.Object3D, size: number, floor: number, shadows: boolean) {
  const uniforms = { lightAt: { value: new THREE.Vector3() }, lightTone: { value: new THREE.Color() }, lit: { value: 0 } };
  const material = new THREE.ShaderMaterial({ vertexShader: shardVertex, fragmentShader: shardFragment, uniforms, transparent: true, side: THREE.DoubleSide });
  const stores = Object.fromEntries(shardShapes.map((shape) => {
    const geometry = makers[shape](), tone = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4).setUsage(THREE.DynamicDrawUsage), own = new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("tone", tone);
    geometry.setAttribute("own", own);
    const mesh = new THREE.InstancedMesh(geometry, material, size);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.castShadow = shadows;
    mesh.renderOrder = 4;
    mesh.userData.moves = mesh.userData.unlit = true;
    parent.add(mesh);
    const shards: Shard[] = Array.from({ length: size }, () => ({ live: false, at: new THREE.Vector3(), speed: new THREE.Vector3(), turn: new THREE.Quaternion(), axis: new THREE.Vector3(), spin: 0, size: 0.1, long: 1, life: 1, age: 0, wait: 0, gravity: 9, drag: 0, bounce: 0, rub: 0.4, color: new THREE.Color(), stuff: "metal", heat: 0, landed: 0 }));
    return [shape, { mesh, tone, own, shards, next: 0 }];
  })) as unknown as Record<ShardShape, { mesh: THREE.InstancedMesh; tone: THREE.InstancedBufferAttribute; own: THREE.InstancedBufferAttribute; shards: Shard[]; next: number }>;
  let any = false;
  return {
    /** The light in the middle of a show shines on all of them. */
    light(at: THREE.Vector3, tone: THREE.Color, strength: number) { uniforms.lightAt.value.copy(at); uniforms.lightTone.value.copy(tone); uniforms.lit.value = strength; },
    send(shape: ShardShape, stuff: Stuff, x: number, y: number, z: number): Shard {
      const store = stores[shape], one = store.shards[store.next];
      store.next = (store.next + 1) % size;
      any = one.live = true;
      one.stuff = stuff;
      one.at.set(x, y, z);
      one.speed.set(0, 0, 0);
      one.axis.randomDirection();
      one.turn.random();
      one.spin = 4; one.size = 0.12; one.long = 1; one.life = 1; one.age = one.wait = 0; one.gravity = 9; one.drag = 0.2; one.bounce = 0.35; one.rub = 0.4; one.heat = one.landed = 0;
      return one;
    },
    step(seconds: number) {
      if (!any) return false;
      any = false;
      for (const { mesh, tone, own, shards } of Object.values(stores)) {
        let count = 0;
        for (const one of shards) {
          if (!one.live) continue;
          if (one.wait > 0) { one.wait -= seconds; any = true; continue; }
          one.age += seconds;
          if (one.age >= one.life) { one.live = false; continue; }
          any = true;
          one.speed.y -= one.gravity * seconds;
          one.speed.multiplyScalar(Math.exp(-one.drag * seconds));
          one.at.addScaledVector(one.speed, seconds);
          const low = floor + one.size * 0.14;
          if (one.bounce && one.at.y < low && one.speed.y < 0) {
            one.at.y = low;
            one.landed++;
            one.speed.y *= -one.bounce; one.speed.x *= 1 - one.rub; one.speed.z *= 1 - one.rub; one.spin *= 0.55;
            if (one.speed.y < 0.5) { one.speed.set(0, 0, 0); one.gravity = one.spin = 0; }
          }
          one.turn.premultiply(turned.setFromAxisAngle(one.axis, one.spin * seconds));
          const u = one.age / one.life, grown = Math.min(1, one.age * 18), left = 1 - Math.max(0, (u - 0.72) / 0.28) ** 2;
          // Metal shrinks away, for a see-through piece of iron would look like glass.
          const s = one.size * grown * (one.stuff === "metal" ? left : 0.6 + 0.4 * left);
          mesh.setMatrixAt(count, matrix.compose(one.at, one.turn, scale.set(s, s * one.long, s)));
          tone.setXYZW(count, one.color.r, one.color.g, one.color.b, one.stuff === "metal" ? 1 : left);
          own.setXYZ(count, STUFFS.indexOf(one.stuff), one.heat * Math.max(0, 1 - u * 1.5) ** 2, 0);
          count++;
        }
        mesh.count = count;
        if (count) { mesh.instanceMatrix.needsUpdate = tone.needsUpdate = own.needsUpdate = true; }
      }
      return any;
    },
    clear() { for (const { mesh, shards } of Object.values(stores)) { mesh.count = 0; for (const one of shards) one.live = false; } any = false; },
    dispose() { for (const { mesh } of Object.values(stores)) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); } material.dispose(); },
  };
}
export type Debris = ReturnType<typeof createDebris>;
