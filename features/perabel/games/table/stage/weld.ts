import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Joins everything that never moves into one shape for each material, so that a phone has little to ask the graphics chip for.
 *  Whatever lies under an object marked with `userData.moves` is left as it is. */
export function weld(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true);
  const home = root.matrixWorld.clone().invert(), matrix = new THREE.Matrix4();
  const parts = new Map<THREE.Material, THREE.Mesh[]>();
  const collect = (object: THREE.Object3D) => {
    if (object.userData.moves) return;
    if (object instanceof THREE.Mesh && !(object instanceof THREE.InstancedMesh)) parts.set(object.material, [...(parts.get(object.material) ?? []), object]);
    object.children.forEach(collect);
  };
  collect(root);
  for (const [material, meshes] of parts) {
    const pieces = meshes.map(mesh => {
      const piece = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      for (const name of Object.keys(piece.attributes)) if (!["position", "normal", "uv"].includes(name)) piece.deleteAttribute(name);
      return piece.applyMatrix4(matrix.multiplyMatrices(home, mesh.matrixWorld));
    });
    const joined = new THREE.Mesh(mergeGeometries(pieces), material);
    joined.castShadow = meshes.some(mesh => mesh.castShadow);
    joined.receiveShadow = true;
    joined.renderOrder = meshes[0].renderOrder;
    pieces.forEach(piece => piece.dispose());
    for (const mesh of meshes) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    root.add(joined);
  }
}

/** Like `weld`, but what lies far to the left, in the middle, far to the right and beyond stays apart, so that nothing outside the picture has to be drawn. */
export function weldApart(root: THREE.Object3D, near = 42, far = 200) {
  root.updateWorldMatrix(true, true);
  const home = root.matrixWorld.clone().invert(), middle = new THREE.Vector3(), cells = new Map<number, THREE.Mesh[]>();
  const collect = (object: THREE.Object3D) => {
    if (object.userData.moves) return;
    if (object instanceof THREE.Mesh && !(object instanceof THREE.InstancedMesh)) {
      object.geometry.computeBoundingBox();
      object.geometry.boundingBox!.getCenter(middle).applyMatrix4(object.matrixWorld).applyMatrix4(home);
      const cell = Math.sign(middle.x) * (Math.abs(middle.x) < near ? 0 : Math.abs(middle.x) < far ? 1 : 2);
      cells.set(cell, [...(cells.get(cell) ?? []), object]);
    }
    object.children.forEach(collect);
  };
  collect(root);
  for (const meshes of cells.values()) {
    const cell = new THREE.Group();
    root.add(cell);
    for (const mesh of meshes) cell.attach(mesh);
    weld(cell);
    cell.userData.moves = true;
  }
}
