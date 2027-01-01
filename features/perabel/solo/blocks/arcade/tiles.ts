import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet } from "@/features/perabel/games/table/stage/textures";
import type { Screen } from "@/features/perabel/shared/effects/screen";
import { createSparks } from "@/features/perabel/shared/effects/spark-system";
import { createSpring } from "@/features/perabel/shared/effects/spring";
import { BLOCK_COLORS, COLUMNS, RISING, ROWS, landing, pieceCells, shapeCells, type Piece } from "@/features/perabel/solo/blocks/block-engine";
import { createHard, createJelly, createMallow, type Pose } from "@/features/perabel/solo/blocks/arcade/bricks";
import type { Cabinet } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { DEPTH, cellAt, rowTravel, waitingAt, type Layout, type Pane } from "@/features/perabel/solo/blocks/arcade/layout";
import { createHalves, cutAt } from "@/features/perabel/solo/blocks/arcade/halves";
import { clearAfter } from "@/features/perabel/solo/blocks/arcade/kata";
import { createPuffs, type Weather } from "@/features/perabel/solo/blocks/arcade/puffs";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
import { heatOf, play, sweepOf, waitOf, warmth, type Show } from "@/features/perabel/solo/blocks/block-shows";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import { createLightRuns } from "@/features/perabel/solo/blocks/arcade/light-runs";
import { createShout } from "@/features/perabel/solo/blocks/arcade/shout";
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
  /** The game has ended, and whether the goal of a race was reached. */
  over: boolean;
  won: boolean;
  /** A soft drop goes to the ground at once. */
  instant: boolean;
};
const MOST = COLUMNS * ROWS * 2 + 40, SPARKS = 420;
/** How fast a block follows its place, and rows close up, in milliseconds. */
const FOLLOW = 26, CLOSE = 58;
/** Jelly is water after this time, and the rows above come down. */
const MELT = 380;
/** What becomes of a full row of these blocks, and how long the rows above it wait. */
const FADE: { [look in Skin["blocks"]]?: number } = { mallow: 330, ice: 520, pixel: 400, pearl: 560 };
/** Clouds of cream that hop up from the counter, and steam from ice that the fire has melted. */
const WEATHER: { [look in Skin["blocks"]]?: Weather } = {
  jelly: { rise: -2, drag: 2.4, swirl: 9, firm: 0, light: 0xffffff, shadow: 0xa9d9ea },
  mallow: { rise: 5.5, drag: 2.1, swirl: 7, plump: true, firm: 1, light: 0xfffaf0, shadow: 0xe2b7a4 },
  ice: { rise: 15, drag: 1.5, swirl: 24, firm: 0, light: 0xfff1dc, shadow: 0x8b93b8 },
};
const FOAM = new THREE.Color(.86, 1.02, 1.1), CREAM = new THREE.Color(0xfff2e2);
/** Chips of wood, and sparks from the blade. */
const WOOD = new THREE.Color(0xb07c44), EMBER = new THREE.Color(0xffb04a).multiplyScalar(2.6);

/** How the pieces of a full row fly: bubbles rise, snow sinks slowly, and nothing falls in space. */
const SPRAY: { [look in Skin["blocks"]]?: { fall: number; round?: boolean } } = { crystal: { fall: 0 }, pearl: { fall: -16, round: true }, ice: { fall: 9, round: true }, mallow: { fall: 12, round: true } };

type Options = {
  reducedMotion: boolean;
  blocks: Skin["blocks"];
  detailed: boolean;
  theme: Theme;
  /** How many small things fly at the most, and how many of them the device can take just now, from 0 to 1. */
  crowd: { most: number; share: () => number };
  /** The whole picture answers as well: `project` gives the place of a point of the front on it. */
  screen: Screen;
  project: (x: number, y: number) => { x: number; y: number };
  /** Rows at these heights of the world are to be cut. */
  onCut?: (heights: number[]) => void;
};

/** Every block on the board: those that lie, the falling one, its shadow and the ones that wait. */
export function createTiles(scene: THREE.Scene, { face, body, blaze, soak }: Cabinet, layout: Layout, { reducedMotion, blocks, detailed, theme, crowd, screen, project, onCut }: Options) {
  const fall = SPRAY[blocks]?.fall ?? 34;
  const { board: area, small } = layout, z = -DEPTH + .52, wet = blocks === "jelly", cloudy = blocks === "mallow", icy = blocks === "ice", dotted = blocks === "pixel", foamy = blocks === "pearl", soft = wet || cloudy, fade = FADE[blocks] ?? 0;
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
  type Spark = { wait?: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number; life: number; color: THREE.Color };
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
  const runs = createLightRuns(face, z), sparks3 = createSparks(face, { most: crowd.most, quiet: { x: area.x, y: area.y, w: COLUMNS / 2, h: ROWS / 2 } });
  // Points and the name of a technique, called out over the board
  const shout = createShout(face, COLUMNS - .5, reducedMotion);
  /** The place throws its own things into the air. */
  const show = (what: Show) => play(theme, what, crowd.share(), spark => sparks3.add({ ...spark, x: area.x - COLUMNS / 2 + spark.x, y: area.y - ROWS / 2 + spark.y }));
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

  let now: Blocks | null = null, turn = "", shown = 0, whirl = 0, sparked = 0, heat = 0, beat = 0, washed = 0, clock = 0;
  /** The menu is open, so the light of a series goes out. */
  let calm = false;
  /** For a moment after a great blow what flies almost stands still. The game goes on meanwhile. */
  let stop = 0;
  /** The game is over, and for how many milliseconds. */
  let ended = -1;
  const kick = createSpring(900, 26), squash = createSpring(1100, 17), kept = createSpring(700, 20);
  /** The cells that landed last, which give way under the blow. */
  let pressed: readonly (readonly [number, number])[] = [], slide = 0;
  /** Full rows on their way out, for how many milliseconds they have been leaving, and when they are gone. */
  let leaving: { row: number; cells: number[] }[] = [], left = 0, gone = 0;
  /** How far the falling block and the rows are from their places. */
  const drift = { x: 0, y: 0, turn: 0 }, travel = new Float32Array(ROWS);
  const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), spin = new THREE.Quaternion(), axis = new THREE.Vector3(.5, .7, .5).normalize(), size = new THREE.Vector3();

  const place = (kind: number, x: number, y: number, scale = 1, pulled?: readonly number[], pose?: Pose) => bricks.place(kind, x, y, z, scale, pulled, pose);
  function waiting(kind: number, pane: Pane, y: number, scale: number) {
    const cells = shapeCells(kind), xs = cells.map(cell => cell[0]), ys = cells.map(cell => cell[1]);
    const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    for (const [cx, cy] of cells) place(kind, pane.x + (cx - middle[0]) * scale, y - (cy - middle[1]) * scale, scale);
  }
  /** Full rows are still on their way out, so nothing above them has moved yet. */
  const waits = () => (water || halves || fade ? leaving.length > 0 : shown >= .6);
  /** On the little screen everything moves by whole dots. */
  const dot = (value: number) => (dotted ? Math.round(value * 4) / 4 : value);
  /** The middle of a block. */
  const heart = (cells: readonly (readonly [number, number])[]) => cells.reduce(([x, y], cell) => [x + cell[0] / cells.length, y + cell[1] / cells.length], [0, 0]);
  function lay() {
    if (!now) return;
    bricks.begin();
    ghost.count = 0;
    const ground = pressed.length ? cellAt(area, 0, Math.max(...pressed.map(([, row]) => row)))[1] - .5 : 0, tall = 1 + squash.at;
    now.board.forEach((kind, at) => {
      if (!kind) return;
      const row = Math.floor(at / COLUMNS), [x, y] = cellAt(area, at % COLUMNS, row);
      const from = y - dot(travel[row]);
      if (Math.abs(from - area.y) >= ROWS / 2) return;
      const gives = squash.at && !soft && pressed.some(([a, b]) => a === at % COLUMNS && b === row);
      // From below upwards the blocks turn to stone when the game is lost.
      const stone = ended >= 0 && (ROWS - 1 - row) * 42 < ended;
      place(stone ? RISING : kind, x, gives ? ground + (from - ground) * tall : from, 1, soft ? lying.corners(at % COLUMNS, row, corners) : undefined, gives ? { turn: 0, tall } : undefined);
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
        } else if (foamy) {
          // It begins to seethe, breaks up into round bubbles, and these rise and burst one after the other.
          const own = Math.max(0, t * 1.45 - near * .35);
          if (own < .3) { const boil = own / .3; place(kind, x + Math.sin(left * .055 + column * 2) * .05 * boil, y + Math.sin(left * .07 + column) * .05 * boil, 1 - boil * .16 + Math.sin(left * .09 + column * 3) * .05 * boil); }
          else for (let i = 0; i < 5; i++) {
            const luck = (column * 7 + row * 3 + i * 5) % 11 / 11, age = (own - .3) / (.5 + luck * .6), a = i * 2.4 + column;
            if (age < 1) place(kind, x + Math.cos(a) * (.2 + age * .22) + Math.sin(left * .012 + i * 2) * .1 * age, y + Math.sin(a) * .2 + age * (.7 + luck * 1.1), (.34 + luck * .14) * (age > .82 ? 1 + (age - .82) * 1.6 : 1) * Math.min(1, (1 - age) * 9));
          }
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
      const own = pieceCells(piece), [mx, my] = heart(own), cos = Math.cos(drift.turn), sin = Math.sin(drift.turn);
      for (const [column, row] of own) {
        const [x0, y0] = cellAt(area, mx, my), dx = column - mx, dy = my - row, x = x0 + dx * cos - dy * sin, y = y0 + dx * sin + dy * cos;
        if (y + drift.y < area.y + ROWS / 2 - .3) place(piece.kind, x + dot(drift.x), y + dot(drift.y), 1, soft ? loose.corners(column - piece.x, row - piece.y, corners) : undefined, drift.turn ? { turn: drift.turn, tall: 1 } : undefined);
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
    if (now.held) waiting(now.held, layout.hold, layout.hold.y - .3, small * (now.canHold ? 1 : .82) * (1 + kept.at));
    const { next } = layout;
    now.queue.slice(0, 5).forEach((kind, at) => {
      const to = waitingAt(layout, at), from = waitingAt(layout, at + 1), down = to.down + (from.down - to.down) * slide, scale = to.scale + (from.scale - to.scale) * slide;
      waiting(kind, next, next.y + next.h / 2 - down, scale * (at === 4 ? 1 - slide : 1));
    });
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
  /** Every block falls apart into eight pieces of its own colour, from the middle of the row outwards. */
  function shatter(rows: { row: number; cells: number[] }[]) {
    const strength = .75 + rows.length * .16;
    for (const { row, cells } of rows) cells.forEach((kind, column) => {
      if (!kind) return;
      const [x, y] = cellAt(area, column, row), color = new THREE.Color(BLOCK_COLORS[kind - 1]).multiplyScalar(1.35), wait = waitOf(theme, 0) + Math.abs(column - 4.5) * .016;
      for (let i = 0; i < 8 && flying.length < SPARKS; i++) {
        const [a, b, c] = [i & 1 ? .25 : -.25, i & 2 ? .25 : -.25, i & 4 ? .25 : -.25];
        flying.push({ wait, x: x + a, y: y + b, z: z + c, vx: ((column - 4.5) * .9 + a * 22 + (Math.random() - .5) * 5) * strength, vy: (fall ? 4 : 0) * strength + b * 24 + Math.random() * 5, vz: (5 + Math.random() * 13) * strength, size: .47, life: .72 + Math.random() * .28, color });
      }
    });
  }
  function say(won: number, call: Call | null, row: number, kind: number) {
    const edge = wet ? "#053a63" : halves ? "#4a0d10" : "#2a0a4d", big = call?.grand ? 1.5 : 1.25;
    shout.say([
      ...(call ? [{ text: call.name, size: big, color: "#fff3c4", edge: BLOCK_COLORS[kind - 1] }] : []),
      ...(won ? [{ text: `+${won.toLocaleString()}`, size: call ? 1.05 : 1.15, color: "#ffd23f", edge }] : []),
      ...(call?.extra ? [{ text: call.extra, size: .62, color: halves ? "#ffd9a0" : "#9ff3ff", edge }] : []),
    ], area.x, cellAt(area, 0, Math.min(ROWS - 4, Math.max(3, row - 2)))[1], call?.grand ? 2.2 : call ? 1.05 : .7);
  }
  /** The board is empty: a wave of light runs up over it, and pieces of every colour fly out of it. */
  function celebrate() {
    washed = whirl = 1;
    for (const ring of rings) { ring.position.set(area.x, area.y - 2, .4); ring.material.color.setRGB(2.4, 1.9, .9); ring.visible = true; }
    show({ kind: "grand" });
    for (let i = 0; i < 3; i++) screen.wave(project(area.x, area.y), .8, i * .14);
    screen.split(.7);
    blaze();
  }
  /** Clouds where full rows were: soft ones that push each other away, or steam that is drawn up like smoke. */
  function vapour() {
    if (!puffs || wet) return;
    const each = Math.max(2, Math.floor((detailed ? 1 : .6) * (cloudy ? 30 : 64) / leaving.length / COLUMNS * 2));
    for (const { row, cells } of leaving) cells.forEach((kind, column) => {
      if (!kind) return;
      const [x, y] = cellAt(area, column, row), near = Math.abs(column - 4.5) / 4.5, color = new THREE.Color(BLOCK_COLORS[kind - 1]);
      for (let i = 0; i < each; i++) {
        const a = Math.random() - .5, b = Math.random() - .5;
        if (cloudy) puffs.add({
          x: x + a * .7, y: y + b * .6, z: z + .5 + Math.random() * .9, vx: a * 6, vy: 1.5 + Math.random() * 3.5, vz: 2 + Math.random() * 3.5,
          size: .62 + Math.random() * .5, grown: 1.4, wait: fade / 1000 * (.36 + near * .27) + Math.random() * .05, life: .6 + Math.random() * .45, thick: .72, tone: color.clone().lerp(CREAM, .62 + Math.random() * .3),
        });
        // The first steam still holds the glow of the fire.
        else puffs.add({
          x: x + a * .8, y: y + b * .5, z: z + .5 + Math.random() * .6, vx: a * 2, vy: 1 + Math.random() * 2, vz: 1 + Math.random() * 1.6,
          size: .5 + Math.random() * .5, grown: 3.4, wait: fade / 1000 * (.12 + near * .2 + i / each * .62), life: .75 + Math.random() * .5, thick: .24 + Math.random() * .14,
          tone: new THREE.Color(1.25, 1.05, .86).lerp(color, .16),
        });
      }
    });
  }
  function strike({ end, distance, cleared, points: won, hard, spin, combo, perfect }: Impact, before: Blocks, call: Call | null) {
    const cells = pieceCells(end), old = [...before.board];
    for (const [x, y] of cells) if (y >= 0) old[y * COLUMNS + x] = end.kind;
    if (hard) {
      const color = BLOCK_COLORS[end.kind - 1];
      kick.hit(-(2.6 + Math.min(12, distance) * .28) * (soft ? .5 : 1));
      screen.impulse(.5 + Math.min(12, distance) * .06);
      runs.drop(cells.map(([x, y]) => { const [a, b] = cellAt(area, x, y); return { x: a, y: b, top: !cells.some(([c, d]) => c === x && d < y) }; }), Math.min(distance, ROWS), color);
      show({ kind: "drop", cells, color, distance });
      const bottom = Math.max(...cells.map(([, y]) => y)), x_ = (column: number) => cellAt(area, column, 0)[0], y_ = (row: number) => cellAt(area, 0, row)[1];
      for (const [x, y] of cells) if (y === bottom) {
        // Powder flies up under a cushion that lands.
        if (cloudy && puffs) for (const side of [-1, 1]) puffs.add({ x: x_(x) + side * .4, y: y_(y) - .4, z: z + .6, vx: side * (2 + Math.random() * 3), vy: .6, vz: 2, size: .34 + Math.random() * .2, grown: 1.7, wait: 0, life: .7, thick: .75, tone: CREAM });
      }
    }
    if (!cleared.length) { pressed = cells; squash.set(0); squash.hit(hard ? -9 - Math.min(10, distance) * .5 : -4); }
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
    if (combo > 1) { show({ kind: "combo", combo }); beat = 1; if (combo > 2) blaze(); }
    shown = 1;
    const many = cleared.length, middle = cleared.reduce((sum, row) => sum + cellAt(area, 0, row)[1], 0) / many, first = waitOf(theme, 0), full = cleared.map(row => ({ row, cells: old.slice(row * COLUMNS, (row + 1) * COLUMNS) }));
    // One row is short and clean; each further one adds waves, a push and more light.
    show({ kind: "clear", rows: full });
    for (let i = 0; i < many - 1; i++) screen.wave(project(area.x, middle), many > 3 ? 1.15 : .35 + many * .12, first + i * .1);
    screen.impulse(many > 3 ? 3.4 : many > 2 ? 2 : .7, many > 2 ? (cells[0][0] < COLUMNS / 2 ? 1 : -1) * many * .5 : 0);
    kick.hit(-(many > 3 || perfect ? 9 : 2 + many + Math.min(3, combo * .4)));
    if (many > 3) { screen.split(1); stop = .075; blaze(); }
    if (!dotted) cleared.forEach((row, at) => runs.run(at, area.x, cellAt(area, 0, row)[1], sweepOf(theme), (foamy ? .22 : soft || halves ? .62 : 1) * (.72 + many * .12), waitOf(theme, at)));
    if (water || halves || fade) {
      leaving = full;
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
    shatter(full);
  }

  return {
    update(next: Blocks, impact: Impact | null, call: Call | null, rests = false) {
      const before = now;
      now = next;
      calm = rests;
      const { piece } = next, name = piece ? `${piece.kind} ${piece.turn} ${next.landed} ${next.held}` : "";
      if (before && next.landed === before.landed + 1 && impact && !reducedMotion) {
        strike(impact, before, call);
        if (impact.cleared.length) rowTravel(impact.cleared, next.risen).forEach((from, row) => { travel[row] = from; });
      } else if (before && next.landed === before.landed + 1 && impact && call) {
        say(impact.points, call, impact.cleared[0], impact.end.kind);
      } else if (!before || next.landed < before.landed) {
        shout.clear(); sparks3.clear(); runs.clear(); screen.clear();
        for (const spring of [kick, squash, kept]) spring.set(0);
        pressed = []; ended = -1; slide = stop = 0;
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
      if (before && !reducedMotion) {
        if (!before.piece && piece) show({ kind: "start" });
        if (next.over && !before.over && !next.won) { ended = 0; screen.impulse(2.4, 1.5); }
        if (next.won && !before.won) celebrate();
        if (before.piece && piece && next.landed !== before.landed || next.held !== before.held && !before.held) slide = 1;
        if (next.held !== before.held && next.held) { kept.set(.34); kept.goal = 0; }
      }
      // The end of the game has words of its own on the glass.
      if (!piece && before?.piece) shout.hush();
      const old = before?.piece, turned = !!piece && !!old && old.turn !== piece.turn && old.kind === piece.kind && next.landed === before!.landed && next.held === before!.held;
      if (name === turn && piece && before?.piece && !reducedMotion) {
        drift.x += before.piece.x - piece.x;
        // A drop that is at the ground at once shows nothing on the way.
        if (next.instant && piece.y > before.piece.y && landing(next as Blocks & { piece: Piece }).y === piece.y) drift.y = 0;
        else drift.y += piece.y - before.piece.y;
        const [dx, dy] = [piece.x - before.piece.x, piece.y - before.piece.y];
        // The upper part of soft jelly comes after the lower one.
        if (soft && (dx || dy)) loose.push((_, row) => [-Math.sign(dx) * (5.5 - row * 1.6), Math.min(3, dy) * (1 + row * .3)]);
      } else if (turned && !dotted && !reducedMotion) {
        // It turns around its own middle on the shortest way.
        const from = heart(pieceCells(old)), to = heart(pieceCells(piece)), by = (piece.turn - old.turn + 4) % 4;
        drift.x += from[0] - to[0]; drift.y += to[1] - from[1];
        drift.turn += by === 3 ? -Math.PI / 2 : by * Math.PI / 2;
        if (soft) loose.push((column, row) => [(row - 1.5) * 3.4, (column - 1.5) * 3.4]);
      } else {
        drift.x = drift.y = drift.turn = 0;
        loose.still();
      }
      if (soft) {
        lying.fill((column, row) => !!next.board[row * COLUMNS + column]);
        if (piece) { const cells = pieceCells(piece); loose.fill((column, row) => cells.some(([x, y]) => x - piece.x === column && y - piece.y === row)); }
      }
      turn = name;
      lay();
    },
    /** Draws the first picture with everything in it that is only seen later, so that nothing has to be prepared in the middle of a game. */
    warm(draw: () => void) {
      const seen = (on: boolean) => { shout.warm(on); runs.warm(on); };
      const own = () => { seen(true); sparks3.warm(draw); seen(false); }, all = () => (puffs ? puffs.warm(own) : own());
      if (water) water.warm(all); else all();
    },
    /** Must be called before each picture. */
    prepare(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) { water?.prepare(renderer, camera); },
    /** Lays water on the drawn scene, and returns where the picture is then. */
    over: (renderer: THREE.WebGLRenderer, picture: THREE.WebGLRenderTarget) => water?.over(renderer, picture) ?? picture,
    release() { water?.release(); },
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
      drift.turn = settle(drift.turn, FOLLOW * .8);
      slide = settle(slide, 62);
      const seconds = passed / 1000;
      for (const spring of [kick, squash, kept]) if (spring.step(seconds)) moving = true;
      if (ended >= 0 && ended < ROWS * 42) { ended += passed; moving = true; }
      const slow = stop > 0 ? .1 : 1;
      stop = Math.max(0, stop - seconds);
      if ([sparks3.step(seconds * slow), runs.step(seconds * slow), shout.step(seconds)].some(Boolean)) moving = true;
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
      // It stays as long as the player goes on clearing.
      const combo = now?.combo ?? 0, warm = combo > 1 && now?.piece && !calm ? Math.min(.62, .26 + combo * .05) : 0;
      if (heat !== warm || heat) screen.warm(heatOf(combo), warm ? warmth(combo) : 0);
      if (heat !== warm) {
        heat = Math.abs(heat - warm) < .01 ? warm : heat + (warm - heat) * (1 - Math.exp(-passed / (warm ? 60 : 220)));
        if (warm) edge.material.color.set(heatOf(combo));
        edge.visible = heat > 0;
        moving = true;
      }
      if (heat) {
        // The edge breathes, faster and stronger the longer the series is.
        clock += seconds;
        beat *= Math.exp(-seconds * 6);
        edge.material.opacity = Math.min(.9, heat * (.8 + .2 * Math.sin(clock * (4 + combo * .7))) + beat * heat * .5);
        edge.scale.setScalar(1 + (reducedMotion ? 0 : beat * .035));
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
      body.position.y = kick.at * .55;
      const t = seconds * slow;
      flying = flying.filter(one => {
        if (one.wait) { one.wait = Math.max(0, one.wait - t); return true; }
        one.vy -= fall * t; one.x += one.vx * t; one.y += one.vy * t; one.z += one.vz * t; one.life -= t * 1.25;
        return one.life > 0;
      });
      flying.forEach((one, at) => {
        sparks.setMatrixAt(at, matrix.compose(dotted ? spot.set(...([one.x, one.y, one.z].map(part => Math.round(part * 6) / 6) as [number, number, number])) : spot.set(one.x, one.y, one.z), dotted ? spin.identity() : spin.setFromAxisAngle(axis, one.wait ? 0 : (1 - one.life) * 9), size.setScalar(one.size * (dotted ? 1 : Math.min(1, one.life * 2.6)))));
        sparks.setColorAt(at, one.color);
      });
      sparks.count = flying.length;
      sparks.visible = flying.length > 0;
      sparks.instanceMatrix.needsUpdate = true;
      if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
      lay();
      if (water?.step(passed / 1000)) { soak(water.landed); moving = true; }
      return moving || was > 0 || flying.length > 0;
    },
  };
}
