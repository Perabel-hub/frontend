import * as THREE from "three";
import { boardTop, woodGrain } from "@/features/perabel/games/go/scene/go-scene-textures";
import { landedMove, lidSpots, nearestPoint, type GoSceneState } from "@/features/perabel/games/go/scene/go-scene-state";

const BOARD = 10;
const THICKNESS = 0.85;
const HOME = { azimuth: 0, polar: 0.62, zoom: 1 };
const LIFT_MS = 520;
const DROP_MS = 230;
const DRAG_THRESHOLD = 7;

type Tween = { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; start: number; duration: number; arc: number; scale: number; done?: () => void };
type Options = {
  size: number;
  reducedMotion: boolean;
  coordinate: (i: number) => string;
  onPick: (i: number) => void;
  onCursor: (coordinate: string) => void;
  onLand: (white: boolean) => void;
};

/** A lamplit table with one board. It only draws the state it is given and reports the point a player picked. */
export function createGoScene(canvas: HTMLCanvasElement, { size, reducedMotion, coordinate, onPick, onCursor, onLand }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const compact = matchMedia("(max-width: 760px)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x140e0a);
  scene.fog = new THREE.Fog(0x140e0a, 20, 44);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  const cell = BOARD / (size + 1);
  const radius = cell * 0.475;
  const height = radius * 0.42;
  // The large stones of a small board would not fit a bowl, so they shrink a little inside it.
  const bowlScale = Math.min(1, 0.25 / radius);
  const point = (i: number, y = height) =>
    new THREE.Vector3((i % size - (size - 1) / 2) * cell, y, (Math.floor(i / size) - (size - 1) / 2) * cell);

  // Table and board
  const tableTexture = woodGrain("#3a2518", "#120a05", 7, 260);
  tableTexture.wrapS = tableTexture.wrapT = THREE.RepeatWrapping;
  tableTexture.repeat.set(3, 3);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ map: tableTexture, roughness: 0.55 }));
  table.rotation.x = -Math.PI / 2;
  table.position.y = -THICKNESS;
  table.receiveShadow = true;
  const side = new THREE.MeshStandardMaterial({ map: woodGrain("#c99350", "#7b4a1c", 11, 60), roughness: 0.55 });
  const topTexture = boardTop(size, invalidate);
  topTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const top = new THREE.MeshStandardMaterial({ map: topTexture, roughness: 0.5 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(BOARD, THICKNESS, BOARD), [side, side, top, side, side, side]);
  board.position.y = -THICKNESS / 2;
  board.castShadow = board.receiveShadow = true;
  scene.add(table, board);

  // One warm lamp above the table, a cool rim and a faint fill
  scene.add(new THREE.HemisphereLight(0xffe9d2, 0x5a3a22, 1.2));
  const lamp = new THREE.SpotLight(0xffdcae, 1000, 0, 0.62, 0.8, 2);
  lamp.position.set(-4, 14, 3);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(compact ? 1024 : 2048);
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.01;
  lamp.shadow.radius = 4;
  lamp.shadow.camera.near = 5;
  lamp.shadow.camera.far = 30;
  const rim = new THREE.DirectionalLight(0x9db2ff, 0.3);
  rim.position.set(8, 5, -9);
  scene.add(lamp, lamp.target, rim);

  // Stones: a slate or shell lens, drawn in one call for each finish
  const stone = new THREE.SphereGeometry(1, compact ? 24 : 32, compact ? 12 : 16).scale(radius, height, radius);
  const slate = new THREE.MeshPhysicalMaterial({ color: 0x17181b, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xf3eee2, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const faded = (material: THREE.MeshPhysicalMaterial, opacity: number) => {
    const copy = material.clone();
    copy.transparent = true;
    copy.opacity = opacity;
    copy.depthWrite = false;
    return copy;
  };
  const deadSlate = faded(slate, 0.38), deadShell = faded(shell, 0.38);
  const ghostSlate = faded(slate, 0.62), ghostShell = faded(shell, 0.66);
  const material = (code: string) => (code === "w" ? shell : slate);
  function pile(finish: THREE.Material, count: number, solid = true) {
    const mesh = new THREE.InstancedMesh(stone, finish, count);
    mesh.count = 0;
    mesh.castShadow = mesh.receiveShadow = solid;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const matrix = new THREE.Matrix4();
  function place(mesh: THREE.InstancedMesh, spots: THREE.Vector3[], scale = 1) {
    mesh.count = Math.min(spots.length, mesh.instanceMatrix.count);
    for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, matrix.makeScale(scale, scale, scale).setPosition(spots[i]));
    mesh.instanceMatrix.needsUpdate = true;
  }
  const total = size * size;
  const placed = { b: pile(slate, total), w: pile(shell, total) };
  const dead = { b: pile(deadSlate, total, false), w: pile(deadShell, total, false) };

  // Bowls: each player keeps their stones in a bowl and prisoners in its lid
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x5a2c17, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  const lathe = (points: [number, number][]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 48);
  const bowlShape = lathe([[0, 0], [0.75, 0], [0.82, 0.05], [1.12, 0.4], [1.2, 0.75], [1.1, 1.08], [0.98, 1.2], [0.9, 1.18], [1, 1], [1.05, 0.75], [0.95, 0.4], [0, 0.3]]);
  const lidShape = lathe([[0, 0], [0.7, 0], [0.98, 0.12], [1.08, 0.3], [1.02, 0.32], [0.92, 0.18], [0.66, 0.09], [0, 0.08]]);
  const spots = lidSpots(0.92, radius * bowlScale, height * bowlScale);
  const seats = [0, 1].map(() => {
    const bowl = new THREE.Mesh(bowlShape, lacquer), lid = new THREE.Mesh(lidShape, lacquer);
    for (const part of [bowl, lid]) { part.castShadow = part.receiveShadow = true; scene.add(part); }
    return { bowl, lid };
  });
  const bowlStones = [pile(slate, 60), pile(shell, 60)];
  const prisoners = [pile(shell, spots.length), pile(slate, spots.length)];
  const lidPoint = (player: number, k: number) => {
    const [x, y, z] = spots[Math.min(k, spots.length - 1)];
    return seats[player].lid.position.clone().add(new THREE.Vector3(x, 0.09 + y, z));
  };
  /** The viewer's bowl sits closest to them; spectators see Black's side. */
  function arrangeSeats(near: number) {
    for (const player of [0, 1]) {
      const s = player === near ? 1 : -1, z = s * (BOARD / 2 + 1.55);
      seats[player].bowl.position.set(s * 3.4, -THICKNESS, z);
      seats[player].lid.position.set(s * 0.8, -THICKNESS, z);
      const heap = lidSpots(1.02, radius * bowlScale, height * bowlScale).slice(0, 60);
      place(bowlStones[player], heap.map(([x, y, dz]) => seats[player].bowl.position.clone().add(new THREE.Vector3(x, 0.6 + y * 0.5, dz))), bowlScale);
    }
  }

  // Marks: the last move and the point about to be played
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xff5b35, toneMapped: false });
  const lastMark = new THREE.Mesh(new THREE.RingGeometry(radius * 0.3, radius * 0.46, 40).rotateX(-Math.PI / 2), ringMaterial);
  const target = new THREE.Mesh(new THREE.RingGeometry(radius * 1.02, radius * 1.16, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xfff2d6, toneMapped: false }));
  const ghost = new THREE.Mesh(stone, ghostSlate);
  lastMark.visible = target.visible = ghost.visible = false;
  scene.add(lastMark, target, ghost);

  let state: GoSceneState | undefined;
  let hover: number | null = null, cursor: number | null = null;
  let tweens: Tween[] = [];
  let frame = 0, disposed = false;

  function drawStones(hidden?: number) {
    if (!state) return;
    const groups = { b: [] as THREE.Vector3[], w: [] as THREE.Vector3[] };
    const removed = { b: [] as THREE.Vector3[], w: [] as THREE.Vector3[] };
    state.board.forEach((code, i) => {
      if ((code !== "b" && code !== "w") || i === hidden) return;
      (state!.dead.includes(i) ? removed : groups)[code].push(point(i));
    });
    for (const code of ["b", "w"] as const) {
      place(placed[code], groups[code]);
      place(dead[code], removed[code]);
    }
    const last = state.last;
    lastMark.visible = last !== undefined && last !== hidden && !!state.board[last];
    if (lastMark.visible) lastMark.position.copy(point(last!, height * 2 + 0.006));
  }
  function drawPrisoners(captures: readonly number[]) {
    captures.forEach((count, player) =>
      place(prisoners[player], Array.from({ length: Math.min(count, spots.length) }, (_, k) => lidPoint(player, k)), bowlScale));
  }
  function drawTarget() {
    const at = state?.canPlace ? state.selected ?? cursor ?? hover : null;
    const show = at !== null && !state!.board[at];
    ghost.visible = show;
    target.visible = at !== null && (state!.selected !== null || cursor !== null);
    if (at !== null) {
      ghost.position.copy(point(at));
      target.position.copy(point(at, 0.008));
      ghost.material = state!.own === 1 ? ghostShell : ghostSlate;
    }
    invalidate();
  }

  function fly(code: string, from: THREE.Vector3, to: THREE.Vector3, duration: number, arc: number, delay = 0, scale = 1, done?: () => void) {
    const mesh = new THREE.Mesh(stone, material(code));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.copy(from);
    scene.add(mesh);
    tweens.push({ mesh, from, to, start: performance.now() + delay, duration, arc, scale, done });
  }
  function settle() {
    for (const { mesh } of tweens) scene.remove(mesh);
    tweens = [];
    drawStones();
    if (state) drawPrisoners(state.captures);
  }
  function step(now: number) {
    if (!tweens.length) return;
    for (const tween of [...tweens]) {
      const t = Math.max(0, Math.min(1, (now - tween.start) / tween.duration));
      const eased = tween.arc ? t * t * (3 - 2 * t) : t * t;
      tween.mesh.position.lerpVectors(tween.from, tween.to, eased);
      tween.mesh.scale.setScalar(1 + (tween.scale - 1) * eased);
      tween.mesh.position.y += Math.sin(Math.PI * eased) * tween.arc;
      if (t === 1 && tween.done) { tween.done(); tween.done = undefined; }
    }
    if (tweens.every(({ start, duration }) => now >= start + duration)) settle();
  }

  function update(next: GoSceneState) {
    const before = state;
    settle();
    state = next;
    if (!before || before.own !== next.own) arrangeSeats(next.own ?? 0);
    const move = before && landedMove(before, next);
    if (before && before.moves !== next.moves) hover = null;
    if (!next.canPlace) cursor = null;
    if (move && !reducedMotion) {
      drawStones(move.to);
      drawPrisoners(before.captures);
      const code = next.board[move.to], player = code === "w" ? 1 : 0;
      const to = point(move.to);
      const from = to.clone().add(new THREE.Vector3(0, 1.5, (player === (next.own ?? 0) ? 1 : -1) * 0.7));
      fly(code, from, to, DROP_MS, 0, 0, 1, () => onLand(code === "w"));
      move.captured.forEach((i, k) => {
        const taken = before.captures[player] + k;
        fly(before.board[i], point(i), lidPoint(player, taken), LIFT_MS, 1.8, DROP_MS + 40 + Math.min(k * 45, 500), bowlScale);
      });
    } else {
      drawStones();
      drawPrisoners(next.captures);
      if (move) onLand(next.board[move.to] === "w");
    }
    drawTarget();
  }

  // Camera
  const goal = { ...HOME }, view = { ...HOME };
  let distance = 26;
  const centre = new THREE.Vector3(0, -0.2, 0);
  function aim({ azimuth, polar, zoom }: typeof HOME) {
    const r = distance / zoom;
    camera.position.set(Math.sin(azimuth) * Math.sin(polar) * r, Math.cos(polar) * r, Math.cos(azimuth) * Math.sin(polar) * r).add(centre);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
  }
  /** Move back just far enough for the whole board, then centre what is visible. */
  function fit() {
    const width = canvas.clientWidth, tall = canvas.clientHeight;
    if (!width || !tall) return;
    renderer.setSize(width, tall, false);
    camera.aspect = width / tall;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const half = BOARD / 2 + 0.1;
    const corners = [-1, 1].flatMap(x => [-1, 1].flatMap(z => [0, -THICKNESS].map(y => new THREE.Vector3(x * half, y, z * half))));
    const spread = () => {
      aim(HOME);
      const seen = corners.map(p => p.clone().project(camera));
      return { x: Math.max(...seen.map(p => Math.abs(p.x))), low: Math.min(...seen.map(p => p.y)), high: Math.max(...seen.map(p => p.y)) };
    };
    let near = 8, far = 90;
    for (let i = 0; i < 24; i++) {
      distance = (near + far) / 2;
      const { x, low, high } = spread();
      if (x > 0.97 || high - low > 1.92) near = distance; else far = distance;
    }
    distance = far;
    const { low, high } = spread();
    camera.setViewOffset(width, tall, 0, -((low + high) / 2) * tall / 2, width, tall);
    camera.updateProjectionMatrix();
    const fog = scene.fog as THREE.Fog;
    fog.near = distance + 4;
    fog.far = distance + 26;
    aim(view);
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
    step(now);
    aim(view);
    renderer.render(scene, camera);
    if (moving || tweens.length) invalidate();
  }
  // Nothing is drawn while the table is still, so a long game does not drain a phone.
  function invalidate() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  // Input: a tap plays, a drag turns the table, a wheel or pinch leans in
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), hit = new THREE.Vector3();
  function pick(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
    const at = (y: number) => ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), hit)
      ? nearestPoint(hit.x / cell, hit.z / cell, size) : null;
    // A stone stands above the board, so aim at its middle before the wood behind it.
    const raised = at(height);
    return raised !== null && state?.board[raised] ? raised : at(0);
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
    drawTarget();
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
        if (event.pointerType === "mouse") setHover(state?.canPlace ? pick(event) : null);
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
      const steps: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const next = steps[event.key];
      if (next) {
        const from = cursor ?? (total - 1) / 2;
        const x = clamp(from % size + (cursor === null ? 0 : next[0]), 0, size - 1);
        const y = clamp(Math.floor(from / size) + (cursor === null ? 0 : next[1]), 0, size - 1);
        cursor = y * size + x;
        const code = state?.board[cursor];
        onCursor(`${coordinate(cursor)}${code ? ` ${code}` : ""}`);
        drawTarget();
      } else if ((event.key === "Enter" || event.key === " ") && cursor !== null) onPick(cursor);
      else return;
      event.preventDefault();
    },
    blur() { if (cursor !== null) { cursor = null; drawTarget(); } },
  };
  function release(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    // Lifting one finger of a pinch must never play a stone or jerk the view.
    drag = null;
    if (!pointers.size) delete canvas.dataset.dragging;
  }
  for (const [name, listener] of Object.entries(events)) canvas.addEventListener(name, listener as EventListener, { passive: false });
  const observer = new ResizeObserver(fit);
  observer.observe(canvas);
  arrangeSeats(0);

  return {
    update,
    resetView() { Object.assign(goal, HOME, { azimuth: Math.round(goal.azimuth / (2 * Math.PI)) * 2 * Math.PI }); invalidate(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const [name, listener] of Object.entries(events)) canvas.removeEventListener(name, listener as EventListener);
      scene.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        if (object instanceof THREE.InstancedMesh) object.dispose();
        for (const finish of [object.material].flat() as THREE.MeshStandardMaterial[]) { finish.map?.dispose(); finish.dispose(); }
      });
      ghostSlate.dispose();
      ghostShell.dispose();
      lamp.dispose();
      renderer.dispose();
    },
  };
}
export type GoScene = ReturnType<typeof createGoScene>;
