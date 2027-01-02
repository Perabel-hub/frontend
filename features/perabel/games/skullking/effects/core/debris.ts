import * as THREE from "three";
import { luck } from "@/features/perabel/shared/effects/clock";

const GOLD = 0xffc34a;
/** Things with a body of their own. Their finishes take the light of the room, so gold, wood and wax differ in more than their colour. */
const SHAPES = {
  coin: { most: 1, make: () => coinShape(), finish: () => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.27, metalness: 1, emissive: 0x6b3a04, emissiveIntensity: 0.55 }) },
  gem: { most: 0.25, make: () => gemShape(), finish: () => new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0.15, flatShading: true, envMapIntensity: 2.2 }) },
  splinter: { most: 0.5, make: () => splinterShape(), finish: () => new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true }) },
  iron: { most: 0.4, make: () => shardShape(), finish: () => new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.95, flatShading: true }) },
  wax: { most: 0.3, make: () => shardShape(), finish: () => new THREE.MeshStandardMaterial({ roughness: 0.42, flatShading: true }) },
  pearl: { most: 0.25, make: () => new THREE.SphereGeometry(0.5, 18, 12), finish: () => new THREE.MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.9, iridescenceIOR: 1.5, emissive: 0x33474e, emissiveIntensity: 0.5 }) },
} as const;
export type Body = keyof typeof SHAPES;
/** A coin with a raised rim and a bump in its middle. */
function coinShape() {
  const half = [[0, 0.075], [0.2, 0.072], [0.24, 0.05], [0.385, 0.05], [0.41, 0.085], [0.48, 0.085], [0.5, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry([...half, ...half.map(({ x, y }) => new THREE.Vector2(x, -y)).reverse()].reverse(), 22);
}
function gemShape() { return new THREE.LatheGeometry([[0, -0.42], [0.5, 0.06], [0.3, 0.3], [0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 8).toNonIndexed(); }
function jag(shape: THREE.BufferGeometry, much: number) {
  const at = shape.attributes.position, off = new Map<string, number[]>();
  for (let i = 0, n = 0; i < at.count; i++) {
    const key = [at.getX(i), at.getY(i), at.getZ(i)].map((v) => v.toFixed(3)).join();
    let by = off.get(key);
    if (!by) { n++; off.set(key, by = [Math.sin(n * 12.9) * much, Math.sin(n * 78.2) * much, Math.sin(n * 37.7) * much]); }
    at.setXYZ(i, at.getX(i) + by[0], at.getY(i) + by[1], at.getZ(i) + by[2]);
  }
  shape.computeVertexNormals();
  return shape;
}
const splinterShape = () => jag(new THREE.CylinderGeometry(0.03, 0.12, 1, 5, 3).toNonIndexed(), 0.035);
const shardShape = () => jag(new THREE.BoxGeometry(0.85, 0.2, 0.6, 2, 1, 1).toNonIndexed(), 0.12);

export type Piece = {
  at: THREE.Vector3; way: THREE.Vector3; turn: THREE.Quaternion; axis: THREE.Vector3;
  spin: number; size: number; /** How long it is for its width. */ long: number; life: number; wait: number; fall: number; drag: number; bounce: number; rub: number;
  color: THREE.Color; /** Comes down on its edge and rolls on. */ rolls: boolean;
  /** Where it flies after this many seconds, on a curve. */
  goal: THREE.Vector3 | null; leave: number; fly: number; high: number;
  hits: number; age: number; live: boolean; from: THREE.Vector3; rested: boolean;
};
const turned = new THREE.Quaternion(), matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), flat = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3(), FLOOR = 0.03;

/** Coins, gems, splinters and shards. They fall, turn, hit the table, leap up again and are slowed down by it. One draw call for each kind that is there. */
export function createDebris(parent: THREE.Object3D, most: number, shadows: boolean) {
  const stores = Object.fromEntries((Object.keys(SHAPES) as Body[]).map((name) => {
    const kind = SHAPES[name], count = Math.max(8, Math.ceil(most * kind.most)), material = kind.finish(), mesh = new THREE.InstancedMesh(kind.make(), material, count);
    material.userData.own = true;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.castShadow = shadows;
    mesh.frustumCulled = mesh.visible = false;
    mesh.userData.moves = true;
    parent.add(mesh);
    const pieces = Array.from({ length: count }, (): Piece => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), turn: new THREE.Quaternion(), axis: new THREE.Vector3(1, 0, 0), spin: 0, size: 0, long: 1, life: 0, wait: 0, fall: 9, drag: 0, bounce: 0, rub: 0, color: new THREE.Color(), rolls: false, goal: null, leave: 0, fly: 0, high: 0, hits: 0, age: 0, live: false, from: new THREE.Vector3(), rested: false }));
    return [name, { mesh, pieces, next: 0 }];
  })) as unknown as Record<Body, { mesh: THREE.InstancedMesh; pieces: Piece[]; next: number }>;
  let any = false;
  return {
    meshes: Object.values(stores).map(({ mesh }) => mesh),
    send(body: Body, x: number, y: number, z: number, more: Partial<Piece> = {}): Piece {
      const store = stores[body], one = store.pieces[store.next];
      store.next = (store.next + 1) % store.pieces.length;
      one.at.set(x, y, z); one.way.set(0, 0, 0);
      one.axis.set(luck.between(-1, 1), luck.between(-1, 1), luck.between(-1, 1)).normalize();
      one.turn.setFromAxisAngle(one.axis, luck.next() * 6.28);
      Object.assign(one, { spin: luck.between(5, 14), size: 0.14, long: 1, life: 1.4, wait: 0, fall: 11, drag: 0.15, bounce: 0.38, rub: 0.35, rolls: false, goal: null, leave: 0, fly: 0.5, high: 1.2, hits: 0, age: 0, live: true, rested: false });
      one.color.set(body === "coin" ? 0xffffff : body === "splinter" ? 0x7a4a22 : body === "iron" ? 0x9aa3ad : body === "wax" ? 0xa8121a : 0xffffff);
      Object.assign(one, more);
      any = true;
      return one;
    },
    step(seconds: number) {
      if (!any) return false;
      any = false;
      for (const { mesh, pieces } of Object.values(stores)) {
        let count = 0;
        for (const one of pieces) {
          if (!one.live) continue;
          any = true;
          if (one.wait > 0) { one.wait -= seconds; continue; }
          one.age += seconds;
          if (one.age >= one.life) { one.live = false; continue; }
          const since = one.goal ? one.age - one.leave : -1;
          if (since >= 0) {
            if (since - seconds < 0 || one.hits >= 0) { one.from.copy(one.at); one.hits = -1; }
            const t = Math.min(1, since / one.fly), u = t * t * (3 - 2 * t);
            one.at.lerpVectors(one.from, one.goal!, u);
            one.at.y += Math.sin(Math.PI * u) * one.high;
            one.turn.premultiply(turned.setFromAxisAngle(one.axis, one.spin * seconds));
            if (t >= 1) { one.live = false; continue; }
          } else if (!one.rested) {
            one.way.y -= one.fall * seconds;
            one.way.multiplyScalar(Math.exp(-one.drag * seconds));
            one.at.addScaledVector(one.way, seconds);
            const low = FLOOR + (one.rolls && one.hits ? one.size * 0.5 : one.size * 0.1);
            if (one.at.y < low && one.way.y < 0 && one.bounce >= 0) {
              one.at.y = low;
              one.hits++;
              const hard = -one.way.y;
              one.way.y = hard * one.bounce; one.way.x *= 1 - one.rub; one.way.z *= 1 - one.rub; one.spin *= 0.6;
              if (one.way.y < 0.55) { one.way.y = 0; if (!one.rolls) { one.rested = true; } else { one.fall = 0; one.drag = 1.5; } }
            }
            if (one.rolls && one.hits) {
              // On its edge, turning as far as it gets, and then it falls over.
              const fast = Math.hypot(one.way.x, one.way.z);
              if (fast > 0.12) { const a = Math.atan2(one.way.x, one.way.z); one.turn.setFromAxisAngle(Y, a).multiply(turned.setFromAxisAngle(X, one.age * fast * 2 / one.size)).multiply(flat.setFromAxisAngle(up.set(0, 0, 1), Math.PI / 2)); } else one.rested = true;
            } else one.turn.premultiply(turned.setFromAxisAngle(one.axis, one.spin * seconds));
          } else {
            // It comes to lie on one of its flat sides.
            up.copy(Y).applyQuaternion(one.turn);
            flat.setFromUnitVectors(up, up.y < 0 ? scale.set(0, -1, 0) : Y).multiply(one.turn);
            one.turn.slerp(flat, 1 - Math.exp(-seconds * 16));
            one.at.y += (FLOOR + one.size * 0.09 - one.at.y) * (1 - Math.exp(-seconds * 16));
          }
          const left = one.life - one.age, s = one.size * Math.min(1, one.age * 16) * (since >= 0 ? 1 : Math.min(1, left / Math.min(0.3, one.life * 0.3)));
          mesh.setMatrixAt(count, matrix.compose(one.at, one.turn, scale.set(s, s * one.long, s)));
          mesh.setColorAt(count++, one.color);
        }
        mesh.count = count;
        mesh.visible = count > 0;
        if (count) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; }
      }
      return any;
    },
    get count() { return Object.values(stores).reduce((sum, { mesh }) => sum + (mesh.visible ? mesh.count : 0), 0); },
    clear() { for (const { mesh, pieces } of Object.values(stores)) { mesh.count = 0; mesh.visible = false; for (const one of pieces) one.live = false; } any = false; },
    dispose() { for (const { mesh } of Object.values(stores)) { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); mesh.dispose(); } },
  };
}
export type Debris = ReturnType<typeof createDebris>;
