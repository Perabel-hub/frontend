import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import { BLOCK_COLORS, COLUMNS, ROWS, landing, pieceCells, shapeCells, type Piece } from "@/features/perabel/solo/blocks/block-engine";
import { createHard, createJelly, createMallow } from "@/features/perabel/solo/blocks/arcade/bricks";
import type { Cabinet } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { DEPTH, cellAt, rowTravel, waitingAt, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { createHalves, cutAt } from "@/features/perabel/solo/blocks/arcade/halves";
import { clearAfter } from "@/features/perabel/solo/blocks/arcade/kata";
import { createPuffs, type Weather } from "@/features/perabel/solo/blocks/arcade/puffs";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
import type { Skin } from "@/features/perabel/solo/blocks/arcade/skins";
import { createWater } from "@/features/perabel/solo/blocks/arcade/water";
import { createWobble } from "@/features/perabel/solo/blocks/arcade/wobble";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

export type Blocks = {
  board: readonly number[];
  /** The rows over it that are not seen. */
  above: readonly number[];
  /** Null before the first game and after the last block. */
  piece: Piece | null;
  held: number | null;
  canHold: boolean;
  queue: readonly number[];
  landed: number;
  risen: number;
  combo: number;
};
const MOST = COLUMNS * ROWS + 40, SPARKS = 420;
/** How fast a block follows its place, and rows close up, in milliseconds. */
const FOLLOW = 26, CLOSE = 58;
/** Jelly is water after this time, and the rows above come down. */
const MELT = 380;
/** What becomes of a full row of these blocks, and how long the rows above it wait. */
const FADE: { [look in Skin["blocks"]]?: number } = { mallow: 330, ice: 520, pixel: 400 };
/** Clouds of cream that hop up from the counter, and steam from ice that the fire has melted. */
const WEATHER: { [look in Skin["blocks"]]?: Weather } = {
  jelly: { rise: -2, drag: 2.4, swirl: 9, firm: 0, light: 0xffffff, shadow: 0xa9d9ea },
  mallow: { rise: 5.5, drag: 2.1, swirl: 7, plump: true, firm: 1, light: 0xfffaf0, shadow: 0xe2b7a4 },
  ice: { rise: 15, drag: 1.5, swirl: 24, firm: 0, light: 0xfff1dc, shadow: 0x8b93b8 },
};
/** The glow around the board while the player clears with one block after another. */
const HEAT = ["#35e6ff", "#4dffa6", "#ffd23f", "#ff9a3c", "#ff4f7b", "#c46bff"];
const FOAM = new THREE.Color(.86, 1.02, 1.1), CREAM = new THREE.Color(0xfff2e2);
/** Chips of wood, and sparks from the blade. */
const WOOD = new THREE.Color(0xb07c44), EMBER = new THREE.Color(0xffb04a).multiplyScalar(2.6);

/** How the pieces of a full row fly: bubbles rise, snow sinks slowly, and nothing falls in space. */
const SPRAY: { [look in Skin["blocks"]]?: { fall: number; round?: boolean } } = { crystal: { fall: 0 }, pearl: { fall: -16, round: true }, ice: { fall: 9, round: true }, mallow: { fall: 12, round: true } };

type Options = {
  reducedMotion: boolean;
  blocks: Skin["blocks"];
  detailed: boolean;
  /** Rows at these heights of the world are to be cut. */
  onCut?: (heights: number[]) => void;
};

/** Every block on the board: those that lie, the falling one, its shadow and the ones that wait. */
export function createTiles(scene: THREE.Scene, { face, body, blaze, soak }: Cabinet, layout: Layout, { reducedMotion, blocks, detailed, onCut }: Options) {
  const fall = SPRAY[blocks]?.fall ?? 34;
  const { board: area, small } = layout, z = -DEPTH + .52, wet = blocks === "jelly", cloudy = blocks === "mallow", icy = blocks === "ice", dotted = blocks === "pixel", soft = wet || cloudy, fade = FADE[blocks] ?? 0;
  const bricks = wet ? createJelly(face, MOST, detailed ? .74 : .92) : cloudy ? createMallow(face, MOST) : createHard(face, MOST, blocks as Exclude<typeof blocks, "jelly" | "mallow">);
  const halves = blocks === "lacquer" ? createHalves(face, detailed) : null;
  const weather = WEATHER[blocks], puffs = weather ? createPuffs(face, detailed ? 240 : 130, weather) : null;
  // Jelly trembles: one net of springs for everything that lies, and one for the falling block.
  const lying = createWobble(COLUMNS, ROWS, { fixed: true }), loose = createWobble(4, 4, { fixed: false }), corners: number[] = [];
  // The shadow is an outline that shows where a drop would end
  const bars = [[0, .44, .92, .07], [0, -.44, .92, .07], [.44, 0, .07, .92], [-.44, 0, .07, .92]].map(([x, y, w, h]) => new THREE.BoxGeometry(w, h, .07).translate(x, y, .42));
  const outline = mergeGeometries(bars);
  bars.forEach(bar => bar.dispose());
  const ghost = new THREE.InstancedMesh(outline, new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 }), 4);
  ghost.frustumCulled = false;
  face.add(ghost);

  // Splinters, bright rows and streaks
  const sparks = new THREE.InstancedMesh(wet || SPRAY[blocks]?.round ? new THREE.IcosahedronGeometry(.6, 1) : halves ? new THREE.BoxGeometry(2, .3, .5) : new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), SPARKS);
  sparks.frustumCulled = false;
  sparks.count = 0;
  sparks.setColorAt(0, new THREE.Color());
  face.add(sparks);
  type Spark = { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; life: number; color: THREE.Color };
  let flying: Spark[] = [];
  const water = wet ? createWater(scene, face, area, z, detailed, (x, y, sz, fast, sand) => {
    // Where it breaks, white drops jump up and mist hangs in the air for a moment.
    for (let i = 0; i < 2 && flying.length < SPARKS; i++) {
      const way = Math.random() * 6.283, out = fast * (.08 + Math.random() * .2);
      flying.push({ x, y: y + .1, z: sz, vx: Math.cos(way) * out, vy: fast * (.16 + Math.random() * .34), vz: Math.abs(Math.sin(way)) * out, size: .05 + Math.random() * .1, life: .62, color: FOAM });
    }
    if (Math.random() < (sand ? .16 : .1)) puffs?.add({ x, y: y + .3, z: sz + .2, vx: (Math.random() - .5) * 5, vy: 2 + Math.random() * 3, vz: 1 + Math.random() * 2, size: .5 + Math.random() * .6, grown: 2.4, wait: 0, life: .7 + Math.random() * .5, thick: .2, tone: FOAM });
  }) : null;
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
  // Light along the edge of the board, and a wave of it that washes an empty board
  const rim = sheet(320, 512), edge = new THREE.Mesh(new THREE.PlaneGeometry(COLUMNS + 2.5, ROWS + 2.5), new THREE.MeshBasicMaterial({ map: rim.texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  {
    const c = rim.context, left = 320 * 1.25 / (COLUMNS + 2.5), top = 512 * 1.25 / (ROWS + 2.5);
    c.fillStyle = "#000"; c.fillRect(0, 0, 320, 512);
    c.strokeStyle = c.shadowColor = "#fff";
    for (const [blur, wide, alpha] of [[30, 5, .5], [12, 3, .7], [3, 2, 1]]) { c.shadowBlur = blur; c.lineWidth = wide; c.globalAlpha = alpha; c.strokeRect(left, top, 320 - left * 2, 512 - top * 2); }
    rim.texture.needsUpdate = true;
  }
  edge.position.set(area.x, area.y, .36);
  edge.visible = false;
  face.add(edge);
  const band = sheet(8, 128), wave = new THREE.Mesh(new THREE.PlaneGeometry(COLUMNS, 7), new THREE.MeshBasicMaterial({ map: band.texture, color: new THREE.Color(1.9, 1.5, .7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  {
    const c = band.context, shade = c.createLinearGradient(0, 0, 0, 128);
    shade.addColorStop(0, "#000"); shade.addColorStop(.12, "#fff"); shade.addColorStop(.3, "#777"); shade.addColorStop(1, "#000");
    c.fillStyle = shade; c.fillRect(0, 0, 8, 128);
    band.texture.needsUpdate = true;
  }
  wave.visible = false;
  face.add(wave);
  // Rings of light around a block that was spun into its place
  const rings = [0, 1].map(() => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(1.6, .09, 8, 56), light());
    mesh.visible = false;
    face.add(mesh);
    return mesh;
  });

  let now: Blocks | null = null, turn = "", glow = 0, shown = 0, kick = 0, said = 0, long = 1, whirl = 0, sparked = 0, heat = 0, washed = 0;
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
  /** Full rows are still on their way out, so nothing above them has moved yet. */
  const waits = () => (water || halves || fade ? leaving.length > 0 : shown >= .6);
  /** On the little screen everything moves by whole dots. */
  const dot = (value: number) => (dotted ? Math.round(value * 4) / 4 : value);
  function lay() {
    if (!now) return;
    bricks.begin();
    ghost.count = 0;
    now.board.forEach((kind, at) => {
      if (!kind) return;
      const row = Math.floor(at / COLUMNS), [x, y] = cellAt(area, at % COLUMNS, row);
      const from = y - dot(travel[row]);
      if (Math.abs(from - area.y) >= ROWS / 2) return;
      place(kind, x, from, 1, soft ? lying.corners(at % COLUMNS, row, corners) : undefined);
    });
    leaving.forEach(({ row, cells }, at) => cells.forEach((kind, column) => {
      const [x, y] = cellAt(area, column, row);
      if (!kind) return;
      if (halves) { if (left < cutAt(at, column)) place(kind, x, y); return; }
      if (fade) {
        const t = left / fade, near = Math.abs(column - 4.5) / 4.5;
        if (cloudy) {
          // It puffs up like something in an oven, and is gone in its own cloud.
          const own = Math.min(1, Math.max(0, t * 1.5 - near * .4)), scale = own < .55 ? 1 + Math.sin(own / .55 * Math.PI / 2) * .3 : 1.3 * (1 - (own - .55) / .45) ** .6;
          if (scale > .02) place(kind, x, y + own * .12, scale);
        } else if (icy) {
          // Melting ice loses its corners first, and sinks as it grows smaller.
          const own = Math.min(1, Math.max(0, t * 1.35 - near * .3)), scale = 1 - own ** 1.6 * .9;
          if (own < 1) place(kind, x + Math.sin(left * .03 + column) * .02 * own, y - (1 - scale) * .42, scale);
        } else if (t < .72 ? Math.floor(left / 72) % 2 === 0 : false) place(kind, x, y);
        return;
      }
      // Jelly sinks into itself and spreads before it is gone.
      const soft = Math.max(0, left / MELT * 2.1 - Math.abs(column - 4.5) * .09);
      if (soft < 1) place(kind, x, y - soft * .32, 1 - soft * .7, [-.2 * soft, -.42 * soft, .2 * soft, -.42 * soft, -.34 * soft, 0, .34 * soft, 0]);
    }));
    if (now.piece) {
      const { piece } = now, end = landing({ board: now.board, above: now.above, piece });
      for (const [column, row] of pieceCells(piece)) {
        const [x, y] = cellAt(area, column, row);
        if (y + drift.y < area.y + ROWS / 2 - .3) place(piece.kind, x + dot(drift.x), y + dot(drift.y), 1, soft ? loose.corners(column - piece.x, row - piece.y, corners) : undefined);
      }
      // The shadow waits until full rows are gone, and then comes down together with the rows it lies on.
      if (end.y > piece.y && !waits()) {
        const cells = pieceCells(end), low = Math.min(ROWS, ...cells.filter(([x, y]) => y >= 0 && (y + 1 >= ROWS || now!.board[(y + 1) * COLUMNS + x])).map(([, y]) => y + 1)), off = low < ROWS ? travel[low] : 0;
        ghost.material.color.set(BLOCK_COLORS[piece.kind - 1]).multiplyScalar(1.3);
        for (const [column, row] of cells) {
          const [x, y] = cellAt(area, column, row);
          if (row >= 0 && y - off < area.y + ROWS / 2) ghost.setMatrixAt(ghost.count++, matrix.makeTranslation(x, y - off, z));
        }
      }
    }
    if (now.held) waiting(now.held, layout.hold, layout.hold.y - .3, small * (now.canHold ? 1 : .82));
    const { next } = layout;
    now.queue.slice(0, 5).forEach((kind, at) => { const { down, scale } = waitingAt(layout, at); waiting(kind, next, next.y + next.h / 2 - down, scale); });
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
    const c = points.context, big = call?.grand ? 150 : call ? 128 : 110;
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
    if (won) write(`+${won.toLocaleString()}`, call ? 296 : 256, call ? 108 : big, "#ffe25a", edge);
    points.texture.needsUpdate = true;
    gain.position.set(area.x, cellAt(area, 0, Math.min(ROWS - 4, Math.max(3, row - 2)))[1], .7);
    gain.visible = true;
    said = 1;
    long = call?.grand ? 2200 : call ? 1000 : 640;
  }
  /** The board is empty: a wave of light runs up over it, and pieces of every colour fly out of it. */
  function celebrate() {
    washed = 1;
    whirl = 1;
    for (const ring of rings) { ring.position.set(area.x, area.y - 2, .4); ring.material.color.setRGB(2.4, 1.9, .9); ring.visible = true; }
    for (let i = 0; i < 230 && flying.length < SPARKS; i++) {
      const turn = i * 2.4, fast = 6 + i % 9 * 2.2;
      flying.push({ x: area.x + Math.cos(turn) * 2, y: area.y - 6 + i % 12, z: .3, vx: Math.cos(turn) * fast, vy: 12 + i % 7 * 3.4, vz: Math.sin(turn) * fast * .7 + 6, size: .2 + i % 5 * .06, life: 1.7, color: new THREE.Color(i % 4 ? BLOCK_COLORS[i % 7] : 0xfff2b8).multiplyScalar(1.7) });
    }
  }
  /** Clouds where full rows were: soft ones that push each other away, or steam that is drawn up like smoke. */
  function vapour() {
    if (!puffs || wet) return;
    const each = Math.max(2, Math.floor((detailed ? 1 : .6) * (cloudy ? 50 : 90) / leaving.length / COLUMNS * 2));
    for (const { row, cells } of leaving) cells.forEach((kind, column) => {
      if (!kind) return;
      const [x, y] = cellAt(area, column, row), near = Math.abs(column - 4.5) / 4.5, color = new THREE.Color(BLOCK_COLORS[kind - 1]);
      for (let i = 0; i < each; i++) {
        const a = Math.random() - .5, b = Math.random() - .5;
        if (cloudy) puffs.add({
          x: x + a * .7, y: y + b * .6, z: z + .5 + Math.random() * .9, vx: a * 6, vy: 1.5 + Math.random() * 3.5, vz: 2 + Math.random() * 3.5,
          size: .7 + Math.random() * .6, grown: 1.5, wait: fade / 1000 * (.36 + near * .27) + Math.random() * .05, life: .85 + Math.random() * .55, thick: .95, tone: color.clone().lerp(CREAM, .62 + Math.random() * .3),
        });
        // The first steam still holds the glow of the fire.
        else puffs.add({
          x: x + a * .8, y: y + b * .5, z: z + .5 + Math.random() * .6, vx: a * 2, vy: 1 + Math.random() * 2, vz: 1 + Math.random() * 1.6,
          size: .5 + Math.random() * .5, grown: 3.4, wait: fade / 1000 * (.12 + near * .2 + i / each * .62), life: 1 + Math.random() * .7, thick: .28 + Math.random() * .16,
          tone: new THREE.Color(1.25, 1.05, .86).lerp(color, .16),
        });
      }
    });
  }
  function strike({ end, distance, cleared, points: won, hard, spin, combo, perfect }: Impact, before: Blocks, call: Call | null) {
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
      const bottom = Math.max(...cells.map(([, y]) => y)), x_ = (column: number) => cellAt(area, column, 0)[0], y_ = (row: number) => cellAt(area, 0, row)[1];
      for (const [x, y] of cells) if (y === bottom) {
        burst(end.kind, x, y, wet ? 2 : cloudy ? 1 : 4, soft ? .3 : .55);
        // Powder flies up under a cushion that lands.
        if (cloudy && puffs) for (const side of [-1, 1]) puffs.add({ x: x_(x) + side * .4, y: y_(y) - .4, z: z + .6, vx: side * (2 + Math.random() * 3), vy: .6, vz: 2, size: .34 + Math.random() * .2, grown: 1.7, wait: 0, life: .7, thick: .75, tone: CREAM });
      }
    }
    if (soft) {
      // The blow runs down through everything that lies below.
      const middle = cells.reduce((sum, [x]) => sum + (x + .5) / 4, 0), hit = (hard ? 11 : 4.5) * (cloudy ? .8 : 1);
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
    if (!cleared.length) return;
    if (won || call) say(won, call, perfect ? ROWS / 2 : cleared[0], end.kind);
    if (perfect) celebrate();
    // Sparks climb the sides of the board, more of them with every further clear.
    if (combo > 1) for (let i = 0; i < Math.min(70, 10 + combo * 7) && flying.length < SPARKS; i++) {
      const side = i % 2 ? 1 : -1;
      flying.push({ x: area.x + side * (COLUMNS / 2 + .1), y: area.y - ROWS / 2 + Math.random() * ROWS * .7, z: .3, vx: side * (1 + Math.random() * 4), vy: 14 + Math.random() * 13, vz: 2 + Math.random() * 5, size: .14 + Math.random() * .16, life: 1, color: new THREE.Color(HEAT[Math.min(HEAT.length, combo - 1) - 1]).multiplyScalar(1.8) });
    }
    shown = 1;
    kick = perfect ? 3.2 : spin || cleared.length > 3 ? 2.6 : Math.min(2.6, 1.3 + combo * .2);
    if (water || halves || fade) {
      leaving = cleared.map(row => ({ row, cells: old.slice(row * COLUMNS, (row + 1) * COLUMNS) }));
      left = sparked = 0;
      gone = water ? MELT : halves ? clearAfter(cleared.length) : fade;
      vapour();
      if (icy || dotted) cleared.forEach((row, at) => { flashes[at].visible = true; flashes[at].position.set(area.x, cellAt(area, 0, row)[1], z + .56); });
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
        say(impact.points, call, impact.cleared[0], impact.end.kind);
      } else if (!before || next.landed < before.landed) {
        said = 0;
        gain.visible = false;
        washed = heat = 0;
        wave.visible = edge.visible = false;
        travel.fill(0);
        flying = [];
        leaving = [];
        halves?.clear();
        lying.still();
        puffs?.clear();
        water?.dry();
      }
      // The end of the game has words of its own on the glass.
      if (!next.piece && before?.piece) said = Math.min(said, .3);
      if (name === turn && piece && before?.piece && !reducedMotion) {
        drift.x += before.piece.x - piece.x;
        drift.y += piece.y - before.piece.y;
        const [dx, dy] = [piece.x - before.piece.x, piece.y - before.piece.y];
        // The upper part of soft jelly comes after the lower one.
        if (soft && (dx || dy)) loose.push((_, row) => [-Math.sign(dx) * (5.5 - row * 1.6), Math.min(3, dy) * (1 + row * .3)]);
      } else {
        drift.x = drift.y = 0;
        if (soft && !reducedMotion && piece && before?.piece && next.landed === before.landed && piece.kind === before.piece.kind) loose.push((column, row) => [(row - 1.5) * 3.4, (column - 1.5) * 3.4]);
        else loose.still();
      }
      if (soft) {
        lying.fill((column, row) => !!next.board[row * COLUMNS + column]);
        if (piece) { const cells = pieceCells(piece); loose.fill((column, row) => cells.some(([x, y]) => x - piece.x === column && y - piece.y === row)); }
      }
      turn = name;
      lay();
    },
    /** Draws the first picture with everything in it that is only seen later, so that nothing has to be prepared in the middle of a game. */
    warm(draw: () => void) { const all = () => (puffs ? puffs.warm(draw) : draw()); if (water) water.warm(all); else all(); },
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
      if (!waits()) {
        const far = travel.some(from => Math.abs(from) > .6);
        for (let y = 0; y < ROWS; y++) travel[y] = settle(travel[y], CLOSE);
        if (soft && far && !travel.some(from => Math.abs(from) > .6)) lying.push(() => [0, -5]);
      }
      const was = shown;
      shown = Math.max(0, shown - passed / 780);
      for (const flash of flashes) {
        // Warmth spreads through ice; on the little screen the rows only blink.
        const lit = icy ? Math.sin(Math.min(1, (1 - shown) * 1.6) * Math.PI) * .5 : dotted ? Number(left < fade * .72 && Math.floor(left / 72) % 2 > 0 && leaving.length > 0) * .8 + .001 * shown : Math.max(0, (shown - .45) / .55);
        flash.material.opacity = lit;
        if (icy) flash.material.color.setRGB(2.1, .8, .2); else if (dotted) flash.material.color.setRGB(.95, 1.25, .5); else flash.material.color.setRGB(2.4, 2.2, 1.5);
        flash.scale.set(icy || dotted ? 1 : 1 + (1 - lit) * .08, icy || dotted ? 1 : .25 + lit * .75, 1);
        if (!lit) flash.visible = false;
      }
      if (leaving.length) {
        left += passed;
        // Splinters and sparks fly where the blade is.
        if (halves) for (; sparked < leaving.length * COLUMNS && left >= cutAt(Math.floor(sparked / COLUMNS), across(sparked)); sparked++) {
          const { row, cells } = leaving[Math.floor(sparked / COLUMNS)], column = across(sparked);
          if (cells[column]) { burst(WOOD, column, row, 2, .5); burst(EMBER, column, row, 2, .8); }
        }
        // Every block of the little console falls apart into its dots.
        if (dotted && left >= gone * .72 && !sparked) {
          sparked = 1;
          for (const { row, cells } of leaving) cells.forEach((kind, column) => {
            const [x, y] = cellAt(area, column, row);
            if (kind) for (let i = 0; i < Math.min(9, Math.floor(SPARKS / COLUMNS / leaving.length)) && flying.length < SPARKS; i++) flying.push({
              x: x + (i % 3 - 1) / 3, y: y + (Math.floor(i / 3) - 1) / 3, z: z + .3, vx: (i % 3 - 1) * 2 + (column - 4.5) * .7, vy: 3 + (i * 7 % 5) * 1.6, vz: 5 + i % 4, size: .27, life: 1, color: new THREE.Color(BLOCK_COLORS[kind - 1]).multiplyScalar(1.3),
            });
          });
        }
        if (left >= gone) leaving = [];
        moving = true;
      }
      if (halves?.step(passed)) moving = true;
      if (puffs?.step(passed / 1000)) moving = true;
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
      // It stays as long as the player goes on clearing.
      const combo = now?.combo ?? 0, warm = combo > 1 ? Math.min(1, .45 + combo * .1) : 0;
      if (heat !== warm) {
        heat = Math.abs(heat - warm) < .01 ? warm : heat + (warm - heat) * (1 - Math.exp(-passed / (warm ? 60 : 220)));
        if (warm) edge.material.color.set(HEAT[Math.min(HEAT.length, combo - 1) - 1]);
        edge.material.opacity = heat;
        edge.visible = heat > 0;
        moving = true;
      }
      if (washed) {
        washed = Math.max(0, washed - passed / 900);
        const high = (1 - washed) ** 1.4 * (ROWS + 7), low = Math.max(0, high - 7), upper = Math.min(ROWS, high);
        wave.position.set(area.x, area.y - ROWS / 2 + (low + upper) / 2, .5);
        wave.scale.y = Math.max(.01, (upper - low) / 7);
        wave.material.opacity = Math.min(1, washed * 4);
        wave.visible = washed > 0;
        moving = true;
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
      body.position.y = -kick * (soft ? .05 : .17);
      const t = passed / 1000;
      flying = flying.filter(one => {
        one.vy -= fall * t; one.x += one.vx * t; one.y += one.vy * t; one.z += one.vz * t; one.life -= t * 1.25;
        return one.life > 0;
      });
      flying.forEach((one, at) => {
        sparks.setMatrixAt(at, matrix.compose(dotted ? spot.set(...([one.x, one.y, one.z].map(part => Math.round(part * 6) / 6) as [number, number, number])) : spot.set(one.x, one.y, one.z), dotted ? spin.identity() : spin.setFromAxisAngle(axis, one.life * 9), size.setScalar(one.size * (dotted ? 1 : Math.min(1, one.life * 2)))));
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
