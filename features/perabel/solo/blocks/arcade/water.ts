import * as THREE from "three";
import { BLOCK_COLORS, COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import { LEAN } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { createFilm } from "@/features/perabel/solo/blocks/arcade/film";
import { createFluid, type Drop } from "@/features/perabel/solo/blocks/arcade/fluid";
import { cellAt, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { SAND } from "@/features/perabel/solo/blocks/arcade/ocean";
import { LEDGE } from "@/features/perabel/solo/blocks/arcade/stand";

const COS = Math.cos(LEAN), SIN = Math.sin(LEAN), PULL = 120, SIZE = .15;

/** Rows of jelly that turn into water: it leaps out of the row to the front and falls past everything onto the sand, so that the board is free again at once.
 *  Everything is counted on the leaning front of the board, where the blocks lie at depth `deep`. */
export function createWater(scene: THREE.Scene, face: THREE.Object3D, area: Pane, deep: number, detailed: boolean) {
  const most = detailed ? 1000 : 560, left = area.x - COLUMNS / 2, right = left + COLUMNS, top = area.y + ROWS / 2, bottom = top - ROWS;
  let landed = 0;
  const fluid = createFluid(most, [0, -PULL, 0], (spot, i) => {
    let x = spot[i], y = spot[i + 1], z = spot[i + 2];
    // Between the poles, before the blocks and then before the plank
    if (y > bottom) { x = Math.min(right - SIZE, Math.max(left + SIZE, x)); z = Math.max(z, deep + .5 + SIZE); }
    else if (y > bottom - LEDGE.high) z = Math.max(z, LEDGE.front + SIZE);
    // The sand is level, so it slopes for the leaning board.
    const under = SAND + SIZE - (y * COS + z * SIN), touched = under > 0;
    if (touched) { y += under * COS; z += under * SIN; landed++; }
    spot[i] = x; spot[i + 1] = y; spot[i + 2] = z;
    return touched;
  });
  const film = createFilm(scene, face, fluid, most, detailed), tones = BLOCK_COLORS.map(color => new THREE.Color(color).toArray() as [number, number, number]);
  return {
    pour(rows: { row: number; cells: number[] }[]) {
      const each = Math.min(40, Math.floor(most / rows.length / COLUMNS)), drops: Drop[] = [];
      for (const { row, cells } of rows) cells.forEach((kind, column) => {
        const [x, y] = cellAt(area, column, row), wait = Math.abs(column - 4.5) * .006;
        for (let i = 0; i < each; i++) {
          // Spread evenly, so that no two begin in the same place
          const [a, b, c] = [.754878, .56984, .438579].map(part => (i * part + Math.random() * .12) % 1 - .5);
          drops.push({
            x: x + a * .9, y: y + b * .9, z: deep + .6 + c * .5, wait: wait + (.5 - b) * .03 + Math.random() * .02, color: tones[Math.max(1, kind) - 1],
            // The row loses its hold and drops as one heavy sheet.
            vx: a * 2 + (column - 4.5) * .2, vy: -9 + b * 4, vz: 11 + c * 6,
          });
        }
      });
      fluid.pour(drops);
    },
    /** One drop that is never seen, so that the first picture prepares everything water needs. */
    warm(draw: () => void) {
      fluid.pour([{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, color: [1, 1, 1], wait: 9 }]);
      draw();
      fluid.dry();
    },
    /** Returns whether water still runs. */
    step(seconds: number) { landed = 0; return fluid.step(seconds); },
    /** How much of the water met the sand in the last step. */
    get landed() { return landed / most / 9; },
    prepare: film.prepare,
    over: film.over,
    dry: fluid.dry,
    dispose: film.dispose,
  };
}
