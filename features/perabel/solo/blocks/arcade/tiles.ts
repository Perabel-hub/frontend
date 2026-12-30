import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import { BLOCK_COLORS, COLUMNS, RISING, ROWS, landing, pieceCells, shapeCells, type Piece } from "@/features/perabel/solo/blocks/block-engine";
import { tile } from "@/features/perabel/solo/blocks/arcade/pictures";
import { DEPTH, type Cabinet } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { cellAt, rowTravel, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

export type Blocks = {
  board: readonly number[];
  /** Null before the first game and after the last block. */
  piece: Piece | null;
  held: number | null;
  canHold: boolean;
  queue: readonly number[];
  landed: number;
  risen: number;
};
const MOST = COLUMNS * ROWS + 40, SPARKS = 220;
/** How fast a block follows its place, and rows close up, in milliseconds. */
const FOLLOW = 26, CLOSE = 62;

/** Every block behind the glass: the board, the falling one, its shadow and the ones that wait. */
export function createTiles({ face, body }: Cabinet, layout: Layout, reducedMotion: boolean) {
  const { board: area, small } = layout, z = -DEPTH + .52;
  const cube = new RoundedBoxGeometry(.97, .97, .97, 3, .09);
  const skins = [tile(false), tile(true)];
  const kinds = BLOCK_COLORS.map((color, at) => {
    const metal = at + 1 === RISING;
    const made = new THREE.MeshPhysicalMaterial({
      color: metal ? 0xa9bbe6 : color, map: skins[Number(metal)], roughness: .3, metalness: metal ? .35 : 0, clearcoat: metal ? .2 : .8, clearcoatRoughness: .15,
      emissive: metal ? 0x7f93c8 : color, emissiveMap: skins[Number(metal)], emissiveIntensity: metal ? .42 : .8,
    });
    const mesh = new THREE.InstancedMesh(cube, made, MOST);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    face.add(mesh);
    return mesh;
  });
  // The shadow is an outline that shows where a drop would end
  const bars = [[0, .44, .92, .07], [0, -.44, .92, .07], [.44, 0, .07, .92], [-.44, 0, .07, .92]].map(([x, y, w, h]) => new THREE.BoxGeometry(w, h, .07).translate(x, y, .42));
  const outline = mergeGeometries(bars);
  bars.forEach(bar => bar.dispose());
  const ghost = new THREE.InstancedMesh(outline, new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 }), 4);
  ghost.frustumCulled = false;
  face.add(ghost);

  // Splinters, bright rows and streaks
  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), SPARKS);
  sparks.frustumCulled = false;
  sparks.count = 0;
  sparks.setColorAt(0, new THREE.Color());
  face.add(sparks);
  type Spark = { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; life: number; color: THREE.Color };
  let flying: Spark[] = [];
  const light = () => new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const flashes = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(COLUMNS, .98), light());
    mesh.visible = false;
    face.add(mesh);
    return mesh;
  });
  const streaks = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(.94, 1), light());
    mesh.visible = false;
    face.add(mesh);
    return mesh;
  });
  const points = sheet(512, 160), gain = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshBasicMaterial({ map: points.texture, transparent: true, depthTest: false }));
  gain.renderOrder = 5;
  gain.visible = false;
  face.add(gain);

  let now: Blocks | null = null, turn = "", glow = 0, shown = 0, kick = 0;
  /** How far the falling block and the rows are from their places. */
  const drift = { x: 0, y: 0 }, travel = new Float32Array(ROWS);
  const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), upright = new THREE.Quaternion(), spin = new THREE.Quaternion(), axis = new THREE.Vector3(.5, .7, .5).normalize(), size = new THREE.Vector3();

  function place(kind: number, x: number, y: number, scale = 1) {
    const mesh = kinds[kind - 1];
    mesh.setMatrixAt(mesh.count++, matrix.compose(spot.set(x, y, z), upright, size.setScalar(scale)));
  }
  function waiting(kind: number, pane: Pane, y: number, scale: number) {
    const cells = shapeCells(kind), xs = cells.map(cell => cell[0]), ys = cells.map(cell => cell[1]);
    const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    for (const [cx, cy] of cells) place(kind, pane.x + (cx - middle[0]) * scale, y - (cy - middle[1]) * scale, scale);
  }
  function lay() {
    if (!now) return;
    for (const mesh of kinds) mesh.count = 0;
    ghost.count = 0;
    now.board.forEach((kind, at) => {
      if (!kind) return;
      const row = Math.floor(at / COLUMNS), [x, y] = cellAt(area, at % COLUMNS, row);
      const from = y - travel[row];
      if (Math.abs(from - area.y) < ROWS / 2) place(kind, x, from);
    });
    if (now.piece) {
      const { piece } = now, end = landing({ board: now.board, piece } as Parameters<typeof landing>[0]);
      for (const [column, row] of pieceCells(piece)) {
        const [x, y] = cellAt(area, column, row);
        if (y + drift.y < area.y + ROWS / 2 - .3) place(piece.kind, x + drift.x, y + drift.y);
      }
      if (end.y > piece.y) {
        ghost.material.color.set(BLOCK_COLORS[piece.kind - 1]).multiplyScalar(1.3);
        for (const [column, row] of pieceCells(end)) if (row >= 0) ghost.setMatrixAt(ghost.count++, matrix.makeTranslation(...cellAt(area, column, row), z));
      }
    }
    if (now.held) waiting(now.held, layout.hold, layout.hold.y - .3, small * (now.canHold ? 1 : .82));
    const { next } = layout, step = (next.h - 1) / 5;
    now.queue.slice(0, 5).forEach((kind, at) => waiting(kind, next, next.y + next.h / 2 - 1 - step * (at + .5), small * (at ? .84 : 1)));
    for (const mesh of [...kinds, ghost]) { mesh.instanceMatrix.needsUpdate = true; mesh.visible = mesh.count > 0; }
  }
  function burst(kind: number, column: number, row: number, count: number, force: number) {
    if (!kind) return;
    const [x, y] = cellAt(area, column, row);
    for (let i = 0; i < count && flying.length < SPARKS; i++) {
      const color = new THREE.Color(BLOCK_COLORS[kind - 1]).multiplyScalar(1.6);
      flying.push({ x: x + Math.random() - .5, y: y + Math.random() - .5, z, vx: (Math.random() - .5) * 15 * force, vy: (Math.random() * 11 + 1) * force, vz: (Math.random() * 15 + 3) * force, size: .12 + Math.random() * .22, life: 1, color });
    }
  }
  function strike({ end, distance, cleared, points: won, hard }: Impact, before: Blocks) {
    const cells = pieceCells(end), old = [...before.board];
    for (const [x, y] of cells) if (y >= 0) old[y * COLUMNS + x] = end.kind;
    if (hard) {
      kick = 1;
      cells.filter(([x, y]) => !cells.some(([a, b]) => a === x && b < y)).forEach(([x, y], at) => {
        const [sx, sy] = cellAt(area, x, y), long = Math.min(distance, y + 1), streak = streaks[at];
        streak.visible = long > 0;
        streak.scale.y = Math.max(long, .01);
        streak.position.set(sx, sy + .5 + long / 2, z);
        streak.material.color.set(BLOCK_COLORS[end.kind - 1]);
      });
      glow = 1;
      const bottom = Math.max(...cells.map(([, y]) => y));
      for (const [x, y] of cells) if (y === bottom) burst(end.kind, x, y, 4, .55);
    }
    if (!cleared.length) return;
    shown = 1;
    kick = 1.5;
    cleared.forEach((row, at) => {
      flashes[at].visible = true;
      flashes[at].position.set(area.x, cellAt(area, 0, row)[1], z + .56);
      for (let x = 0; x < COLUMNS; x++) burst(old[row * COLUMNS + x], x, row, cleared.length > 2 ? 4 : 5, 1);
    });
    const c = points.context;
    c.clearRect(0, 0, 512, 160);
    c.font = "italic 900 110px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    c.lineWidth = 22; c.strokeStyle = "#2a0a4d"; c.strokeText(`+${won.toLocaleString()}`, 256, 84, 480);
    c.fillStyle = "#ffe25a"; c.fillText(`+${won.toLocaleString()}`, 256, 84, 480);
    points.texture.needsUpdate = true;
    gain.position.set(area.x, cellAt(area, 0, Math.max(3, cleared[0] - 1))[1], .6);
    gain.visible = true;
  }

  return {
    update(next: Blocks, impact: Impact | null) {
      const before = now;
      now = next;
      const { piece } = next, name = piece ? `${piece.kind} ${piece.turn} ${next.landed} ${next.held}` : "";
      if (before && next.landed === before.landed + 1 && impact && !reducedMotion) {
        strike(impact, before);
        if (impact.cleared.length) rowTravel(impact.cleared, next.risen).forEach((from, row) => { travel[row] = from; });
      } else if (!before || next.landed < before.landed) {
        travel.fill(0);
        flying = [];
      }
      if (name === turn && piece && before?.piece && !reducedMotion) {
        drift.x += before.piece.x - piece.x;
        drift.y += piece.y - before.piece.y;
      } else drift.x = drift.y = 0;
      turn = name;
      lay();
    },
    /** Moves everything on by some milliseconds. Returns whether anything still moves. */
    step(passed: number) {
      let moving = false;
      const settle = (value: number, pace: number) => {
        const left = value * Math.exp(-passed / pace);
        if (Math.abs(left) < .01) return 0;
        moving = true;
        return left;
      };
      drift.x = settle(drift.x, FOLLOW);
      drift.y = settle(drift.y, FOLLOW);
      // The rows wait until the bright ones are gone.
      if (shown < .72) for (let y = 0; y < ROWS; y++) travel[y] = settle(travel[y], CLOSE);
      const was = shown;
      shown = Math.max(0, shown - passed / 620);
      for (const flash of flashes) {
        const left = Math.max(0, (shown - .45) / .55);
        flash.material.opacity = left;
        flash.material.color.setRGB(2.4, 2.2, 1.5);
        flash.scale.set(1 + (1 - left) * .08, .25 + left * .75, 1);
        if (!left) flash.visible = false;
      }
      gain.material.opacity = Math.min(1, shown * 2.4);
      gain.position.y += passed * .0032;
      if (!shown) gain.visible = false;
      glow = Math.max(0, glow - passed / 210);
      for (const streak of streaks) { streak.material.opacity = glow * .55; if (!glow) streak.visible = false; }
      kick = kick * Math.exp(-passed / 55) < .02 ? 0 : kick * Math.exp(-passed / 55);
      body.position.y = -kick * .17;
      const t = passed / 1000;
      flying = flying.filter(one => {
        one.vy -= 34 * t; one.x += one.vx * t; one.y += one.vy * t; one.z += one.vz * t; one.life -= t * 1.25;
        return one.life > 0;
      });
      flying.forEach((one, at) => {
        sparks.setMatrixAt(at, matrix.compose(spot.set(one.x, one.y, one.z), spin.setFromAxisAngle(axis, one.life * 9), size.setScalar(one.size * Math.min(1, one.life * 2))));
        sparks.setColorAt(at, one.color);
      });
      sparks.count = flying.length;
      sparks.visible = flying.length > 0;
      sparks.instanceMatrix.needsUpdate = true;
      if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
      lay();
      return moving || was > 0 || glow > 0 || kick > 0 || flying.length > 0;
    },
  };
}
