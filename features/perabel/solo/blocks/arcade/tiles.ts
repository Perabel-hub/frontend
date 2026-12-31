import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import { BLOCK_COLORS, COLUMNS, RISING, ROWS, landing, pieceCells, shapeCells, type Piece } from "@/features/perabel/solo/blocks/block-engine";
import { tile } from "@/features/perabel/solo/blocks/arcade/pictures";
import { DEPTH, type Cabinet } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { cellAt, rowTravel, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { createWaves, WAVE_MS } from "@/features/perabel/solo/blocks/arcade/wave";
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

/** Every block behind the glass: the board, the falling one, its shadow and the ones that wait. */
export function createTiles({ face, body, blaze }: Cabinet, layout: Layout, reducedMotion: boolean, wet: boolean) {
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
  const sparks = new THREE.InstancedMesh(wet ? new THREE.IcosahedronGeometry(.6, 1) : new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), SPARKS);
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
  const waves = wet ? createWaves(face) : null;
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

  let now: Blocks | null = null, turn = "", glow = 0, shown = 0, kick = 0, said = 0, long = 1, whirl = 0;
  /** The rows that a wave is running over: their blocks stand until it reaches them. */
  let washed: { row: number; cells: number[] }[] = [], front = 1, poured = 0;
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
    const reached = waves?.reached(front) ?? 0;
    for (const { row, cells } of washed) cells.forEach((kind, column) => {
      const [x, y] = cellAt(area, column, row), near = column + 1.6 - reached;
      if (near > 0) place(kind, x + Math.max(0, 1 - near) * .4, y, Math.min(1, near));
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
  /** Drops that the crest throws out of the machine. */
  function splash(row: number, column: number) {
    const [x, y] = cellAt(area, column, row);
    for (let i = 0; i < 2 && flying.length < SPARKS; i++) {
      const white = Math.random(), color = new THREE.Color(white > .45 ? 0xf4fdff : 0x3fd0ea);
      flying.push({ x, y: y + (Math.random() - .3) * 1.1, z: z + .7, vx: 3 + Math.random() * 9, vy: 2 + Math.random() * 10, vz: 2 + Math.random() * 9, size: .1 + Math.random() * .26, life: 1, color });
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
    const edge = wet ? "#053a63" : "#2a0a4d";
    if (call) {
      write(call.name, 150, big, "#ffffff", BLOCK_COLORS[kind - 1]);
      if (call.extra) write(call.extra, 412, 62, "#9ff3ff", edge);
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
      for (const [x, y] of cells) if (y === bottom) burst(end.kind, x, y, 4, .55);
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
    if (waves) {
      washed = cleared.map(row => ({ row, cells: old.slice(row * COLUMNS, (row + 1) * COLUMNS) }));
      cleared.forEach((row, at) => waves.start(at, area.x, cellAt(area, 0, row)[1], .02 + at * .01));
      front = 0;
      poured = 0;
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
        washed = [];
        front = 1;
        waves?.move(1);
      }
      // The end of the game has words of its own on the glass.
      if (!next.piece && before?.piece) said = Math.min(said, .3);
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
      if (shown < .72 && !washed.length) for (let y = 0; y < ROWS; y++) travel[y] = settle(travel[y], CLOSE);
      const was = shown;
      shown = Math.max(0, shown - passed / 620);
      for (const flash of flashes) {
        const left = Math.max(0, (shown - .45) / .55);
        flash.material.opacity = left;
        flash.material.color.setRGB(2.4, 2.2, 1.5);
        flash.scale.set(1 + (1 - left) * .08, .25 + left * .75, 1);
        if (!left) flash.visible = false;
      }
      if (waves && front < 1) {
        front = Math.min(1, front + passed / (WAVE_MS * 1.55));
        waves.move(front);
        for (; poured < Math.min(COLUMNS, waves.reached(front)); poured++) for (const { row } of washed) splash(row, poured);
        if (waves.reached(front) > COLUMNS + 1) washed = [];
        moving = true;
      }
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
