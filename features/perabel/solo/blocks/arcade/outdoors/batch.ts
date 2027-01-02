import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { packed, thinned } from "@/features/perabel/solo/blocks/arcade/outdoors/thin";
import type { Place3 } from "@/features/perabel/games/table/stage/shapes";

type Set = { turn?: readonly [number, number, number]; size?: number | Place3; /** A colour for this piece alone, which its material is multiplied with. */ tint?: number; /** The way in which wood has grown, for a finish that is `grained` */ along?: "x" | "y" | "z" };
const fresh = { matrix: new THREE.Matrix4(), turn: new THREE.Quaternion(), euler: new THREE.Euler(), at: new THREE.Vector3(), size: new THREE.Vector3(), tone: new THREE.Color() };

/** Collects what stands still and draws all of it that has one finish with one call for each part of the place: its middle up to `near`, its sides, and what lies before `front`, so that parts out of sight cost nothing. Every piece keeps a colour of its own. */
export function createBatch(parent: THREE.Object3D, near = 48, spare = 0, front = Infinity) {
  const parts = new Map<string, { material: THREE.Material; pieces: THREE.BufferGeometry[] }>();
  let count = 0;
  const base = new THREE.Matrix4(), local = new THREE.Matrix4();
  const batch = {
    /** Everything after this stands in a group of its own, until the next call. */
    at(place: Place3 = [0, 0, 0], turn = 0, size = 1) { base.compose(fresh.at.set(...place), fresh.turn.setFromEuler(fresh.euler.set(0, turn, 0)), fresh.size.setScalar(size)); return batch; },
    add(material: THREE.Material, shape: THREE.BufferGeometry, [x, y, z]: Place3 = [0, 0, 0], { turn = [0, 0, 0], size = 1, tint = 0xffffff, along }: Set = {}) {
      const { matrix, tone } = fresh, piece = shape.index ? shape : shape.clone(), many = piece.getAttribute("position").count, id = (++count * .618) % 1;
      if (!piece.index) piece.setIndex(Array.from({ length: many }, (_, i) => i));
      tone.set(tint);
      const own = piece.getAttribute("color"), color = new Float32Array(many * 3);
      for (let i = 0; i < many; i++) color.set(own ? [own.getX(i) * tone.r, own.getY(i) * tone.g, own.getZ(i) * tone.b] : [tone.r, tone.g, tone.b], i * 3);
      piece.setAttribute("color", new THREE.BufferAttribute(color, 3));
      if (material.userData.grained) { const p = piece.getAttribute("position"), axis = along === "x" ? 0 : along === "z" ? 2 : 1, grain = new Float32Array(many * 4); for (let i = 0; i < many; i++) grain.set([p.getComponent(i, axis) + id * 40, p.getComponent(i, (axis + 1) % 3), p.getComponent(i, (axis + 2) % 3), id], i * 4); piece.setAttribute("grain", new THREE.BufferAttribute(grain, 4)); }
      for (const name of Object.keys(piece.attributes)) if (!["position", "normal", "uv", "color", "grain"].includes(name)) piece.deleteAttribute(name);
      // Only what is painted with a picture or moves with the wind needs to know where it lies on its piece.
      if (!material.userData.drawn) piece.deleteAttribute("uv");
      else if (!piece.getAttribute("uv")) piece.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(many * 2), 2));
      const scale = typeof size === "number" ? fresh.size.setScalar(size) : fresh.size.set(...size);
      matrix.multiplyMatrices(base, local.compose(fresh.at.set(x, y, z), fresh.turn.setFromEuler(fresh.euler.set(...turn)), scale));
      piece.applyMatrix4(matrix);
      const mx = matrix.elements[12], key = `${material.id} ${Math.abs(mx) < near ? 0 : Math.sign(mx)} ${matrix.elements[14] > front}`, list = parts.get(key) ?? { material, pieces: [] };
      parts.set(key, list); list.pieces.push(spare && !material.userData.drawn ? thinned(piece, spare) : piece);
      return batch;
    },
    /** Joins everything and hands it over to the place. */
    close() {
      const made = [...parts.values()].map(({ material, pieces }) => {
        const mesh = new THREE.Mesh(packed(mergeGeometries(pieces)!), material);
        for (const piece of pieces) piece.dispose();
        mesh.userData.moves = true; parent.add(mesh);
        return mesh;
      });
      parts.clear();
      return made;
    },
  };
  return batch;
}
export type Batch = ReturnType<typeof createBatch>;
