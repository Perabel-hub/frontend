import * as THREE from "three";
import { boardTop, numberSheet, woodGrain, type BoardFace } from "@/features/perabel/games/board/scene/scene-textures";
import { createPieces, type Part } from "@/features/perabel/games/board/scene/scene-pieces";
import { clear, createSurroundings } from "@/features/perabel/games/board/scene/places/surroundings";
import type { Place } from "@/features/perabel/games/board/places";
import { boardChange, keepOrder, lidSpots, nearestPoint, takenPieces, type SceneState } from "@/features/perabel/games/board/scene/scene-state";

const BOARD = 10;
const LIFT_MS = 520;
const DROP_MS = 230;
const FLIP_MS = 420;
const WIN_STEP_MS = 75;
/** Standing up from the flat board, or lying down again. */
const RISE_MS = 1050;
const FIELD_OF_VIEW = 30;
const DRAG_THRESHOLD = 7;
/** Enough detail for a sharp board without asking a laptop to shade a whole 4K screen twice over. */
const MAX_PIXELS = 5e6;

type Spot = { at: THREE.Vector3; turn?: THREE.Quaternion; scale?: number };
type Tween = {
  object: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; start: number; duration: number;
  arc: number; scale: number; rest: THREE.Quaternion; spin: number; done?: () => void;
};
type Options = BoardFace & {
  /** The element the board is centred in; the table around it fills the whole canvas. */
  slot: HTMLElement;
  place: Place;
  reducedMotion: boolean;
  keyboard: boolean;
  /** 0 starts the board lying flat, 1 standing in 3D. */
  rise: number;
  onRise: (progress: number) => void;
  onSettled: (open: boolean) => void;
  onPick: (i: number) => void;
  onCursor: (i: number) => void;
  onLand: (light: boolean) => void;
};

/** One board on a table, in the place the player chose. It only draws the state it is given and reports the place a player picked. */
export function createBoardScene(canvas: HTMLCanvasElement, options: Options) {
  const { game, width, height, flipped, slot, reducedMotion, keyboard, onRise, onSettled, onPick, onCursor, onLand } = options;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // Tall pieces are seen from higher up, so that they do not hide the squares behind them.
  const HOME = { azimuth: 0, polar: game === "chess" ? 0.66 : 0.8, zoom: 1 };
  const compact = matchMedia("(max-width: 760px)").matches;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  let painted = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 140);

  // Stones are put down; chess and Janggi pieces are moved.
  const placing = game === "go" || game === "gomoku" || game === "othello";
  const total = width * height;
  const cell = BOARD / (Math.max(width, height) + 1);
  const across = cell * (width + 1), deep = cell * (height + 1);
  const thickness = game === "go" || game === "gomoku" ? 0.85 : 0.5;
  const pieces = createPieces(game, cell, compact);
  const tallest = Math.max(...pieces.codes.map(pieces.height));
  const shown = (i: number) => (flipped ? total - 1 - i : i);
  const point = (i: number, y = pieces.lift) =>
    new THREE.Vector3((shown(i) % width - (width - 1) / 2) * cell, y, (Math.floor(shown(i) / width) - (height - 1) / 2) * cell);

  // Board, and the place around it
  const surroundings = createSurroundings(renderer, scene, -thickness);
  const sideTexture = placing && game !== "othello" || game === "janggi" ? woodGrain("#c99350", "#7b4a1c", 11, 60) : woodGrain("#5b3018", "#241006", 11, 60);
  const side = new THREE.MeshStandardMaterial({ map: sideTexture, roughness: 0.55 });
  const topTexture = boardTop(options, () => { painted = true; invalidate(); });
  topTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const top = new THREE.MeshStandardMaterial({ map: topTexture, roughness: 0.78 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(across, thickness, deep), [side, side, top, side, side, side]);
  board.position.y = -thickness / 2;
  board.castShadow = board.receiveShadow = true;
  scene.add(board);

  // One main light, a coloured rim and a soft fill; each place sets its own
  const fill = new THREE.HemisphereLight();
  const lamp = new THREE.SpotLight(0xffffff, 1, 0, 0.8, 0.9, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  lamp.shadow.bias = -0.0004;
  lamp.shadow.camera.near = 5;
  lamp.shadow.camera.far = 48;
  const rim = new THREE.DirectionalLight();
  rim.position.set(8, 5, -9);
  scene.add(fill, lamp, lamp.target, rim);
  function enter(place: Place) {
    const light = surroundings.enter(place);
    renderer.toneMappingExposure = light.exposure;
    fill.color.set(light.sky);
    fill.groundColor.set(light.ground);
    fill.intensity = light.ambient;
    lamp.color.set(light.lamp.color);
    lamp.intensity = light.lamp.intensity;
    lamp.angle = light.lamp.angle;
    lamp.position.set(...light.lamp.at);
    // A lamp further off covers more table with the same shadow picture, so its edges need more softening.
    const far = lamp.position.y > 20;
    lamp.shadow.radius = far ? 7 : 4;
    lamp.shadow.normalBias = (placing ? 0.01 : 0.03) * (far ? 1.6 : 2.2);
    rim.color.set(light.rim);
    rim.intensity = light.rimStrength * (placing ? 0.6 : 1);
  }
  enter(options.place);

  const materials = new Set<THREE.Material>();
  for (const code of pieces.codes) for (const { material } of pieces.parts(code)) materials.add(material);
  function faded(parts: Part[], opacity: number): Part[] {
    return parts.map(({ geometry, material }) => {
      const copy = material.clone();
      copy.transparent = true;
      copy.opacity = opacity;
      copy.depthWrite = false;
      materials.add(copy);
      return { geometry, material: copy };
    });
  }

  // Equal pieces are drawn in one call for each finish.
  const matrix = new THREE.Matrix4(), unit = new THREE.Vector3(), upright = new THREE.Quaternion();
  function pile(parts: Part[], count: number, solid = true) {
    const meshes = parts.map(({ geometry, material }) => {
      const mesh = new THREE.InstancedMesh(geometry, material, count);
      mesh.count = 0;
      mesh.castShadow = mesh.receiveShadow = solid;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    });
    return (spots: Spot[]) => {
      for (const mesh of meshes) {
        mesh.count = Math.min(spots.length, count);
        for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, matrix.compose(spots[i].at, spots[i].turn ?? upright, unit.setScalar(spots[i].scale ?? 1)));
        mesh.instanceMatrix.needsUpdate = true;
        mesh.boundingSphere = null;
      }
    };
  }
  const piles = (count: number, look: (code: string) => Part[] = pieces.parts, solid = true) =>
    new Map(pieces.codes.map(code => [code, pile(look(code), count, solid)]));
  const firstPiece = scene.children.length;
  const placed = piles(placing ? total : 16);
  const standingPieces = scene.children.slice(firstPiece) as THREE.InstancedMesh[];
  const dead = game === "go" ? piles(total, code => faded(pieces.parts(code), 0.38), false) : null;
  /** Fills one pile for each kind of piece and empties the others. */
  function lay(target: Map<string, (spots: Spot[]) => void>, items: { code: string; spot: Spot }[]) {
    for (const [code, put] of target) put(items.filter(item => item.code === code).map(({ code, spot }) => ({ ...spot, turn: spot.turn ?? pieces.rest(code) })));
  }

  // Beside the board: bowls and lids, disc racks, or the pieces each player has taken
  const beside = createSides();
  function createSides() {
    const seat = (player: number, near: number) => (player === near ? 1 : -1);
    let near = 0;
    if (game === "othello") {
      const wood = new THREE.MeshPhysicalMaterial({ color: 0x5a2c17, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });
      const thick = pieces.height("b") * 1.04, length = thick * 32 + 0.3, r = pieces.reach;
      const racks = [0, 1].map(() => {
        const rack = new THREE.Group();
        for (const [w, h, d, x, y, z] of [[length, 0.1, r * 1.7, 0, 0.05, 0], [length, r * 0.8, 0.09, 0, r * 0.4, r * 0.85], [length, r * 0.8, 0.09, 0, r * 0.4, -r * 0.85],
          [0.1, r * 0.8, r * 1.8, length / 2, r * 0.4, 0], [0.1, r * 0.8, r * 1.8, -length / 2, r * 0.4, 0]]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), wood);
          wall.castShadow = wall.receiveShadow = true;
          rack.add(wall);
        }
        scene.add(rack);
        return rack;
      });
      const spare = piles(64), standing = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
      return {
        seat(next: number) { near = next; },
        show(state: SceneState) {
          const left = total - state.board.filter(Boolean).length;
          lay(spare, [0, 1].flatMap(player => {
            const z = seat(player, near) * (deep / 2 + 0.85);
            racks[player].position.set(0, -thickness, z);
            const count = player ? Math.floor(left / 2) : Math.ceil(left / 2);
            return Array.from({ length: count }, (_, k) => ({ code: "b", spot: { at: new THREE.Vector3((k - 15.5) * thick, -thickness + 0.1 + r, z), turn: standing } }));
          }));
        },
        taken: () => null,
      };
    }
    if (!placing) {
      const small = 0.82, row = 8, gap = Math.min(across / row, cell * 1.02);
      const captured = piles(16);
      let order: [string[], string[]] = [[], []];
      const spot = (player: number, k: number) => {
        const s = seat(player, near);
        return new THREE.Vector3(s * (k % row - (row - 1) / 2) * gap, -thickness, s * (deep / 2 + 0.72 + Math.floor(k / row) * cell * 0.92));
      };
      return {
        seat(next: number) { near = next; },
        /** During a capture the last piece is still in the air. */
        show(state: SceneState, flying = 0, captor = 0) {
          const next = takenPieces(state.board, game as "chess" | "janggi");
          order = [keepOrder(order[0], next[0]), keepOrder(order[1], next[1])];
          lay(captured, order.flatMap((codes, player) => codes.slice(0, player === captor ? codes.length - flying : undefined)
            .map((code, k) => ({ code, spot: { at: spot(player, k), scale: small } }))));
        },
        taken: (player: number, k: number, count: number) => ({ to: spot(player, order[player].length - count + k), scale: small }),
      };
    }
    // The large stones of a small board would not fit a bowl, so they shrink a little inside it.
    const radius = pieces.reach, scale = Math.min(1, 0.25 / radius);
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x5a2c17, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
    const lathe = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 48);
    const bowlShape = lathe([[0, 0], [0.75, 0], [0.82, 0.05], [1.12, 0.4], [1.2, 0.75], [1.1, 1.08], [0.98, 1.2], [0.9, 1.18], [1, 1], [1.05, 0.75], [0.95, 0.4], [0, 0.3]]);
    const lidShape = lathe([[0, 0], [0.7, 0], [0.98, 0.12], [1.08, 0.3], [1.02, 0.32], [0.92, 0.18], [0.66, 0.09], [0, 0.08]]);
    const spots = lidSpots(0.92, radius * scale, pieces.lift * scale);
    const heap = lidSpots(1.02, radius * scale, pieces.lift * scale).slice(0, 60);
    const seats = [0, 1].map(() => {
      const bowl = new THREE.Mesh(bowlShape, lacquer), lid = new THREE.Mesh(lidShape, lacquer);
      // Nothing is captured in Gomoku, so its bowls stand without lids.
      for (const part of game === "go" ? [bowl, lid] : [bowl]) { part.castShadow = part.receiveShadow = true; scene.add(part); }
      return { bowl, lid };
    });
    const supply = piles(60), prisoners = piles(spots.length);
    const lidPoint = (player: number, k: number) => {
      const [x, y, z] = spots[Math.min(k, spots.length - 1)];
      return seats[player].lid.position.clone().add(new THREE.Vector3(x, 0.09 + y, z));
    };
    return {
      seat(next: number) {
        for (const player of [0, 1]) {
          const s = seat(player, next), z = s * (deep / 2 + 1.55);
          seats[player].bowl.position.set(s * 3.4, -thickness, z);
          seats[player].lid.position.set(s * 0.8, -thickness, z);
        }
        lay(supply, [0, 1].flatMap(player => heap.map(([x, y, z]) =>
          ({ code: player ? "w" : "b", spot: { at: seats[player].bowl.position.clone().add(new THREE.Vector3(x, 0.6 + y * 0.5, z)), scale } }))));
      },
      show(state: SceneState, flying = 0, captor = 0) {
        lay(prisoners, (state.captures ?? []).flatMap((count, player) =>
          Array.from({ length: Math.min(count - (player === captor ? flying : 0), spots.length) }, (_, k) => ({ code: player ? "b" : "w", spot: { at: lidPoint(player, k), scale } }))));
      },
      taken: (player: number, k: number, count: number) => ({ to: lidPoint(player, (state?.captures?.[player] ?? count) - count + k), scale }),
    };
  }

  // Marks lie flat on the board or on top of the pieces
  const flat = (geometry: THREE.BufferGeometry) => geometry.rotateX(-Math.PI / 2);
  const ring = (inner: number, outer: number) => flat(new THREE.RingGeometry(cell * inner, cell * outer, 48));
  const glow = (color: number, opacity = 1) => new THREE.MeshBasicMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, toneMapped: false });
  function mark(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }
  function marks(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(geometry, material, total);
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return (cells: number[], y: number) => {
      mesh.count = cells.length;
      cells.forEach((i, k) => mesh.setMatrixAt(k, matrix.makeTranslation(point(i, y))));
      mesh.instanceMatrix.needsUpdate = true;
    };
  }
  const square = () => flat(new THREE.PlaneGeometry(cell, cell));
  const lastMark = placing ? mark(ring(0.14, 0.215), glow(0xff5b35))
    : game === "chess" ? mark(square(), glow(0xffcf4a, 0.4)) : mark(ring(0.52, 0.6), glow(0xe8872e, 0.9));
  const selectedMark = game === "chess" ? mark(square(), glow(0xffe27a, 0.62)) : mark(ring(0.5, 0.62), glow(0xfff0b0));
  const target = mark(ring(0.485, 0.55), glow(0xfff2d6));
  const checkMark = mark(ring(0.5, 0.66), glow(0xf0442c));
  const dots = marks(flat(new THREE.CircleGeometry(cell * 0.13, 28)), game === "othello" ? glow(0xf7f7d6, 0.42) : glow(0x1d5a45, 0.85));
  const dotRims = marks(ring(0.13, 0.155), glow(0xfff8e0, 0.85));
  const prey = marks(ring(0.45, 0.52), glow(0xe2452f, 0.95));
  const bar = new THREE.PlaneGeometry(cell * 0.46, cell * 0.085);
  const crosses = [Math.PI / 4, -Math.PI / 4].map(angle => marks(flat(bar.clone().rotateZ(angle)), glow(0xc22d1c)));
  bar.dispose();
  const halos = marks(ring(0.4, 0.475), glow(0xffd45e));
  const winLine = mark(flat(new THREE.PlaneGeometry(1, cell * 0.09)), glow(0xffd45e, 0.9));
  const numbers = game === "gomoku" ? numberSheet(width) : null;
  const numberMark = numbers && mark(flat(new THREE.PlaneGeometry(across, deep)), new THREE.MeshBasicMaterial({ map: numbers.texture, transparent: true, depthWrite: false }));
  if (numbers) numbers.texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // A thin green edge says it is the viewer's turn, like the glow of the flat board.
  const edge = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2(x * across / 2, y * deep / 2)));
  edge.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([x, y]) => new THREE.Vector2(x * (across / 2 - 0.07), y * (deep / 2 - 0.07)))));
  const turnMark = mark(flat(new THREE.ShapeGeometry(edge)), glow(0x7fd0a0, 0.85));
  turnMark.position.y = 0.006;

  const ghosts = placing ? pieces.codes.map(code => {
    const ghost = new THREE.Group();
    for (const { geometry, material } of faded(pieces.parts(code), 0.62)) ghost.add(new THREE.Mesh(geometry, material));
    ghost.quaternion.copy(pieces.rest(code));
    ghost.visible = false;
    scene.add(ghost);
    return ghost;
  }) : [];

  let state: SceneState | undefined;
  let hover: number | null = null, cursor: number | null = null;
  let tweens: Tween[] = [];
  let hidden = new Set<number>();
  let winStart = 0, winDone = true;
  let frame = 0, disposed = false;

  function drawPieces() {
    if (!state) return;
    const standing: { code: string; spot: Spot }[] = [], removed: typeof standing = [];
    state.board.forEach((code, i) => {
      if (!code || hidden.has(i)) return;
      // A piece in hand is held a little above its square.
      const lifted = !placing && state!.selected === i ? cell * 0.16 : 0;
      (state!.dead?.includes(i) ? removed : standing).push({ code, spot: { at: point(i, pieces.lift + lifted) } });
    });
    lay(placed, standing);
    if (dead) lay(dead, removed);
  }
  function drawMarks() {
    if (!state) return;
    const { board, last, selected, hints = [], check, forbidden = [], canPlace } = state;
    const show = (mesh: THREE.Mesh, i: number | null | undefined, y: number) => {
      mesh.visible = i !== null && i !== undefined;
      if (mesh.visible) mesh.position.copy(point(i!, y));
    };
    const lastSeen = last !== undefined && !hidden.has(last) && board[last] && !state.numbers && !state.winning?.length ? last : null;
    show(lastMark, lastSeen, placing ? pieces.height(board[last ?? 0] || "b") + 0.008 : 0.007);
    show(selectedMark, placing ? null : selected, 0.009);
    show(checkMark, check, 0.011);
    dots(hints.filter(i => !board[i]), 0.01);
    dotRims(hints.filter(i => !board[i]), 0.012);
    prey(hints.filter(i => board[i]), 0.012);
    for (const cross of crosses) cross(forbidden, 0.01);
    turnMark.visible = canPlace;

    const at = canPlace ? (placing ? selected : null) ?? cursor ?? hover : null;
    const free = at !== null && !board[at] && !forbidden.includes(at) && (game !== "othello" || hints.includes(at));
    ghosts.forEach((ghost, side) => {
      ghost.visible = free && side === (state!.own ?? 0);
      if (ghost.visible) ghost.position.copy(point(at!));
    });
    show(target, canPlace ? (placing ? selected : null) ?? cursor : null, 0.013);
    if (numbers && numberMark) {
      numberMark.visible = !!state.numbers && !tweens.length;
      numberMark.position.y = pieces.height("b") + 0.012;
      if (numberMark.visible) numbers.write(board, state.numbers!);
    }
    invalidate();
  }
  /** Rings the winning stones one after another and draws the line through them. */
  function drawWin(now: number) {
    const cells = [...(state?.winning ?? [])].sort((a, b) => a - b);
    const progress = !cells.length ? 0 : winDone ? 1 : Math.min(1, Math.max(0, now - winStart) / (cells.length * WIN_STEP_MS + 260));
    winDone ||= progress === 1;
    const y = pieces.height("b");
    halos(cells.slice(0, Math.ceil(progress * cells.length)), y * 0.75);
    winLine.visible = progress > 0;
    if (!winLine.visible) return;
    const from = point(cells[0], y + 0.02), to = point(cells.at(-1)!, y + 0.02), span = to.clone().sub(from);
    winLine.scale.x = Math.max(0.001, span.length() * progress);
    winLine.rotation.y = -Math.atan2(span.z, span.x);
    winLine.position.copy(from).addScaledVector(span, progress / 2);
  }

  function fly(code: string, from: THREE.Vector3, to: THREE.Vector3, motion: { duration: number; arc?: number; delay?: number; scale?: number; spin?: number; done?: () => void }) {
    const { duration, arc = 0, delay = 0, scale = 1, spin = 0, done } = motion;
    const object = new THREE.Group(), rest = pieces.rest(code);
    for (const { geometry, material } of pieces.parts(code)) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      object.add(mesh);
    }
    object.position.copy(from);
    object.quaternion.copy(rest);
    scene.add(object);
    tweens.push({ object, from, to, start: performance.now() + delay, duration, arc, scale, rest, spin, done });
  }
  function settle() {
    for (const { object } of tweens) scene.remove(object);
    tweens = [];
    hidden = new Set();
    drawPieces();
    if (state) beside.show(state);
  }
  const twist = new THREE.Quaternion(), hinge = new THREE.Vector3(0, 0, 1);
  function step(now: number) {
    if (!tweens.length) return;
    for (const tween of tweens) {
      const { object, from, to, start, duration, arc, scale, rest, spin } = tween;
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      const eased = arc ? t * t * (3 - 2 * t) : t * t;
      object.position.lerpVectors(from, to, eased);
      object.position.y += Math.sin(Math.PI * eased) * arc;
      object.scale.setScalar(1 + (scale - 1) * eased);
      if (spin) object.quaternion.copy(rest).premultiply(twist.setFromAxisAngle(hinge, spin * (1 - eased)));
      if (t === 1 && tween.done) { tween.done(); tween.done = undefined; }
    }
    if (tweens.every(({ start, duration }) => now >= start + duration)) { settle(); drawMarks(); }
  }

  function animate(before: SceneState, next: SceneState, change: NonNullable<ReturnType<typeof boardChange>>) {
    const { to, slides, captured, flipped: turned } = change;
    const code = next.board[to];
    const player = placing ? (code === "w" ? 1 : 0) : code === code.toUpperCase() ? 0 : 1;
    const land = () => onLand(placing ? player === 1 : player === 0);
    hidden = new Set([to, ...turned, ...slides.map(slide => slide.to)]);
    drawPieces();
    beside.show(next, captured.length, player);
    let landed = DROP_MS;
    if (!slides.length) {
      const rest = point(to);
      const from = rest.clone().add(new THREE.Vector3(0, 1.5, (player === (next.own ?? 0) ? 1 : -1) * 0.7));
      fly(code, from, rest, { duration: DROP_MS, done: land });
    }
    slides.forEach((slide, k) => {
      const from = point(slide.from), rest = point(slide.to);
      const duration = 260 + Math.min(260, from.distanceTo(rest) * 40);
      if (!k) landed = duration;
      // Knights, castling rooks and Janggi cannons pass over other pieces.
      const leaps = k > 0 || "nNcC".includes(slide.code);
      fly(slide.code, from, rest, { duration, arc: leaps ? tallest * 0.9 : Math.max(0.18, tallest * 0.22), delay: k * 140, done: k ? undefined : land });
    });
    turned.forEach(i => {
      const spot = point(i), delay = DROP_MS + 45 * (point(to).distanceTo(spot) / cell);
      fly(next.board[i], spot, spot.clone(), { duration: FLIP_MS, arc: cell * 0.5, delay, spin: Math.PI });
    });
    captured.forEach((i, k) => {
      const taken = beside.taken(player, k, captured.length);
      if (taken) fly(before.board[i], point(i), taken.to, { duration: LIFT_MS, arc: 1.8, delay: landed * (slides.length ? 0.6 : 1) + 40 + Math.min(k * 45, 500), scale: taken.scale });
    });
  }

  function update(next: SceneState) {
    const before = state;
    state = next;
    if (!next.canPlace) cursor = null;
    fit();
    const same = before && before.moves === next.moves && before.board.every((code, i) => code === next.board[i]) &&
      String(before.dead) === String(next.dead) && String(before.captures) === String(next.captures);
    if (!before || before.own !== next.own) beside.seat(next.own ?? 0);
    if (String(before?.winning) !== String(next.winning)) {
      winDone = reducedMotion || !before;
      winStart = performance.now() + DROP_MS;
      drawWin(performance.now());
    }
    // Becoming able to move, or picking a piece up, never interrupts a stone in the air.
    if (same) {
      drawPieces();
      drawMarks();
      return;
    }
    settle();
    const change = before && boardChange(before, next);
    if (before && before.moves !== next.moves) hover = null;
    if (change && !reducedMotion) animate(before, next, change);
    else if (change) onLand(placing ? next.board[change.to] === "w" : next.board[change.to] === next.board[change.to].toUpperCase());
    drawMarks();
  }

  // Camera
  const goal = { ...HOME }, view = { ...HOME };
  let distance = 26, fitted = "";
  let rise = options.rise, open = rise === 1, clock = 0;
  /** Seen from here, straight above, the top of the board covers the flat board exactly. */
  const overhead = deep / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)) + 0.2;
  const varnish = new Map([top, ...materials].map(finish => finish as THREE.MeshPhysicalMaterial)
    .map(finish => [finish, { roughness: finish.roughness, clearcoat: finish.clearcoat }]));
  let place = { width: 1, height: 1, left: 0, above: 0, fullWidth: 1, fullHeight: 1, shift: 0 };
  const centre = new THREE.Vector3(0, -0.2, 0);
  function aim({ azimuth, polar, zoom }: typeof HOME) {
    const r = distance / zoom;
    camera.position.set(Math.sin(azimuth) * Math.sin(polar) * r, Math.cos(polar) * r, Math.cos(azimuth) * Math.sin(polar) * r).add(centre);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
  }
  /** Looks at the board from the player's view, or from somewhere between that and straight above. */
  function look() {
    const tilt = THREE.MathUtils.smootherstep(rise, 0.26, 1), { lerp } = THREE.MathUtils;
    const turns = Math.round(view.azimuth / (2 * Math.PI)) * 2 * Math.PI;
    // From straight above, the lamp would mirror in the varnish and wash the board out.
    for (const [material, { roughness, clearcoat }] of varnish) {
      material.roughness = lerp(1, roughness, tilt);
      if (clearcoat) material.clearcoat = lerp(0.001, clearcoat, tilt);
    }
    camera.setViewOffset(place.width, place.height, place.left, place.above - place.shift * tilt, place.fullWidth, place.fullHeight);
    aim({ azimuth: lerp(turns, view.azimuth, tilt), polar: lerp(0.001, view.polar, tilt), zoom: distance / lerp(overhead, distance / view.zoom, tilt) });
  }
  /**
   * The board fills the slot in the page layout exactly where the flat board would be,
   * and the same camera is then widened until the table covers the whole canvas.
   */
  function fit() {
    const full = canvas.getBoundingClientRect(), box = slot.getBoundingClientRect();
    if (!full.width || !full.height || !box.width || !box.height) return;
    const left = full.left - box.left, above = full.top - box.top;
    const key = [full.width, full.height, box.width, box.height, left, above, devicePixelRatio].map(Math.round).join();
    if (key === fitted) return;
    fitted = key;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(MAX_PIXELS / (full.width * full.height)))));
    renderer.setSize(full.width, full.height, false);
    camera.clearViewOffset();
    camera.aspect = box.width / box.height;
    camera.updateProjectionMatrix();
    const corners = [-1, 1].flatMap(x => [-1, 1].flatMap(z => [tallest, -thickness].map(y => new THREE.Vector3(x * (across / 2), y, z * (deep / 2)))));
    const spread = () => {
      aim(HOME);
      const seen = corners.map(p => p.clone().project(camera));
      return { x: Math.max(...seen.map(p => Math.abs(p.x))), low: Math.min(...seen.map(p => p.y)), high: Math.max(...seen.map(p => p.y)) };
    };
    let near = 8, far = 90;
    for (let i = 0; i < 24; i++) {
      distance = (near + far) / 2;
      const { x, low, high } = spread();
      if (x > 0.99 || high - low > 1.96) near = distance; else far = distance;
    }
    distance = far;
    const { low, high } = spread();
    place = { width: box.width, height: box.height, left, above, fullWidth: full.width, fullHeight: full.height, shift: (low + high) / 2 * box.height / 2 };
    paint();
  }
  function paint() {
    look();
    surroundings.draw(camera);
    renderer.render(scene, camera);
  }
  function render(now: number) {
    frame = 0;
    if (disposed) return;
    let moving = false;
    for (const key of ["azimuth", "polar", "zoom"] as const) {
      const gap = goal[key] - view[key];
      if (Math.abs(gap) < 0.0004 || reducedMotion) view[key] = goal[key];
      else { view[key] += gap * 0.16; moving = true; }
    }
    const goalRise = Number(open), rising = rise !== goalRise;
    if (rising) {
      moving = true;
      // The first frames prepare the picture, and a slow one must not make the board jump.
      if (painted || reducedMotion) {
        const passed = clock ? Math.min(40, now - clock) / RISE_MS : 0;
        clock = now;
        rise = reducedMotion ? goalRise : clamp(rise + (open ? passed : -passed), 0, 1);
      }
    }
    step(now);
    if (!winDone) drawWin(now);
    paint();
    if (rising) onRise(rise);
    if (rising && rise === goalRise) onSettled(open);
    if (moving || tweens.length || !winDone) invalidate();
  }
  // Nothing is drawn while the table is still, so a long game does not drain a phone.
  function invalidate() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  // Input: a tap plays, a drag turns the table, a wheel or pinch leans in
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), hit = new THREE.Vector3();
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  function pick(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
    const at = (y: number) => {
      level.constant = -y;
      if (!ray.ray.intersectPlane(level, hit)) return null;
      const i = nearestPoint(hit.x / cell, hit.z / cell, width, height);
      return i === null ? null : shown(i);
    };
    // Chessmen are slim and tall, so only their real outline counts; the square behind stays within reach.
    if (game === "chess") {
      const [found] = ray.intersectObjects(standingPieces, false);
      if (!found) return at(0);
      (found.object as THREE.InstancedMesh).getMatrixAt(found.instanceId!, matrix);
      hit.setFromMatrixPosition(matrix);
      return shown(nearestPoint(hit.x / cell, hit.z / cell, width, height)!);
    }
    // A piece stands above the board, so look for one from its top down before the wood behind it.
    for (let k = 8; k > 0; k--) {
      const y = tallest * k / 8, i = at(y), code = i !== null && state?.board[i];
      if (code && pieces.height(code) >= y && hit.distanceTo(point(i!, y)) <= pieces.reach) return i;
    }
    return at(0);
  }
  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; moved: boolean; azimuth: number; polar: number } | null = null;
  let pinch: { gap: number; zoom: number } | null = null;
  const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
  const gap = () => { const [a, b] = [...pointers.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
  const setHover = (next: number | null) => {
    if (hover === next && cursor === null) return;
    hover = next;
    cursor = null;
    drawMarks();
  };
  const events = {
    pointerdown(event: PointerEvent) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) drag = { x: event.clientX, y: event.clientY, moved: false, azimuth: goal.azimuth, polar: goal.polar };
      else { drag = null; if (pointers.size === 2) pinch = { gap: gap(), zoom: goal.zoom }; }
    },
    pointermove(event: PointerEvent) {
      if (!pointers.has(event.pointerId)) {
        if (event.pointerType !== "mouse") return;
        const over = state?.canPlace ? pick(event) : null;
        canvas.dataset.over = String(over !== null);
        setHover(over);
        return;
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && pointers.size === 2) goal.zoom = clamp(pinch.zoom * gap() / pinch.gap, 0.7, 2.6);
      else if (drag) {
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;
        drag.moved = true;
        canvas.dataset.dragging = "true";
        if (hover !== null) setHover(null);
        goal.azimuth = drag.azimuth - dx * 0.006;
        goal.polar = clamp(drag.polar - dy * 0.005, 0.05, 1.25);
      }
      invalidate();
    },
    pointerup(event: PointerEvent) {
      const tapped = drag && !drag.moved && pointers.size === 1 && pointers.has(event.pointerId);
      release(event);
      if (!tapped) return;
      const i = pick(event);
      if (i !== null) onPick(i);
    },
    pointercancel: release,
    pointerleave() { if (!pointers.size) setHover(null); },
    wheel(event: WheelEvent) {
      event.preventDefault();
      goal.zoom = clamp(goal.zoom * Math.exp(-event.deltaY * 0.001), 0.7, 2.6);
      invalidate();
    },
    keydown(event: KeyboardEvent) {
      if (!keyboard) return;
      const steps: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const next = steps[event.key];
      if (next) {
        const from = cursor === null ? Math.floor(height / 2) * width + Math.floor(width / 2) : shown(cursor);
        const x = clamp(from % width + (cursor === null ? 0 : next[0]), 0, width - 1);
        const y = clamp(Math.floor(from / width) + (cursor === null ? 0 : next[1]), 0, height - 1);
        cursor = shown(y * width + x);
        onCursor(cursor);
        drawMarks();
      } else if ((event.key === "Enter" || event.key === " ") && cursor !== null) onPick(cursor);
      else return;
      event.preventDefault();
    },
    blur() { if (cursor !== null) { cursor = null; drawMarks(); } },
  };
  function release(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    // Lifting one finger of a pinch must never play a stone or jerk the view.
    drag = null;
    if (!pointers.size) delete canvas.dataset.dragging;
  }
  for (const [name, listener] of Object.entries(events)) canvas.addEventListener(name, listener as EventListener, { passive: false });
  // The slot can move without changing size, for example when a notice appears above it.
  const observer = new ResizeObserver(fit);
  for (const element of [canvas, slot, slot.closest(".gm-game")]) if (element) observer.observe(element);
  addEventListener("scroll", fit, { passive: true });
  beside.seat(0);

  onRise(rise);

  return {
    update,
    /** Stands the board up in 3D or lays it flat; it can turn back halfway. */
    show(next: boolean) {
      open = next;
      clock = 0;
      if (rise === Number(open)) onSettled(open);
      else invalidate();
    },
    /** Moves the table to another place; the old picture fades out over the new one. */
    move(next: Place) {
      const old = document.createElement("canvas");
      if (!reducedMotion && canvas.width) {
        paint();
        old.width = canvas.width;
        old.height = canvas.height;
        old.getContext("2d")?.drawImage(canvas, 0, 0);
        old.className = "board-scene-old";
        old.ariaHidden = "true";
        canvas.after(old);
        old.addEventListener("animationend", () => old.remove());
      }
      enter(next);
      paint();
    },
    resetView() { Object.assign(goal, HOME, { azimuth: Math.round(goal.azimuth / (2 * Math.PI)) * 2 * Math.PI }); invalidate(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("scroll", fit);
      for (const [name, listener] of Object.entries(events)) canvas.removeEventListener(name, listener as EventListener);
      surroundings.dispose();
      clear(scene);
      canvas.parentElement?.querySelectorAll(".board-scene-old").forEach(old => old.remove());
      for (const material of materials) material.dispose();
      renderer.dispose();
    },
  };
}
export type BoardScene = ReturnType<typeof createBoardScene>;
