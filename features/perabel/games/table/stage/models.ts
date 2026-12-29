import * as THREE from "three";

/** One shape with one finish. A piece, card or die is made of a few of them. */
export type Part = { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] };
/** Where something stands, which way it is turned and how large it is. */
export type Pose = { at: THREE.Vector3; turn?: THREE.Quaternion; scale?: number };

export const upright = new THREE.Quaternion();
const matrix = new THREE.Matrix4(), unit = new THREE.Vector3();

/** One thing that moves on its own. Its parts keep belonging to whoever made them. */
export function model(parts: Part[], shadows = true) {
  const made = new THREE.Group();
  for (const { geometry, material } of parts) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = shadows;
    made.add(mesh);
  }
  return made;
}

/** Many equal things, drawn in one call for each finish. Calling `lay` replaces all of them. */
export function createPile(scene: THREE.Object3D, parts: Part[], count: number, shadows = true) {
  const meshes = parts.map(({ geometry, material }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.count = 0;
    mesh.castShadow = mesh.receiveShadow = shadows;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  function lay(poses: Pose[]) {
    for (const mesh of meshes) {
      mesh.count = Math.min(poses.length, count);
      for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, matrix.compose(poses[i].at, poses[i].turn ?? upright, unit.setScalar(poses[i].scale ?? 1)));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
    }
  }
  return { meshes, lay };
}

export type Item = { code: string; pose: Pose };
/** One pile for each kind of thing. `lay` fills them all from one list. */
export function createPiles(scene: THREE.Object3D, codes: string[], parts: (code: string) => Part[], count: number, { shadows = true, rest }: { shadows?: boolean; rest?: (code: string) => THREE.Quaternion } = {}) {
  const piles = codes.map(code => ({ code, ...createPile(scene, parts(code), count, shadows) }));
  return {
    meshes: piles.flatMap(pile => pile.meshes),
    lay(items: Item[]) {
      for (const { code, lay } of piles) lay(items.filter(item => item.code === code).map(({ pose }) => ({ ...pose, turn: pose.turn ?? rest?.(code) })));
    },
  };
}

/** See-through copies, for a piece about to be played or one taken off. Hand their finishes to `stage.own`. */
export function faded(parts: Part[], opacity: number): Part[] {
  const fade = (material: THREE.Material) => {
    const copy = material.clone();
    copy.transparent = true;
    copy.opacity = opacity;
    copy.depthWrite = false;
    return copy;
  };
  return parts.map(({ geometry, material }) => ({ geometry, material: Array.isArray(material) ? material.map(fade) : fade(material) }));
}
export const finishes = (parts: Part[]) => parts.flatMap(part => part.material);
