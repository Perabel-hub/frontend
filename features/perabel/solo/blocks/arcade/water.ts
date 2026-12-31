import * as THREE from "three";
import { BLOCK_COLORS, COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import { LEAN } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { createFilm } from "@/features/perabel/solo/blocks/arcade/film";
import { createFluid, type Drop } from "@/features/perabel/solo/blocks/arcade/fluid";
import { cellAt, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { SAND } from "@/features/perabel/solo/blocks/arcade/sea";
import { LEDGE } from "@/features/perabel/solo/blocks/arcade/stand";

const COS = Math.cos(LEAN), SIN = Math.sin(LEAN), PULL = 28, SIZE = .15;

/** Rows of jelly that turn into water: it gushes out of the board, runs down over the blocks below and falls on the sand.
 *  Everything is counted on the leaning front of the board, where the blocks lie at depth `deep`. */
export function createWater(scene: THREE.Scene, face: THREE.Object3D, area: Pane, deep: number, taken: Uint8Array, detailed: boolean) {
  const most = detailed ? 900 : 560, left = area.x - COLUMNS / 2, right = left + COLUMNS, top = area.y + ROWS / 2, bottom = top - ROWS;
  const at = (column: number, row: number) => column >= 0 && column < COLUMNS && row >= 0 && row < ROWS && taken[row * COLUMNS + column] === 1;
  let landed = 0;
  const fluid = createFluid(most, [0, -PULL * COS, -PULL * SIN], (spot, i) => {
    let x = spot[i], y = spot[i + 1], z = spot[i + 2];
    if (y > bottom && y < top && z < deep + 1.1) {
      // Between the poles, before the pane
      if (x > left - .5 && x < right + .5) {
        x = Math.min(right - SIZE, Math.max(left + SIZE, x));
        z = Math.max(z, deep - .5 + SIZE);
      }
      const column = Math.floor(x - left), row = Math.floor(top - y);
      if (z < deep + .5 + SIZE && at(column, row)) {
        // The shortest free way out of a block: over it, to a side or to the front
        const inside = x - left - column, ways: [number, number][] = [[deep + .5 + SIZE - z, 0]];
        if (!at(column, row - 1)) ways.push([top - row - y + .02, 1]);
        if (!at(column - 1, row) && column) ways.push([inside, 2]);
        if (!at(column + 1, row) && column < COLUMNS - 1) ways.push([1 - inside, 3]);
        const [by, way] = ways.reduce((best, one) => (one[0] < best[0] ? one : best));
        if (way === 0) z += by; else if (way === 1) y += by; else x += way === 2 ? -by : by;
      }
    }
    const edge = bottom - LEDGE.high;
    if (y <= bottom + SIZE && y > edge - SIZE && z < LEDGE.front + SIZE && x > left - LEDGE.beside && x < right + LEDGE.beside) {
      if (bottom + SIZE - y < LEDGE.front + SIZE - z) { y = bottom + SIZE; z += .05; } else z = LEDGE.front + SIZE;
    }
    // The sand is level, so it slopes for the leaning board.
    const under = SAND + SIZE - (y * COS + z * SIN), touched = under > 0;
    if (touched) { y += under * COS; z += under * SIN; landed++; }
    spot[i] = x; spot[i + 1] = y; spot[i + 2] = z;
    return touched;
  });
  const film = createFilm(scene, face, fluid, most), tones = BLOCK_COLORS.map(color => new THREE.Color(color).toArray() as [number, number, number]);
  return {
    pour(rows: { row: number; cells: number[] }[]) {
      const each = Math.min(38, Math.floor(most / rows.length / COLUMNS)), drops: Drop[] = [], force = 1 + rows.length * .16;
      for (const { row, cells } of rows) cells.forEach((kind, column) => {
        const [x, y] = cellAt(area, column, row), wait = Math.abs(column - 4.5) * .013;
        for (let i = 0; i < each; i++) {
          // Spread evenly, so that no two begin in the same place
          const [a, b, c] = [.754878, .56984, .438579].map(part => (i * part + Math.random() * .12) % 1 - .5);
          drops.push({
            x: x + a * .9, y: y + b * .9, z: deep + c * .9, wait: wait + Math.random() * .09, color: tones[Math.max(1, kind) - 1],
            // It rises as one crest and then comes down; only a little of it sprays.
            vx: a * 2 + (column - 4.5) * .3, vy: (7.5 + Math.sin(x * 1.3 + row) * 2 + b * 3) * force, vz: (3 + c * 2.5) * force,
          });
        }
      });
      fluid.pour(drops);
    },
    /** Returns whether water still runs. */
    step(seconds: number) { landed = 0; return fluid.step(seconds); },
    /** How much of the water met the sand in the last step. */
    get landed() { return landed / most / 9; },
    prepare: film.prepare,
    dry: fluid.dry,
    dispose: film.dispose,
  };
}
