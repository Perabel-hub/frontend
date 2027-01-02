import * as THREE from "three";
import { seeded } from "@/features/perabel/games/table/stage/textures";
import { shoreAt, WATER, type Heights } from "@/features/perabel/solo/blocks/arcade/garden/ground";
import type { Pond } from "@/features/perabel/solo/blocks/arcade/garden/pond";
import { WAY, type Wind } from "@/features/perabel/solo/blocks/arcade/outdoors/wind";

/** One leaf as a thin shell: seven lobes that bend down to their points, with a stalk. */
export function leafShape() {
  const outline: [number, number][] = [[.03, -.06], [.03, -.5], [-.03, -.5], [-.03, -.06]], lobes = [[-2.3, .5], [-1.5, .78], [-.74, .97], [0, 1.08], [.74, .97], [1.5, .78], [2.3, .5]];
  lobes.forEach(([a, r], i) => { const on = (turn: number, far: number): [number, number] => [Math.sin(turn) * far, Math.cos(turn) * far]; outline.push(on(a - .2, r * .62), on(a, r), on(a + .2, r * .62)); if (i < 6) outline.push(on((a + lobes[i + 1][0]) / 2, .27)); });
  const made = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))), p = made.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, .1 - .26 * (x * x + y * y) + .12 * Math.abs(x)); }
  made.computeVertexNormals();
  return made;
}
const AIR = 1, GROUND = 2, WET = 3, SIZE = 17;
/** Places in the row of numbers that each leaf has */
const X = 0, Y = 1, Z = 2, VX = 3, VY = 4, VZ = 5, SPIN = 6, BIG = 7, FALLS = 8, DRAG = 9, SWAY = 10, PHASE = 11, STATE = 12, AGE = 13, LASTS = 14, GUEST = 15, TURN = 16;

/** Leaves that come off the maples. Each has a size, a weight and a mind of its own: it swings from side to side as it sinks, a gust can lift it again, on the ground it rolls on, and on the pond it floats with the wind. */
export function createLeaves(parent: THREE.Object3D, look: THREE.Material, wind: Wind, heights: Heights, pond: Pond, crowns: readonly (readonly [number, number, number, number])[], detailed: boolean) {
  const many = detailed ? 420 : 110, random = seeded(4711), all = new Float32Array(many * SIZE), mesh = new THREE.InstancedMesh(leafShape(), look, many), turns = Array.from({ length: many }, () => new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6))), axes = Array.from({ length: many }, () => new THREE.Vector3(random() - .5, random() - .5, random() - .5).normalize());
  const tones = [0xe8401c, 0xf26a22, 0xc42a18, 0xf0a030, 0xd8581e, 0xf7c04a], tone = new THREE.Color();
  mesh.frustumCulled = false; mesh.userData.moves = true; parent.add(mesh);
  const floor = (x: number, z: number) => z > -46 ? .07 : z > -60.4 ? .07 : heights.at(x, z) + .1;
  function start(o: number, i: number, full = false) {
    const [cx, cy, cz, r] = crowns[Math.floor(random() * crowns.length)], a = random() * 6.283, far = Math.sqrt(random()) * r;
    all[o + X] = cx + Math.cos(a) * far; all[o + Z] = cz + Math.sin(a) * far; all[o + Y] = cy + (random() - .5) * r * .5; all[o + VX] = all[o + VY] = all[o + VZ] = 0;
    const big = random(); all[o + BIG] = .52 + big * .62; all[o + FALLS] = 2.6 + random() * 3.4 + big; all[o + DRAG] = .9 + random() * 1.7; all[o + SWAY] = 2 + random() * 5; all[o + PHASE] = random() * 50; all[o + SPIN] = .5 + random() * 3.4; all[o + STATE] = AIR; all[o + AGE] = 0; all[o + LASTS] = 9 + random() * 22; all[o + GUEST] = 0; all[o + TURN] = random() < .5 ? -1 : 1;
    if (full) { all[o + Y] = floor(all[o + X], all[o + Z]) + random() * cy; if (random() < .4) { all[o + Y] = floor(all[o + X], all[o + Z]); } }
    mesh.setColorAt(i, tone.set(tones[Math.floor(random() * tones.length)]).multiplyScalar(.75 + random() * .4));
  }
  for (let i = 0; i < many; i++) start(i * SIZE, i, true);
  const matrix = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3(), more = new THREE.Quaternion(), flat = new THREE.Quaternion(), tilt = new THREE.Euler();
  let circling = 0, next = 0;
  return {
    /** Lets leaves fly in through the open doors: a few for one row, and for four so many that they circle around the samurai. */
    gust(rows: number) {
      const come = Math.round([0, 9, 20, 54, 130][Math.min(4, rows)] * (detailed ? 1 : .45));
      circling = rows > 3 ? 4.2 : rows > 2 ? 1.6 : 0;
      for (let k = 0; k < come; k++) {
        const i = next, o = i * SIZE; next = (next + 1) % many; start(o, i);
        const s = k % 2 ? 1 : -1; all[o + X] = s * (22 + random() * 30) - 12; all[o + Y] = 5 + random() * 24; all[o + Z] = rows > 3 ? -26 - random() * 34 : -46 - random() * 22; all[o + VX] = (random() - .2) * 12; all[o + VY] = random() * 6; all[o + VZ] = 12 + random() * 16 + rows * 2; all[o + GUEST] = 1; all[o + LASTS] = 7 + random() * 5; all[o + BIG] *= 1.15;
      }
      // What lies on the ground outside is lifted once more.
      for (let i = 0; i < many; i++) { const o = i * SIZE; if (all[o + STATE] === GROUND && random() < rows * .2) { all[o + STATE] = AIR; all[o + VY] = 4 + random() * 4 * rows; all[o + VX] = 6 + random() * 8; } }
      mesh.instanceColor!.needsUpdate = true;
    },
    step(passed: number, seconds: number) {
      if (circling > 0) circling -= passed;
      for (let i = 0; i < many; i++) {
        const o = i * SIZE, phase = all[o + PHASE], turn = turns[i]; let x = all[o + X], y = all[o + Y], z = all[o + Z]; const state = all[o + STATE], blow = z > -44 ? wind.surging * .5 + .12 : wind.at(x, z);
        all[o + AGE] += passed;
        if (state === AIR) {
          // The air around it moves with the wind, rises in front of a gust and turns in small eddies.
          const swing = Math.sin(seconds * all[o + SWAY] * .55 + phase), eddy = Math.sin(x * .07 + seconds * .5 + phase * .1) * Math.cos(z * .09 - seconds * .4);
          let wx = WAY.x * blow * 9 + swing * all[o + SWAY] * .8 + eddy * 4, wz = WAY.z * blow * 9 + Math.cos(seconds * all[o + SWAY] * .41 + phase) * all[o + SWAY] * .5 + eddy * 3, wy = -all[o + FALLS] * (1 - .55 * Math.abs(swing)) + Math.max(0, blow - .75) * 7 * (.5 + eddy); 
          if (all[o + GUEST]) {
            if (circling > 0) { const dx = x, dz = (z + 12.5) * 1.9, r = Math.hypot(dx, dz) + .01, out = 15 + 5 * Math.sin(phase) - r, fast = 21 + 5 * Math.sin(phase * 3); wx = -dz / r * fast + dx / r * out * 2.4; wz = (dx / r * fast + dz / r * out * 2.4) / 1.9; wy = 3.4 * Math.sin(seconds * 1.3 + phase) + (y < 6 ? 5 : y > 28 ? -5 : 0); if (z < -42) wz = 20; }
            else { wx = Math.sin(seconds + phase) * 4; wz = z < -44 ? 9 : Math.cos(seconds * .8 + phase) * 3; }
            // Nothing flies in front of the board.
            if (z > -3.5) wz = -14;
          }
          const k = 1 - Math.exp(-passed * all[o + DRAG] * (all[o + GUEST] && circling > 0 ? 2.4 : 1)); all[o + VX] += (wx - all[o + VX]) * k; all[o + VY] += (wy - all[o + VY]) * k; all[o + VZ] += (wz - all[o + VZ]) * k;
          x += all[o + VX] * passed; y += all[o + VY] * passed; z += all[o + VZ] * passed;
          turn.multiply(more.setFromAxisAngle(axes[i], all[o + SPIN] * (.6 + blow) * (1 + .5 * swing) * passed));
          const under = floor(x, z), water = z < -62 && heights.at(x, z) < WATER;
          if (y <= (water ? WATER + .08 : under)) { y = water ? WATER + .08 : under; all[o + STATE] = water ? WET : GROUND; all[o + AGE] = 0; if (water) pond.touch(x, z, .3); }
          else if (z < -185 || Math.abs(x) > 260) { all[o + AGE] = all[o + LASTS]; all[o + STATE] = GROUND; }
        } else {
          // It comes to lie flat; a strong gust rolls it along or takes it up again.
          flat.setFromEuler(tilt.set(-1.5708 + Math.sin(phase) * .2, 0, phase, "YXZ")); turn.slerp(flat, 1 - Math.exp(-passed * 5));
          if (state === WET) { const drift = .5 + blow * 1.3, nx = x + WAY.x * drift * passed, nz = z + (WAY.z * drift + Math.sin(seconds * .2 + phase) * .5) * passed; if (shoreAt(nx, nz) < -.6) { x = nx; z = nz; } y = WATER + .08 + Math.sin(seconds * 1.4 + phase) * .03; }
          else if (blow > 1.15 && all[o + GUEST] === 0 && Math.sin(phase * 7 + seconds * 3) > .8) { if (blow > 1.5) { all[o + STATE] = AIR; all[o + VY] = 5 + blow * 2; all[o + VX] = 8; } else { x += WAY.x * blow * 5 * passed; z += WAY.z * blow * 5 * passed; y = floor(x, z) + .25; turn.multiply(more.setFromAxisAngle(axes[i], 7 * passed)); } }
          if (all[o + AGE] > all[o + LASTS]) { start(o, i); mesh.instanceColor!.needsUpdate = true; x = all[o + X]; y = all[o + Y]; z = all[o + Z]; }
        }
        all[o + X] = x; all[o + Y] = y; all[o + Z] = z;
        // It grows out of the crown, and is gone before it is used again.
        const shown = all[o + STATE] === AIR ? Math.min(1, all[o + AGE] * 2 + .15) : Math.min(1, Math.max(0, all[o + LASTS] - all[o + AGE]) / 1.4);
        mesh.setMatrixAt(i, matrix.compose(at.set(x, y, z), turn, size.setScalar(all[o + BIG] * shown)));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
export type Leaves = ReturnType<typeof createLeaves>;
