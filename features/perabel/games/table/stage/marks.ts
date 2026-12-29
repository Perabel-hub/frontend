import * as THREE from "three";

/** Shapes and finishes for signs that lie flat on the table or on top of the pieces. */
export const flat = (geometry: THREE.BufferGeometry) => geometry.rotateX(-Math.PI / 2);
export const ring = (inner: number, outer: number) => flat(new THREE.RingGeometry(inner, outer, 48));
export const plate = (width: number, depth = width) => flat(new THREE.PlaneGeometry(width, depth));
export const glow = (color: number, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, toneMapped: false });

/** One sign, hidden until it is given a place. */
export function createMark(scene: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    show(at: THREE.Vector3 | null) {
      mesh.visible = !!at;
      if (at) mesh.position.copy(at);
    },
  };
}

/** The same sign in many places. Calling the result replaces all of them. */
export function createMarks(scene: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, count: number) {
  const mesh = new THREE.InstancedMesh(geometry, material, count), matrix = new THREE.Matrix4();
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return (places: THREE.Vector3[]) => {
    mesh.count = Math.min(places.length, count);
    for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, matrix.makeTranslation(places[i]));
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/** A thin green edge that says it is the viewer's turn, like the glow of the flat table. */
export function createTurnMark(scene: THREE.Object3D, across: number, deep: number) {
  const corners = (dx: number, dz: number, signs: number[][]) => signs.map(([x, y]) => new THREE.Vector2(x * dx, y * dz));
  const edge = new THREE.Shape(corners(across / 2, deep / 2, [[-1, -1], [1, -1], [1, 1], [-1, 1]]));
  edge.holes.push(new THREE.Path(corners(across / 2 - 0.07, deep / 2 - 0.07, [[-1, -1], [-1, 1], [1, 1], [1, -1]])));
  const { mesh } = createMark(scene, flat(new THREE.ShapeGeometry(edge)), glow(0x7fd0a0, 0.85));
  mesh.position.y = 0.006;
  return mesh;
}
