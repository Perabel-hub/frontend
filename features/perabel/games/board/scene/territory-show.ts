import { clock as showClock } from "@/features/perabel/shared/effects/clock";
import * as THREE from "three";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import type { SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { countTiming } from "@/features/perabel/games/board/show-timing";

const POP_MS = 320, WAVE_MS = 520;
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

/** Whose land is whose in Go: a small tile on every point, laid one after another while the points are counted. */
export function createTerritoryShow(scene: THREE.Scene, own: (materials: THREE.Material[]) => void, { cell, total, width, pieces, point }: BoardLayout) {
  const high = 0.05, shape = new THREE.CylinderGeometry(cell * 0.2, cell * 0.235, high, 4).rotateY(Math.PI / 4);
  const tiles = [0x060607, 0xf6efe0].map(color => {
    const mesh = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true }), total);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  });
  own(tiles.map(tile => tile.material as THREE.Material));
  const dummy = new THREE.Object3D();
  let state: Pick<SceneState, "board" | "territory" | "cheer"> = { board: [] }, start = 0, cheered = 0, done = true;
  /** The tiles and stones of the winner rise in one wave from the left to the right. */
  const wave = (i: number, now: number) => {
    const t = (now - cheered - (i % width) * (900 / width)) / WAVE_MS;
    return t > 0 && t < 1 ? Math.sin(t * Math.PI) * cell * 0.5 : 0;
  };
  let clock = 0;
  function draw(now: number) {
    clock = now;
    tiles.forEach((tile, side) => {
      const land = state.territory?.[side] ?? [];
      tile.count = land.length;
      land.forEach((i, k) => {
        const t = done ? 1 : THREE.MathUtils.clamp((now - start - k / land.length * (countTiming.land - POP_MS)) / POP_MS, 0, 1);
        // A stone that is thought to be dead keeps lying there until both agree, so its tile lies on top.
        const rest = (state.board[i] ? pieces.lift * 2 : 0) + high / 2;
        dummy.position.copy(point(i, rest + (1 - t) * cell * 0.9 + (state.cheer === side && !done ? wave(i, now) : 0)));
        dummy.scale.setScalar(t ? Math.max(0.001, back(t)) : 0.001);
        dummy.updateMatrix();
        tile.setMatrixAt(k, dummy.matrix);
      });
      tile.instanceMatrix.needsUpdate = true;
    });
    if (now > start + countTiming.land && now > cheered + 900 + WAVE_MS) done = true;
  }
  return {
    show(next: SceneState, live: boolean) {
      const now = showClock.now(), laid = live && !!next.counting && !!next.territory && !state.territory, cheer = live && next.cheer !== undefined && state.cheer === undefined;
      if (laid) start = now;
      if (cheer) cheered = now;
      if (laid || cheer) done = false;
      else if (!next.territory || !next.counting) done = true;
      state = next;
      draw(now);
    },
    lift: (i: number) => (!done && state.cheer !== undefined && state.board[i] === (state.cheer ? "w" : "b") ? wave(i, clock) : 0),
    step(now: number) {
      if (done) return false;
      draw(now);
      return true;
    },
  };
}
