import * as THREE from "three";
import { nearestPoint } from "@/features/perabel/games/board/scene/scene-state";

/** The longer side of the board with its margin, as for every other board. */
const LONG = 10;
/** Nine files and ten ranks. A board seen by Han is turned round. */
export function janggiLayout(flipped: boolean) {
  const width = 9, height = 10, total = 90, cell = LONG / (height + 1), across = cell * (width + 1), deep = cell * (height + 1), thickness = 0.6;
  const shown = (i: number) => (flipped ? total - 1 - i : i);
  const SMALL = 0.7, ROW = 16, gap = across / ROW, FAR = 0.52;
  return {
    width, height, total, cell, across, deep, thickness, flipped, shown,
    /** A crossing, or any place between them in files and ranks. */
    point: (i: number, y = 0) => new THREE.Vector3((shown(i) % width - (width - 1) / 2) * cell, y, (Math.floor(shown(i) / width) - (height - 1) / 2) * cell),
    place: ([x, y]: readonly [number, number], high = 0) => new THREE.Vector3(((flipped ? width - 1 - x : x) - (width - 1) / 2) * cell, high, ((flipped ? height - 1 - y : y) - (height - 1) / 2) * cell),
    nearest(at: THREE.Vector3) {
      const i = nearestPoint(at.x / cell, at.z / cell, width, height);
      return i === null ? null : shown(i);
    },
    /** From -1 at the left to 1 at the right, as the viewer sees it. */
    side: (i: number) => (shown(i) % width - 4) / 4,
    /** Where the pieces a player has taken lie, in one row before that player. */
    small: SMALL,
    tray(player: number, k: number, near: number) {
      const s = player === near ? 1 : -1;
      return new THREE.Vector3(s * (k % ROW - (ROW - 1) / 2) * gap, -thickness, s * (deep / 2 + FAR));
    },
    aside: { reach: FAR + cell * 0.46 },
    /** Keeps both rows of taken pieces in the picture, where the screen is wide and low. On a tall one `aside` does. */
    spread: (wide: boolean) => (wide ? [-1, 1] : []).map((s) => ({ x: 0, z: s * (deep / 2 + FAR), w: across * 0.9, d: cell * 0.66 })),
  };
}
export type JanggiLayout = ReturnType<typeof janggiLayout>;
