import * as THREE from "three";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import { goldFlecks, winLineAt, winTiming } from "@/features/perabel/games/board/win-timing";
import { createMarks, flat, glow, ring } from "@/features/perabel/games/table/stage/marks";

const FLECKS = 7, FLECK_MS = 900, SHADE_MS = 400;
const PALE = new THREE.Color(0xfff0c0), AMBER = new THREE.Color(0xa85f10);
const ease = (t: number) => t * t * (3 - 2 * t);

/** A long blade that is pointed at both ends, one unit long and one unit wide. */
function blade() {
  const shape = new THREE.Shape([[0, 0], [0.2, 0.5], [0.8, 0.5], [1, 0], [0.8, -0.5], [0.2, -0.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  return flat(new THREE.ShapeGeometry(shape));
}

/** Five in a row: the stones answer one after another, a golden line runs through them and flecks of gold jump off. */
export function createWinShow(scene: THREE.Scene, { cell, across, deep, pieces, point }: BoardLayout) {
  const top = pieces.height("b");
  const place = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const rims = createMarks(scene, ring(cell * 0.475, cell * 0.545), glow(0xe9b03c), 9);
  const edge = place(blade(), glow(0xa86a12)), core = place(blade(), glow(0xffe08a));
  core.renderOrder = edge.renderOrder + 1;
  // Everything but the five stones steps back: a shade with a hole over each of them.
  const shadeFinish = new THREE.MeshBasicMaterial({ color: 0x1a0f06, transparent: true, opacity: 0, depthWrite: false });
  const shade = place(new THREE.BufferGeometry(), shadeFinish);
  shade.position.y = top + 0.015;
  const flecks = new THREE.InstancedMesh(flat(new THREE.CircleGeometry(1, 4)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 9 * FLECKS);
  flecks.frustumCulled = false;
  flecks.count = 0;
  scene.add(flecks);

  let row: number[] = [], start = 0, done = true;
  const lifts = new Map<number, number>();
  const dummy = new THREE.Object3D();

  function draw(now: number) {
    const passed = done ? Infinity : now - start, n = row.length;
    lifts.clear();
    if (!n) { rims([]); edge.visible = core.visible = shade.visible = false; flecks.count = 0; return; }
    row.forEach((i, k) => {
      const t = (passed - winTiming.start - k * winTiming.step) / winTiming.hop;
      if (t > 0 && t < 1) lifts.set(i, Math.sin(t * Math.PI) * cell * 0.55);
    });
    rims(row.filter((_, k) => passed > winTiming.start + k * winTiming.step + winTiming.hop * 0.8).map(i => point(i, 0.014)));
    const drawn = ease(THREE.MathUtils.clamp((passed - winLineAt(n)) / winTiming.line, 0, 1));
    const from = point(row[0], top + 0.03), span = point(row[n - 1], top + 0.03).sub(from), along = span.clone().normalize();
    from.addScaledVector(along, -cell * 0.62);
    for (const [mesh, wide, up] of [[edge, 0.17, 0], [core, 0.084, 0.004]] as const) {
      mesh.visible = drawn > 0;
      mesh.position.copy(from).setY(from.y + up);
      mesh.rotation.y = -Math.atan2(span.z, span.x);
      mesh.scale.set(Math.max(0.001, (span.length() + cell * 1.24) * drawn), 1, cell * wide);
    }
    // The shade leaves again at the end, so that the whole board can be looked through.
    const coming = THREE.MathUtils.clamp(passed / SHADE_MS, 0, 1), going = THREE.MathUtils.clamp((passed - winTiming.result) / SHADE_MS, 0, 1);
    shadeFinish.opacity = 0.42 * ease(coming) * (1 - ease(going));
    shade.visible = shadeFinish.opacity > 0.002;
    let count = 0;
    row.forEach((i, k) => goldFlecks(k, FLECKS).forEach(({ x, y, turn, size, dark }) => {
      const t = (passed - winTiming.start - k * winTiming.step - winTiming.hop * 0.4) / FLECK_MS;
      if (t <= 0 || t >= 1) return;
      const out = 1 - (1 - t) ** 2;
      dummy.position.copy(point(i, top)).add(new THREE.Vector3(x * cell * out, cell * (3.4 * t - 3.1 * t * t), y * cell * out));
      dummy.rotation.set(turn * t / 40, turn * t / 60, turn * t / 50);
      dummy.scale.setScalar(size * cell * 0.75 * Math.min(1, (1 - t) * 3));
      dummy.updateMatrix();
      flecks.setColorAt(count, dark ? AMBER : PALE);
      flecks.setMatrixAt(count++, dummy.matrix);
    }));
    flecks.count = count;
    flecks.instanceMatrix.needsUpdate = true;
    if (flecks.instanceColor) flecks.instanceColor.needsUpdate = true;
    if (passed > winTiming.result + SHADE_MS) done = true;
  }
  function cover() {
    const outline = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector2(x * across / 2, z * deep / 2)));
    for (const i of row) {
      const { x, z } = point(i);
      outline.holes.push(new THREE.Path().absarc(x, -z, cell * 0.5, 0, 2 * Math.PI, true));
    }
    shade.geometry.dispose();
    shade.geometry = flat(new THREE.ShapeGeometry(outline, 24));
  }
  return {
    /** Shows the row at once, or lets it come after the last stone. */
    show(cells: number[], live: boolean) {
      row = [...cells].sort((a, b) => a - b).slice(0, 9);
      done = !live || !row.length;
      start = performance.now();
      if (row.length) cover();
      draw(start);
    },
    /** How far the stone at this place is off the board. */
    lift: (i: number) => lifts.get(i) ?? 0,
    step(now: number) {
      if (done) return false;
      draw(now);
      return true;
    },
  };
}
