import * as THREE from "three";
import { group, put } from "@/features/perabel/games/table/stage/shapes";
import { COLUMNS, GATE, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import { DEPTH, type Layout } from "@/features/perabel/solo/blocks/arcade/layout";

const THICK = .13;
/** The line around the place where new blocks enter. Whatever comes to rest over it ends the game. */
export function createLimit(face: THREE.Object3D, { board }: Layout) {
  const wide = GATE.to - GATE.from, top = board.y + ROWS / 2, root = group(face, [board.x - COLUMNS / 2 + (GATE.from + GATE.to) / 2, top - GATE.rows / 2, -DEPTH + .03]);
  const line = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4668).multiplyScalar(1.3), transparent: true, depthWrite: false });
  const inside = new THREE.MeshBasicMaterial({ color: 0xff4668, transparent: true, depthWrite: false });
  const sides = [[wide, THICK, 0, -GATE.rows / 2], [THICK * .7, GATE.rows, -wide / 2, 0], [THICK * .7, GATE.rows, wide / 2, 0]] as const;
  for (const [w, h, x, y] of sides) put(root, new THREE.PlaneGeometry(w, h), line, [x, y, .01]);
  put(root, new THREE.PlaneGeometry(wide, GATE.rows), inside, [0, 0, 0]);
  // The pane behind it is clear as well, so the order has to be told.
  root.traverse(object => { object.castShadow = object.receiveShadow = false; object.renderOrder = 1; });
  let seconds = 0, near = false;
  const show = () => {
    const beat = near ? .5 + .5 * Math.sin(seconds * 7) : 0;
    line.opacity = near ? .85 + .15 * beat : .8;
    inside.opacity = near ? .14 + .2 * beat : .08;
  };
  show();
  return {
    /** It gives way to the menu, which stands in the same place. */
    show(seen: boolean) { root.visible = seen; },
    /** The blocks have come close to the line. */
    warn(close: boolean) { if (close !== near) { near = close; seconds = 0; show(); } },
    step(passed: number) { if (near) { seconds += passed / 1000; show(); } return near; },
  };
}
