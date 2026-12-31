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
