import { clock } from "@/features/perabel/shared/effects/clock";
import * as THREE from "three";
import type { BoardLayout } from "@/features/perabel/games/board/scene/board-layout";
import type { SceneState } from "@/features/perabel/games/board/scene/scene-state";
import { threatTiming } from "@/features/perabel/games/board/show-timing";
import { createMarks, flat, glow, ring } from "@/features/perabel/games/table/stage/marks";

const MOST = 16, POP_MS = 260;
const ease = (t: number) => 1 - (1 - t) ** 3;
const part = (passed: number, start: number, long: number) => THREE.MathUtils.clamp((passed - start) / long, 0, 1);

/** An attacked king: it jumps, arrows show who attacks it and, for a mate, every way out is crossed off. */
export function createThreatShow(scene: THREE.Scene, { game, cell, pieces, point }: BoardLayout) {
  // Janggi pieces are flat, so signs lie on top of them; between tall chessmen they lie on the board.
  const top = game === "janggi" ? pieces.height("K") * 1.1 + 0.03 : 0.022;
  const place = (geometry: THREE.BufferGeometry, material: THREE.Material, order: number) => Array.from({ length: MOST }, () => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  });
  const shape = (points: number[][]) => flat(new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))));
  const shaft = shape([[0, -0.5], [1, -0.5], [1, 0.5], [0, 0.5]]), head = shape([[0, -0.5], [1, 0], [0, 0.5]]);
  const edges = place(shaft, glow(0x5e0d05), 2), cores = place(shaft, glow(0xff5a36), 3);
  const headEdges = place(head, glow(0x5e0d05), 2), headCores = place(head, glow(0xff5a36), 3);
  const guards = place(shaft, glow(0xff8a5c, 0.75), 2);
  const bar = (wide: number, long: number) => [Math.PI / 4, -Math.PI / 4].map(turn => flat(new THREE.PlaneGeometry(cell * long, cell * wide).rotateZ(turn)));
  const crosses = [...bar(0.19, 0.74).map(each => place(each, glow(0x4a0a04), 4)), ...bar(0.115, 0.66).map(each => place(each, glow(0xff4a2a), 5))];
  const rims = createMarks(scene, ring(cell * 0.5, cell * 0.585), glow(0xff5a36), MOST * 2);

  let shown: SceneState["threat"], start = 0, escaped = 0, done = true, hop = 0;

  /** Lays a bar from one place towards another, `t` being how much of it is drawn. */
  function lay(mesh: THREE.Mesh, from: number, to: number, { t, wide, y, gap, short = 0 }: { t: number; wide: number; y: number; gap: number; short?: number }) {
    const a = point(from, y), b = point(to, y), way = b.clone().sub(a), length = way.length() - gap * 2, along = way.normalize();
    mesh.visible = t > 0;
    mesh.position.copy(a).addScaledVector(along, gap);
    mesh.rotation.y = -Math.atan2(along.z, along.x);
    mesh.scale.set(Math.max(0.001, (length - short) * t), 1, wide);
    return { along, length, a };
  }
  function draw(now: number) {
    for (const meshes of [edges, cores, headEdges, headCores, guards, ...crosses]) for (const mesh of meshes) mesh.visible = false;
    hop = 0;
    if (!shown) { rims([]); return; }
    const passed = done ? Infinity : now - start - threatTiming.land, { king, attackers, escapes } = shown;
    const t = part(passed, 0, threatTiming.hop);
    if (t > 0 && t < 1) hop = Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t) * cell * 0.5;
    const drawn = ease(part(passed, 0, threatTiming.arrow));
    attackers.slice(0, MOST).forEach((from, k) => {
      const tip = cell * 0.42, gap = cell * 0.5;
      for (const [body, end, wide, y, more] of [[edges[k], headEdges[k], 0.22, 0, 0.07], [cores[k], headCores[k], 0.12, 0.004, 0]] as const) {
        const { along, length, a } = lay(body, from, king, { t: drawn, wide: cell * wide, y: top + y, gap, short: tip });
        end.visible = drawn > 0;
        end.position.copy(a).addScaledVector(along, gap + Math.max(0, length - tip) * drawn - cell * more * 0.6);
        end.rotation.y = body.rotation.y;
        end.scale.set(tip + cell * more * 1.6, 1, cell * (0.44 + more * 2));
      }
    });
    const since = done ? Infinity : now - escaped, busy = new Set(drawn > 0 ? attackers : []);
    escapes.slice(0, MOST).forEach(({ at, by }, k) => {
      const pop = part(since, k * threatTiming.escape, POP_MS);
      if (!pop) return;
      for (const cross of crosses) {
        cross[k].visible = true;
        cross[k].position.copy(point(at, top + 0.012));
        cross[k].scale.setScalar(1 + (1 - ease(pop)) * 0.9);
      }
      if (by.length) { lay(guards[k], by[0], at, { t: ease(pop), wide: cell * 0.055, y: top + 0.002, gap: cell * 0.42 }); busy.add(by[0]); }
    });
    rims([...busy].map(i => point(i, 0.013)));
    const last = Math.max(threatTiming.land + Math.max(threatTiming.hop, threatTiming.arrow) + start, escapes.length ? escaped + escapes.length * threatTiming.escape + POP_MS : 0);
    if (now > last) done = true;
  }
  return {
    show(next: SceneState["threat"], live: boolean) {
      const same = shown && next && shown.king === next.king && String(shown.attackers) === String(next.attackers), now = clock.now();
      if (!same) start = now;
      if (!same || !shown?.escapes.length) escaped = now;
      shown = next;
      done = !live || !next;
      draw(now);
    },
    /** How far the attacked king has jumped off the board. */
    lift: (i: number) => (shown?.king === i ? hop : 0),
    step(now: number) {
      if (done) return false;
      draw(now);
      return true;
    },
  };
}
