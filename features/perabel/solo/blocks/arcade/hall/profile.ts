import * as THREE from "three";

/** A body whose outline is given from the side. `z` points to the player. */
export function profile(points: readonly [z: number, y: number][], thick: number) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y))), round = Math.min(.22, thick / 5);
  // Drawn in x and y, then turned so that the outline runs to the player. Its edges are a little round.
  return new THREE.ExtrudeGeometry(shape, { depth: thick - round * 2, bevelEnabled: true, bevelSize: round, bevelOffset: -round, bevelThickness: round, bevelSegments: 2 }).translate(0, 0, -thick / 2 + round).rotateY(-Math.PI / 2);
}
