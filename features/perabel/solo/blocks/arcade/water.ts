import * as THREE from "three";
import { BLOCK_COLORS, COLUMNS, ROWS } from "@/features/perabel/solo/blocks/block-engine";
import { LEAN } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { createFilm } from "@/features/perabel/solo/blocks/arcade/film";
import { createFluid, type Drop } from "@/features/perabel/solo/blocks/arcade/fluid";
import { cellAt, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { SAND } from "@/features/perabel/solo/blocks/arcade/ocean";
import { LEDGE } from "@/features/perabel/solo/blocks/arcade/stand";

const COS = Math.cos(LEAN), SIN = Math.sin(LEAN), PULL = 66, SIZE = .15, FREE = 2.6;

/** Rows of jelly that turn into water: it swells out of the row to the front, falls like a curtain, breaks on the plank under the board and pours from there onto the sand.
 *  Everything is counted on the leaning front of the board, where the blocks lie at depth `deep`. */
export function createWater(scene: THREE.Scene, face: THREE.Object3D, area: Pane, deep: number, detailed: boolean, splash: (x: number, y: number, z: number, fast: number, sand: boolean) => void) {
  const most = detailed ? 1700 : 800, left = area.x - COLUMNS / 2, right = left + COLUMNS, top = area.y + ROWS / 2, bottom = top - ROWS;
  let landed = 0, turn = 0;
  const fluid = createFluid(most, [0, -PULL, 0], (spot, i, fall) => {
    let x = spot[i], y = spot[i + 1], z = spot[i + 2];
    // Between the poles, before the blocks and then before the plank
    if (z > FREE) { /* Before the machine nothing is in its way. */ }
    else if (y > bottom) { x = Math.min(right - SIZE, Math.max(left + SIZE, x)); z = Math.max(z, deep + .5 + SIZE); }
    else if (y > bottom - LEDGE.high) {
      // On the plank it stands for a moment, and runs over its edge.
      if (z < LEDGE.front) {
        if (fall > 16 && !(turn++ % 5)) splash(x, bottom + .1, z, fall, false);
        y = bottom + .02; z += .045;
      }
      else z = Math.max(z, LEDGE.front + SIZE);
    }
    // The sand is level, so it slopes for the leaning board.
    const under = SAND + SIZE - (y * COS + z * SIN), touched = under > 0;
    if (touched) {
      y += under * COS; z += under * SIN; landed++;
      if (fall > 12 && !(turn++ % 3)) splash(x, y, z, fall, true);
    }
    spot[i] = x; spot[i + 1] = y; spot[i + 2] = z;
    return touched;
  });
  const film = createFilm(scene, face, fluid, most, detailed), tones = BLOCK_COLORS.map(color => new THREE.Color(color).toArray() as [number, number, number]);
  return {
    /** With `leap` the water is thrown up like a crown before it falls: high in the middle, flat and wide at the sides. */
    pour(rows: { row: number; cells: number[] }[], leap = false) {
      const each = Math.min(detailed ? 58 : 32, Math.floor(most / rows.length / COLUMNS)), drops: Drop[] = [];
      for (const { row, cells } of rows) cells.forEach((kind, column) => {
        const [x, y] = cellAt(area, column, row), wait = Math.abs(column - 4.5) * .024;
        for (let i = 0; i < each; i++) {
          // Spread evenly, so that no two begin in the same place
          const [a, b, c] = [.754878, .56984, .438579].map(part => (i * part + Math.random() * .12) % 1 - .5);
          drops.push({
            x: x + a * .9, y: y + b * .9, z: deep + .6 + c * .5, wait: wait + (.5 - b) * .09 + Math.random() * .13, color: tones[Math.max(1, kind) - 1],
            // The row loses its hold in the middle first, bulges and then comes down as one heavy sheet.
            vx: a * 2.4 + (column - 4.5) * .3, vy: -2.5 + b * 4, vz: 8 + c * 5,
            // Every third drop goes up; the others carry it.
            ...(leap && i % 5 < 3 && { loft: .8, vx: (column - 4.5) * (1.3 + a) + c * 7, vy: (33 - Math.abs(column - 4.5) * 3) * (.5 + Math.random() * .65), vz: 9 + c * 9 }),
          });
        }
      });
      fluid.pour(drops);
    },
    /** One block that lay there is water from now on: it keeps its form for a moment, and then lets go from below. */
    melt(kind: number, column: number, row: number, each: number, hold: number) {
      const [x, y] = cellAt(area, column, row), drops: Drop[] = [];
      for (let i = 0; i < each; i++) {
        const [a, b, c] = [.754878, .56984, .438579].map(part => (i * part + column * .31 + row * .17) % 1 - .5);
        drops.push({ x: x + a * .8, y: y + b * .8, z: deep + .45 + c * .3, wait: 0, hold: hold * (.75 + Math.random() * .5) + (b + .5) * .1, color: tones[Math.max(1, kind) - 1], vx: a * 3 + (column - 4.5) * .35, vy: -1 + b * 2, vz: 5 + c * 6 });
      }
      fluid.pour(drops);
    },
    /** The crest of a large wave breaks over the machine and runs down before it. */
    douse() {
      const drops: Drop[] = [], many = detailed ? 1100 : 480;
      for (let i = 0; i < many; i++) { const u = (i * .754878) % 1, lump = .5 + .5 * Math.sin(u * 19) * Math.sin(u * 7 + 2); drops.push({ x: area.x + (u - .5) * 25, y: top + 1 + Math.random() * 2, z: FREE + .4 + Math.random() * 1.6, wait: (1 - lump) * .22 + Math.random() * .34, color: [.7, .95, 1], vx: (Math.random() - .5) * 5, vy: -6 - Math.random() * 9, vz: 2 + Math.random() * 6 }); }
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
    most,
    get landed() { return landed / most / 9; },
    prepare: film.prepare,
    over: film.over,
    dry: fluid.dry,
    release: film.release,
    dispose: film.dispose,
  };
}
