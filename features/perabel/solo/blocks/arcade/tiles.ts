import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import { BLOCK_COLORS, COLUMNS, ROWS, landing, pieceCells, shapeCells, type Piece } from "@/features/perabel/solo/blocks/block-engine";
import { createHard, createJelly } from "@/features/perabel/solo/blocks/arcade/bricks";
import { DEPTH, type Cabinet } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { cellAt, rowTravel, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { createHalves, cutAt } from "@/features/perabel/solo/blocks/arcade/halves";
import { clearAfter } from "@/features/perabel/solo/blocks/arcade/kata";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";
import { createWater } from "@/features/perabel/solo/blocks/arcade/water";
import { createWobble } from "@/features/perabel/solo/blocks/arcade/wobble";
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
/** The name of a technique, and what made it worth more. */
export type Call = { name: string; extra: string };
const MOST = COLUMNS * ROWS + 40, SPARKS = 320;
/** How fast a block follows its place, and rows close up, in milliseconds. */
const FOLLOW = 26, CLOSE = 62;
/** Jelly melts and runs off in this time, before the rows above come down. */
const MELT = 440;
/** Chips of wood, and sparks from the blade. */
const WOOD = new THREE.Color(0xb07c44), EMBER = new THREE.Color(0xffb04a).multiplyScalar(2.6);

type Options = {
  reducedMotion: boolean;
  blocks: Skin["blocks"];
  detailed: boolean;
  /** Rows at these heights of the world are to be cut. */
  onCut?: (heights: number[]) => void;
};

/** Every block on the board: those that lie, the falling one, its shadow and the ones that wait. */
export function createTiles(scene: THREE.Scene, { face, body, blaze, soak }: Cabinet, layout: Layout, { reducedMotion, blocks, detailed, onCut }: Options) {
  const { board: area, small } = layout, z = -DEPTH + .52, wet = blocks === "jelly";
  const bricks = wet ? createJelly(face, MOST, detailed ? .74 : .92) : createHard(face, MOST, blocks === "lacquer");
  const halves = blocks === "lacquer" ? createHalves(face, detailed) : null;
  // Jelly trembles: one net of springs for everything that lies, and one for the falling block.
  const lying = createWobble(COLUMNS, ROWS, { fixed: true }), loose = createWobble(4, 4, { fixed: false }), corners: number[] = [];
  /** Which cells are taken in the picture, where rows may still be on their way down. */
  const taken = new Uint8Array(COLUMNS * ROWS);
  const water = wet ? createWater(scene, face, area, z, taken, detailed) : null;
  // The shadow is an outline that shows where a drop would end
  const bars = [[0, .44, .92, .07], [0, -.44, .92, .07], [.44, 0, .07, .92], [-.44, 0, .07, .92]].map(([x, y, w, h]) => new THREE.BoxGeometry(w, h, .07).translate(x, y, .42));
  const outline = mergeGeometries(bars);
  bars.forEach(bar => bar.dispose());
  const ghost = new THREE.InstancedMesh(outline, new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 }), 4);
  ghost.frustumCulled = false;
  face.add(ghost);

  // Splinters, bright rows and streaks
  const sparks = new THREE.InstancedMesh(wet ? new THREE.IcosahedronGeometry(.6, 1) : halves ? new THREE.BoxGeometry(2, .3, .5) : new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), SPARKS);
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
  // Points and the name of a technique, called out over the board
  const points = sheet(1024, 512), gain = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 4.9), new THREE.MeshBasicMaterial({ map: points.texture, transparent: true, depthTest: false }));
  gain.renderOrder = 5;
  gain.visible = false;
  face.add(gain);
  // Rings of light around a block that was spun into its place
  const rings = [0, 1].map(() => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(1.6, .09, 8, 56), light());
    mesh.visible = false;
    face.add(mesh);
    return mesh;
  });

  let now: Blocks | null = null, turn = "", glow = 0, shown = 0, kick = 0, said = 0, long = 1, whirl = 0, sparked = 0;
  /** Full rows on their way out, for how many milliseconds they have been leaving, and when they are gone. */
  let leaving: { row: number; cells: number[] }[] = [], left = 0, gone = 0;
  /** How far the falling block and the rows are from their places. */
  const drift = { x: 0, y: 0 }, travel = new Float32Array(ROWS);
  const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), spin = new THREE.Quaternion(), axis = new THREE.Vector3(.5, .7, .5).normalize(), size = new THREE.Vector3();

  const place = (kind: number, x: number, y: number, scale = 1, pulled?: readonly number[]) => bricks.place(kind, x, y, z, scale, pulled);
  function waiting(kind: number, pane: Pane, y: number, scale: number) {
    const cells = shapeCells(kind), xs = cells.map(cell => cell[0]), ys = cells.map(cell => cell[1]);
    const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    for (const [cx, cy] of cells) place(kind, pane.x + (cx - middle[0]) * scale, y - (cy - middle[1]) * scale, scale);
  }
  function lay() {
    if (!now) return;
    bricks.begin();
    taken.fill(0);
    ghost.count = 0;
    now.board.forEach((kind, at) => {
      if (!kind) return;
      const row = Math.floor(at / COLUMNS), [x, y] = cellAt(area, at % COLUMNS, row);
      const from = y - travel[row];
      if (Math.abs(from - area.y) >= ROWS / 2) return;
      place(kind, x, from, 1, wet ? lying.corners(at % COLUMNS, row, corners) : undefined);
      taken[Math.max(0, Math.min(ROWS - 1, Math.round(row + travel[row]))) * COLUMNS + at % COLUMNS] = 1;
    });
    leaving.forEach(({ row, cells }, at) => cells.forEach((kind, column) => {
      const [x, y] = cellAt(area, column, row);
      if (!kind) return;
      if (halves) { if (left < cutAt(at, column)) place(kind, x, y); return; }
      // Jelly sinks into itself and spreads before it is gone.
      const soft = Math.max(0, left / MELT * 2.1 - Math.abs(column - 4.5) * .09);
      if (soft < 1) place(kind, x, y - soft * .32, 1 - soft * .7, [-.2 * soft, -.42 * soft, .2 * soft, -.42 * soft, -.34 * soft, 0, .34 * soft, 0]);
    }));
    if (now.piece) {
      const { piece } = now, end = landing({ board: now.board, piece } as Parameters<typeof landing>[0]);
      for (const [column, row] of pieceCells(piece)) {
        const [x, y] = cellAt(area, column, row);
        if (y + drift.y < area.y + ROWS / 2 - .3) place(piece.kind, x + drift.x, y + drift.y, 1, wet ? loose.corners(column - piece.x, row - piece.y, corners) : undefined);
      }
      if (end.y > piece.y) {
        ghost.material.color.set(BLOCK_COLORS[piece.kind - 1]).multiplyScalar(1.3);
        for (const [column, row] of pieceCells(end)) if (row >= 0) ghost.setMatrixAt(ghost.count++, matrix.makeTranslation(...cellAt(area, column, row), z));
      }
    }
    if (now.held) waiting(now.held, layout.hold, layout.hold.y - .3, small * (now.canHold ? 1 : .82));
    const { next } = layout, step = (next.h - 1) / 5;
    now.queue.slice(0, 5).forEach((kind, at) => waiting(kind, next, next.y + next.h / 2 - 1 - step * (at + .5), small * (at ? .84 : 1)));
    bricks.end();
    ghost.instanceMatrix.needsUpdate = true;
    ghost.visible = ghost.count > 0;
  }
  /** The blocks of all cut rows in the order in which the blade meets them. */
  const across = (n: number) => (Math.floor(n / COLUMNS) % 2 ? n % COLUMNS : COLUMNS - 1 - n % COLUMNS);
  function burst(kind: number | THREE.Color, column: number, row: number, count: number, force: number) {
    if (!kind) return;
    const [x, y] = cellAt(area, column, row);
    for (let i = 0; i < count && flying.length < SPARKS; i++) {
      const color = typeof kind === "number" ? new THREE.Color(BLOCK_COLORS[kind - 1]).multiplyScalar(1.6) : kind;
      flying.push({ x: x + Math.random() - .5, y: y + Math.random() - .5, z, vx: (Math.random() - .5) * 15 * force, vy: (Math.random() * 11 + 1) * force, vz: (Math.random() * 15 + 3) * force, size: .12 + Math.random() * .22, life: 1, color });
    }
  }
  function say(won: number, call: Call | null, row: number, kind: number) {
    const c = points.context, big = call ? 128 : 110;
    c.clearRect(0, 0, 1024, 512);
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const write = (text: string, y: number, size: number, color: string, edge: string) => {
      c.font = `italic 900 ${size}px Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", Arial, sans-serif`;
      c.lineWidth = size * .2; c.strokeStyle = edge; c.strokeText(text, 512, y, 960);
      c.fillStyle = color; c.fillText(text, 512, y, 960);
    };
    const edge = wet ? "#053a63" : halves ? "#4a0d10" : "#2a0a4d";
    if (call) {
      write(call.name, 150, big, "#ffffff", BLOCK_COLORS[kind - 1]);
      if (call.extra) write(call.extra, 412, 62, halves ? "#ffd9a0" : "#9ff3ff", edge);
    }
    write(`+${won.toLocaleString()}`, call ? 296 : 256, call ? 108 : big, "#ffe25a", edge);
    points.texture.needsUpdate = true;
    gain.position.set(area.x, cellAt(area, 0, Math.min(ROWS - 4, Math.max(3, row - 2)))[1], .7);
    gain.visible = true;
    said = 1;
    long = call ? 1500 : 640;
  }
  function strike({ end, distance, cleared, points: won, hard, spin }: Impact, before: Blocks, call: Call | null) {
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
      for (const [x, y] of cells) if (y === bottom) burst(end.kind, x, y, wet ? 2 : 4, wet ? .3 : .55);
    }
    if (wet) {
      // The blow runs down through everything that lies below.
      const middle = cells.reduce((sum, [x]) => sum + (x + .5) / 4, 0), hit = hard ? 11 : 4.5;
      lying.fill((column, row) => !!old[row * COLUMNS + column]);
      lying.push((column, row) => cells.some(([x, y]) => (column === x || column === x + 1) && (row === y || row === y + 1)) ? [(column - middle) * hit * .3, -hit] : [0, 0]);
    }
    if (call) blaze();
    if (spin) {
      whirl = 1;
      const middle = cells.reduce((sum, [x, y]) => [sum[0] + x / 4, sum[1] + y / 4], [0, 0]), [x, y] = cellAt(area, middle[0], middle[1]);
      for (const ring of rings) { ring.position.set(x, y, .2); ring.material.color.set(BLOCK_COLORS[end.kind - 1]).multiplyScalar(2); ring.visible = true; }
      // Sparks leave on a spiral.
      for (let i = 0; i < 48 && flying.length < SPARKS; i++) {
        const turn = i / 48 * Math.PI * 4, away = .5 + i / 48 * 1.4;
        flying.push({ x: x + Math.cos(turn) * away, y: y + Math.sin(turn) * away, z: .1, vx: -Math.sin(turn) * 11 + Math.cos(turn) * 5, vy: Math.cos(turn) * 11 + Math.sin(turn) * 5 + 5, vz: 3 + i % 5, size: .16 + (i % 4) * .05, life: 1, color: new THREE.Color(i % 3 ? BLOCK_COLORS[end.kind - 1] : 0xffffff).multiplyScalar(1.7) });
      }
    }
    if (cleared.length || spin) say(won, call, cleared[0] ?? Math.min(...cells.map(([, y]) => y)), end.kind);
    if (!cleared.length) return;
    shown = 1;
    kick = spin || cleared.length > 3 ? 2.6 : 1.5;
    if (water || halves) {
      leaving = cleared.map(row => ({ row, cells: old.slice(row * COLUMNS, (row + 1) * COLUMNS) }));
      left = 0;
      gone = water ? MELT : clearAfter(cleared.length);
      water?.pour(leaving);
      if (halves) {
        halves.cut(leaving.map(({ row, cells }) => ({ y: cellAt(area, 0, row)[1], cells })), area.x, z);
        face.updateWorldMatrix(true, false);
        onCut?.(cleared.map(row => face.localToWorld(spot.set(area.x, cellAt(area, 0, row)[1], 0)).y));
        sparked = 0;
      }
      return;
    }
    cleared.forEach((row, at) => {
      flashes[at].visible = true;
      flashes[at].position.set(area.x, cellAt(area, 0, row)[1], z + .56);
      for (let x = 0; x < COLUMNS; x++) burst(old[row * COLUMNS + x], x, row, cleared.length > 2 ? 4 : 5, 1);
    });
  }

  return {
    update(next: Blocks, impact: Impact | null, call: Call | null) {
      const before = now;
      now = next;
      const { piece } = next, name = piece ? `${piece.kind} ${piece.turn} ${next.landed} ${next.held}` : "";
      if (before && next.landed === before.landed + 1 && impact && !reducedMotion) {
        strike(impact, before, call);
        if (impact.cleared.length) rowTravel(impact.cleared, next.risen).forEach((from, row) => { travel[row] = from; });
      } else if (before && next.landed === before.landed + 1 && impact && call) {
        say(impact.points, call, impact.cleared[0] ?? Math.min(...pieceCells(impact.end).map(([, y]) => y)), impact.end.kind);
      } else if (!before || next.landed < before.landed) {
        said = 0;
        gain.visible = false;
        travel.fill(0);
        flying = [];
        leaving = [];
        halves?.clear();
        lying.still();
        water?.dry();
      }
      // The end of the game has words of its own on the glass.
      if (!next.piece && before?.piece) said = Math.min(said, .3);
      if (name === turn && piece && before?.piece && !reducedMotion) {
        drift.x += before.piece.x - piece.x;
        drift.y += piece.y - before.piece.y;
        const [dx, dy] = [piece.x - before.piece.x, piece.y - before.piece.y];
        // The upper part of soft jelly comes after the lower one.
        if (wet && (dx || dy)) loose.push((_, row) => [-Math.sign(dx) * (5.5 - row * 1.6), Math.min(3, dy) * (1 + row * .3)]);
      } else {
        drift.x = drift.y = 0;
        if (wet && !reducedMotion && piece && before?.piece && next.landed === before.landed && piece.kind === before.piece.kind) loose.push((column, row) => [(row - 1.5) * 3.4, (column - 1.5) * 3.4]);
        else loose.still();
      }
      if (wet) {
        lying.fill((column, row) => !!next.board[row * COLUMNS + column]);
        if (piece) { const cells = pieceCells(piece); loose.fill((column, row) => cells.some(([x, y]) => x - piece.x === column && y - piece.y === row)); }
      }
      turn = name;
      lay();
    },
    /** Must be called before each picture. */
    prepare(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) { water?.prepare(renderer, camera); },
    /** Lays water on the drawn scene, and returns where the picture is then. */
    over: (renderer: THREE.WebGLRenderer, picture: THREE.WebGLRenderTarget) => water?.over(renderer, picture) ?? picture,
    dispose() { water?.dispose(); },
    /** Moves everything on by some milliseconds. Returns whether anything still moves. */
    step(passed: number) {
      let moving = false;
      const settle = (value: number, pace: number) => {
        const rest = value * Math.exp(-passed / pace);
        if (Math.abs(rest) < .01) return 0;
        moving = true;
        return rest;
      };
      drift.x = settle(drift.x, FOLLOW);
      drift.y = settle(drift.y, FOLLOW);
      // The rows wait until the bright ones are gone.
      if (shown < .72 && !leaving.length) {
        const far = travel.some(from => Math.abs(from) > .6);
        for (let y = 0; y < ROWS; y++) travel[y] = settle(travel[y], CLOSE);
        if (wet && far && !travel.some(from => Math.abs(from) > .6)) lying.push(() => [0, -5]);
      }
      const was = shown;
      shown = Math.max(0, shown - passed / 620);
      for (const flash of flashes) {
        const lit = Math.max(0, (shown - .45) / .55);
        flash.material.opacity = lit;
        flash.material.color.setRGB(2.4, 2.2, 1.5);
        flash.scale.set(1 + (1 - lit) * .08, .25 + lit * .75, 1);
        if (!lit) flash.visible = false;
      }
      if (leaving.length) {
        left += passed;
        // Splinters and sparks fly where the blade is.
        if (halves) for (; sparked < leaving.length * COLUMNS && left >= cutAt(Math.floor(sparked / COLUMNS), across(sparked)); sparked++) {
          const { row, cells } = leaving[Math.floor(sparked / COLUMNS)], column = across(sparked);
          if (cells[column]) { burst(WOOD, column, row, 2, .5); burst(EMBER, column, row, 2, .8); }
        }
        if (left >= gone) leaving = [];
        moving = true;
      }
      if (halves?.step(passed)) moving = true;
      if (lying.step(passed / 1000)) moving = true;
      if (loose.step(passed / 1000)) moving = true;
      if (said) {
        said = Math.max(0, said - passed / long);
        moving = true;
        gain.material.opacity = Math.min(1, said * 3);
        if (!reducedMotion) gain.position.y += passed * .0011;
        // It jumps at the player and then stands still.
        gain.scale.setScalar(1 + (reducedMotion ? 0 : Math.max(0, said - .86) * 5));
        gain.visible = said > 0;
      }
      if (whirl) {
        whirl = Math.max(0, whirl - passed / 620);
        moving = true;
        rings.forEach((ring, at) => {
          const grown = 1 - whirl;
          ring.scale.setScalar(.5 + (1 - whirl ** 2) * (at ? 2.6 : 1.7));
          ring.rotation.set(at ? 1.1 * whirl : 0, at ? 0 : 1.2 * whirl, grown * 7);
          ring.material.opacity = whirl;
          ring.visible = whirl > 0;
        });
      }
      glow = Math.max(0, glow - passed / 210);
      for (const streak of streaks) { streak.material.opacity = glow * .55; if (!glow) streak.visible = false; }
      kick = kick * Math.exp(-passed / 55) < .02 ? 0 : kick * Math.exp(-passed / 55);
      body.position.y = -kick * (wet ? .05 : .17);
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
      if (water?.step(passed / 1000)) { soak(water.landed); moving = true; }
      return moving || was > 0 || glow > 0 || kick > 0 || flying.length > 0;
    },
  };
}
