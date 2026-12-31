import * as THREE from "three";
import { glows, madeOf } from "@/features/perabel/games/table/stage/effects/materials";

export type Place3 = [x: number, y: number, z: number];
type Turn = { x?: number; y?: number; z?: number };

export const matte = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
/** Metal and glaze are recognised by their gloss; anything else says itself what it is made of with `madeOf`. */
export const finish = (color: number, roughness = 0.6, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  madeOf(new THREE.MeshPhysicalMaterial({ color, roughness, ...extra }), extra.metalness ? "metal" : roughness < 0.4 ? "glaze" : "plain");
export const shine = (color: number, strength = 1) => {
  const made = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) });
  return strength > 1 ? glows(made, Math.min(1, strength - 0.5)) : made;
};

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const rod = (r: number, h: number, top = r, sides = 24) => new THREE.CylinderGeometry(top, r, h, sides);
export const lathe = (points: [number, number][], sides = 48) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides);

export function put(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, [x, y, z]: Place3 = [0, 0, 0], turn: Turn = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export function group(parent: THREE.Object3D, [x, y, z]: Place3, turn = 0) {
  const made = new THREE.Group();
  made.position.set(x, y, z);
  made.rotation.y = turn;
  parent.add(made);
  return made;
}
export function tube(points: Place3[], radius: number, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed), 40, radius, 12, closed);
}
/** A table top with softly rounded edges; its upper face is at y = 0. */
export function slab(w: number, d: number, thick: number, corner: number, bevel = 0.18) {
  const x = w / 2 - bevel, y = d / 2 - bevel, r = Math.max(0.01, corner - bevel), shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y); shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r); shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y); shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r); shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const made = new THREE.ExtrudeGeometry(shape, { depth: thick - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24 });
  made.rotateX(-Math.PI / 2);
  made.translate(0, bevel - thick, 0);
  // The grain runs along the table whatever its size.
  const at = made.getAttribute("position"), uv = made.getAttribute("uv");
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 24, (at.getZ(i) + at.getY(i)) / 24);
  return made;
}
/** A flat shape with rounded corners that shows a whole picture. */
export function leaf(w: number, d: number, r: number) {
  const { PI } = Math, shape = new THREE.Shape(), a = w / 2, b = d / 2;
  shape.moveTo(-a + r, -b);
  shape.lineTo(a - r, -b); shape.absarc(a - r, -b + r, r, -PI / 2, 0, false);
  shape.lineTo(a, b - r); shape.absarc(a - r, b - r, r, 0, PI / 2, false);
  shape.lineTo(-a + r, b); shape.absarc(-a + r, b - r, r, PI / 2, PI, false);
  shape.lineTo(-a, -b + r); shape.absarc(-a + r, -b + r, r, PI, PI * 1.5, false);
  const made = new THREE.ShapeGeometry(shape, 6), uv = made.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / d + 0.5);
  return made.rotateX(-PI / 2);
}
