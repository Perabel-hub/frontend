import * as THREE from "three";
import { BLOCK_COLORS, COLUMNS } from "@/features/perabel/solo/blocks/block-engine";
import { meets } from "@/features/perabel/solo/blocks/arcade/kata";

/** The most blocks one clear cuts. Each mesh has room for two clears, since the last one may still be falling. */
const MOST = COLUMNS * 4, LIFE = 1.15, SLOPE = .13;
/** When the blade is at a column of the row with this number. Every second cut comes back. */
export const cutAt = (cut: number, column: number) => meets(cut) + (cut % 2 ? column - 4.5 : 4.5 - column) * 6;

/** One part of a block that was cut along a slanting line. The cut itself is bright. */
function half(over: boolean) {
  const s = over ? 1 : -1, bevel = .05, a = .485 - bevel, cut = .02 + bevel;
  const shape = new THREE.Shape([[-a, s * a], [-a, s * cut - SLOPE], [a, s * cut + SLOPE], [a, s * a]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: a * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -a);
}

/** Rows cut in two: a line of light along the blade, and halves that slide apart and tumble down in front of the board. */
export function createHalves(face: THREE.Object3D, detailed: boolean) {
  const made = new THREE.MeshPhysicalMaterial({ roughness: .32, clearcoat: detailed ? .8 : 0, clearcoatRoughness: .15 });
  const parts = [true, false].map(over => {
    const mesh = new THREE.InstancedMesh(half(over), made, MOST * 2);
    mesh.setColorAt(0, new THREE.Color());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    face.add(mesh);
    return mesh;
  });
  // A blade of light: pointed at both ends, white in the middle
  const line = new THREE.BufferGeometry(), wide = COLUMNS / 2 + 2.4;
  line.setAttribute("position", new THREE.Float32BufferAttribute([-wide, 0, 0, 0, .5, 0, 0, 0, 0, wide, 0, 0, 0, -.5, 0], 3));
  line.setAttribute("color", new THREE.Float32BufferAttribute([.2, .1, 0, .1, .04, 0, 3.4, 3.1, 2.6, .2, .1, 0, .1, .04, 0], 3));
  line.setIndex([0, 2, 1, 2, 3, 1, 0, 4, 2, 2, 4, 3]);
  const lines = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    mesh.renderOrder = 4;
    mesh.visible = false;
    face.add(mesh);
    return mesh;
  });
  type Piece = { part: number; tone: THREE.Color; wait: number; age: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; turn: number; spin: number; tip: number };
  let pieces: Piece[] = [], now = Infinity, cuts = 0;
  const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), turned = new THREE.Quaternion(), angles = new THREE.Euler(), size = new THREE.Vector3();
  return {
    cut(rows: { y: number; cells: number[] }[], middle: number, z: number) {
      now = 0;
      cuts = rows.length;
      pieces = pieces.filter(piece => piece.wait <= 0).slice(-MOST * 2);
      rows.forEach(({ y, cells }, cut) => {
        const way = cut % 2 ? 1 : -1;
        lines[cut].position.set(middle, y, .35);
        cells.forEach((kind, column) => {
          if (!kind) return;
          for (const part of [0, 1]) pieces.push({
            part, tone: new THREE.Color(BLOCK_COLORS[kind - 1]), wait: cutAt(cut, column), age: 0, x: middle - 4.5 + column, y, z,
            // The upper half slides off the way the blade went; the lower one drops after it.
            vx: way * (part ? .6 : 3.4) + Math.random() - .5, vy: part ? -.6 : 1.1, vz: (part ? 3 : 5) + Math.random() * 3.5,
            turn: 0, spin: way * (part ? -1.4 : -3.4) * (.6 + Math.random() * .8), tip: (part ? 1.5 : 3) * (Math.random() + .3),
          });
        });
      });
    },
    clear() { pieces = []; now = Infinity; },
    /** Returns whether anything still falls. */
    step(passed: number) {
      now += passed;
      const t = passed / 1000;
      lines.forEach((mesh, cut) => {
        const age = now - meets(cut) + 26, open = Math.min(1, age / 46), left = 1 - Math.max(0, age - 60) / 190;
        mesh.visible = cut < cuts && age > 0 && left > 0;
        if (!mesh.visible) return;
        const way = cut % 2 ? -1 : 1;
        mesh.scale.set(way * Math.max(.02, open) * (1 + (1 - left) * .12), .75 * left ** 2 + .05, 1);
        mesh.position.x += (way * (1 - open) * 5 - (mesh.userData.off ?? 0));
        mesh.userData.off = way * (1 - open) * 5;
        mesh.material.opacity = Math.min(1, left * 1.6);
      });
      for (const mesh of parts) mesh.count = 0;
      pieces = pieces.filter(piece => piece.age < LIFE);
      for (const piece of pieces) {
        if (piece.wait > 0) { piece.wait -= passed; if (piece.wait > 0) continue; }
        piece.age += t;
        // For a moment nothing seems to have happened.
        const held = Math.min(1, piece.age / .09) ** 2;
        piece.vy -= 38 * t * held;
        piece.x += piece.vx * t * held; piece.y += piece.vy * t * held; piece.z += piece.vz * t * held;
        piece.turn += piece.spin * t * held;
        const mesh = parts[piece.part], grown = Math.min(1, (LIFE - piece.age) * 5);
        matrix.compose(spot.set(piece.x, piece.y, piece.z), turned.setFromEuler(angles.set(piece.tip * piece.age * held, 0, piece.turn)), size.setScalar(grown));
        mesh.setMatrixAt(mesh.count, matrix);
        mesh.setColorAt(mesh.count++, piece.tone);
      }
      for (const mesh of parts) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
      return pieces.length > 0 || lines.some(mesh => mesh.visible);
    },
  };
}
