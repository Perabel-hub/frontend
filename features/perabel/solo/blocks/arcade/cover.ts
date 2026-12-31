import * as THREE from "three";
import { group, put } from "@/features/perabel/games/table/stage/shapes";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { Layout } from "@/features/perabel/solo/blocks/arcade/layout";

const SIZE = 640, FONT = 'Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';

/** The countdown on the glass over the board. */
export function createCover(face: THREE.Object3D, { board }: Layout) {
  const root = group(face, [board.x, board.y, .06]), { context: c, texture } = sheet(SIZE);
  root.visible = false;
  root.userData.moves = true;
  const plane = (w: number, h: number, look: THREE.MeshBasicMaterialParameters, z: number) => {
    const made = put(root, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...look }), [0, 0, z]);
    made.castShadow = made.receiveShadow = false;
    made.renderOrder = 2;
    return made;
  };
  plane(board.w, board.h, { color: 0x050a24, opacity: .4 }, 0);
  const number = plane(board.w, board.w, { map: texture }, .01);
  let shown = 0, age = 1;
  return {
    draw(count: number) {
      if (count === shown) return;
      shown = count;
      root.visible = count > 0;
      if (!count) return;
      const middle = SIZE / 2, text = String(count);
      c.clearRect(0, 0, SIZE, SIZE);
      c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.font = `900 400px ${FONT}`;
      c.lineWidth = 26; c.strokeStyle = "#a2481c"; c.strokeText(text, middle, middle + 12);
      c.fillStyle = "#ffe07a"; c.shadowColor = "#ffb52e"; c.shadowBlur = 160; c.fillText(text, middle, middle);
      c.shadowBlur = 0;
      texture.needsUpdate = true;
      age = 0;
    },
    /** The number falls onto the glass and gives a little. */
    step(passed: number, still: boolean) {
      if (!root.visible || age >= 1) return false;
      age = Math.min(1, age + passed / 420);
      number.scale.setScalar(still ? 1 : 1 + 1.1 * Math.exp(-age * 5) * Math.cos(age * 11) * (1 - age));
      return true;
    },
  };
}
