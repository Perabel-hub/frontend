import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { group } from "@/features/perabel/games/table/stage/shapes";
import { BLOCK_COLORS } from "@/features/perabel/solo/blocks/block-engine";

/** PETRIS, every letter built of blocks. */
const letters = ["### #.# ### #.. #..", "### #.. ##. #.. ###", "### .#. .#. .#. .#.", "##. #.# ##. #.# #.#", "# # # # #", "### #.. ### ..# ###"].map(rows => rows.split(" "));
const tones = [6, 4, 1, 5, 0, 2], LONG = letters.reduce((sum, [row]) => sum + row.length + 1, -1);
/** The name of the game as it stands over the first page. The letters fall into their places one after another. */
export function createLogo(parent: THREE.Object3D, wide: number, look: THREE.MeshPhysicalMaterialParameters, round: number) {
  const size = wide / (LONG + .7), root = group(parent, [0, 0, 0]), cube = new RoundedBoxGeometry(size * .97, size * .97, size * 1.5, 3, size * (.08 + round * .3)), place = new THREE.Matrix4();
  // Every letter stands on a thick dark edge with a pale rim, so that it reads as one piece on any background.
  const edges = [[1.36, -.55, 0xffffff, .5], [1.66, -.95, 0x141a3c, .1]].map(([wider, back, color, glow]) => ({ back, shape: new THREE.BoxGeometry(size * wider, size * wider, size * .9), made: new THREE.MeshPhysicalMaterial({ color, roughness: .35, emissive: color, emissiveIntensity: glow }) }));
  // The word is bent a little, like a smile turned over.
  const lift = letters.map((_, i) => -size * .16 * (i - 2.5) ** 2 / 2);
  let x = -LONG / 2;
  const made = letters.map((rows, at) => {
    const cells = rows.flatMap((row, y) => [...row].flatMap((cell, column) => (cell === "#" ? [[column - (row.length - 1) / 2, 2 - y]] : []))), width = rows[0].length, tone = new THREE.Color(BLOCK_COLORS[tones[at]]);
    const mesh = new THREE.InstancedMesh(cube, new THREE.MeshPhysicalMaterial({ ...look, color: tone, emissive: tone, emissiveIntensity: .3 }), cells.length);
    cells.forEach(([cx, cy], i) => mesh.setMatrixAt(i, place.makeTranslation(cx * size, cy * size, 0)));
    for (const { back, shape, made } of edges) {
      const edge = new THREE.InstancedMesh(shape, made, cells.length);
      cells.forEach(([cx, cy], i) => edge.setMatrixAt(i, place.makeTranslation(cx * size, cy * size, back * size)));
      edge.frustumCulled = false;
      mesh.add(edge);
    }
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.position.x = (x + width / 2) * size;
    x += width + 1;
    root.add(mesh);
    return mesh;
  });
  return {
    root,
    /** How far it has come, from 0 to 1. */
    turn(share: number) {
      made.forEach((mesh, i) => {
        const t = THREE.MathUtils.clamp(share * 2.1 - i * .2, 0, 1), rest = 1 - t;
        mesh.visible = t > 0;
        // A short hop when it lands
        mesh.position.y = lift[i] + rest * rest * size * 11 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * size * .35 * t;
        mesh.rotation.set(rest * -1.2, rest * (i % 2 ? .9 : -.9), (2.5 - i) * .035);
      });
    },
  };
}
