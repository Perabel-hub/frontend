import * as THREE from "three";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { cookie, type Cookie } from "@/features/perabel/games/table/stage/effects/cookies";
import { createGather, type Gathering } from "@/features/perabel/games/table/stage/effects/gather";
import { createPace } from "@/features/perabel/shared/effects/quality";
import { createScreen } from "@/features/perabel/shared/effects/screen";
import { createRipples } from "@/features/perabel/games/table/stage/effects/ripples";
import { createMirrors, type Mirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { createParticles } from "@/features/perabel/games/table/stage/effects/particles";
import { createPost, type Finish } from "@/features/perabel/games/table/stage/effects/post";
import { createSurfaces } from "@/features/perabel/games/table/stage/effects/surfaces";
import { clear } from "@/features/perabel/games/table/stage/surroundings";
import { GATE, isBlocked, type BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";
import { createCabinet, LEAN, type Cabinet, type Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { COUNTER, createBistro } from "@/features/perabel/solo/blocks/arcade/bistro";
import { BED, createDeep } from "@/features/perabel/solo/blocks/arcade/deep";
import { createFrame, styles } from "@/features/perabel/solo/blocks/arcade/frame";
import { createLodge, HEARTH } from "@/features/perabel/solo/blocks/arcade/lodge";
import { createRetro, DESK, LARGE } from "@/features/perabel/solo/blocks/arcade/retro";
import { createSpace } from "@/features/perabel/solo/blocks/arcade/space";
import { BOARDS, createDojo } from "@/features/perabel/solo/blocks/arcade/dojo";
import { createHall, FLOOR } from "@/features/perabel/solo/blocks/arcade/hall";
import { flatCell, layoutFor, type Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import { createMenu, type Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import { SAND } from "@/features/perabel/solo/blocks/arcade/ocean";
import { createRack } from "@/features/perabel/solo/blocks/arcade/rack";
import { createSea } from "@/features/perabel/solo/blocks/arcade/sea";
import { skins } from "@/features/perabel/solo/blocks/arcade/skins";
import { createStand } from "@/features/perabel/solo/blocks/arcade/stand";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
import { createTiles, type Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";

/** How far the player has turned the view from where it stands by itself. The next place takes it over. */
export type Turned = { azimuth: number; polar: number; zoom: number };
export type ArcadeOptions = {
  /** The part of the page in which the cabinet is shown. The room around it fills the canvas. */
  slot: HTMLElement;
  graphics: Graphics;
  reducedMotion: boolean;
  words: Words;
  theme: Theme;
  /** It begins over the flat page and rises from there. Otherwise it stands in its place at once. */
  flat: boolean;
  turned: Turned;
  onReady: () => void;
  /** The picture lies exactly over the flat page again. */
  onFlat: () => void;
  /** A plate of the menu lies under the pointer (or none, at -1), or was pressed. */
  onPoint: (at: number) => void;
  onPick: (at: number) => void;
};
/** What every place around the board can do. */
export type Around = {
  /** Things that go on by themselves, at a time in seconds. */
  step(seconds: number): void;
  /** Something large never rests here, like the sea: it is drawn at the full pace on every graphics level. */
  flows?: boolean;
  /** Moves on whatever answers to the game, by some milliseconds. Returns whether it still moves. */
  move?(passed: number): boolean;
  /** Rows at these heights are cut. */
  cut?(heights: readonly number[]): void;
  /** So many rows were cleared at once. */
  cleared?(rows: number): void;
  /** Hands over the mirrors, for surfaces with a shader of their own. */
  reflect?(mirrors: Mirrors): void;
  /** Light that is seen in the air: `vec3 lightAt(vec3 here)`. */
  air: Omit<NonNullable<Finish["air"]>, "reach">;
  dispose?(): void;
};
const places = { arcade: createHall, sea: createSea, dojo: createDojo, space: createSpace, retro: createRetro, cafe: createBistro, deep: createDeep, lodge: createLodge };
const made = Object.fromEntries(Object.entries(styles).map(([name, style]) => [name, createFrame(style)])) as Record<keyof typeof styles, ReturnType<typeof createFrame>>;
const frames = { ...made, arcade: createCabinet, sea: createStand, dojo: createRack };
/** Where dust and petals float: half the width, the height and half the depth, over this ground. */
const rooms = { arcade: { size: [44, 60, 40], base: FLOOR, clear: 0 }, sea: { size: [34, 26, 30], base: SAND, clear: 0 }, dojo: { size: [42, 38, 34], base: BOARDS, clear: 12.5 },
  space: { size: [60, 60, 50], base: -28, clear: 0 }, retro: { size: [40, 40, 26], base: DESK, clear: 0 }, cafe: { size: [44, 40, 34], base: COUNTER, clear: 0 }, deep: { size: [44, 36, 34], base: BED, clear: 0 }, lodge: { size: [16, 22, 14], base: HEARTH, clear: 0 } } as const;
/** Where light is collected in each place, what the light of the lamp passes, and how strongly water plays in it. */
const lights: Record<Theme, Omit<Gathering, "far"> & { cookie?: Cookie; ripples?: number }> = {
  arcade: { grid: { at: [0, 14, -30], size: [220, 100, 230], count: [4, 3, 4], strength: .8 }, probe: { at: [0, 0, 8], min: [-118, FLOOR, -150], max: [118, FLOOR + 104, 90] }, plane: { at: [0, FLOOR, -30], w: 236, d: 240, strength: .6 } },
  sea: { grid: { at: [0, -1, -6], size: [76, 26, 56], count: [2, 2, 2], strength: .5 }, probe: { at: [0, 0, 8] }, ripples: .22 },
  dojo: { grid: { at: [0, 7.4, 12], size: [100, 44, 116], count: [4, 2, 4], strength: .8 }, probe: { at: [0, 0, 8], min: [-50, BOARDS, -46], max: [50, BOARDS + 44, 70] }, plane: { at: [0, BOARDS + .04, 12], w: 100, d: 116, strength: .7 }, cookie: "maple" },
  space: { grid: { at: [0, 0, -4], size: [70, 40, 50], count: [2, 2, 2], strength: .8 }, probe: { at: [0, 0, 8] } },
  retro: { grid: { at: [0, DESK + 40 * LARGE, 6 * LARGE], size: [124 * LARGE, 80 * LARGE, 100 * LARGE], count: [4, 3, 3], strength: .8 }, probe: { at: [0, 0, 8], min: [-62 * LARGE, DESK, -44 * LARGE], max: [62 * LARGE, DESK + 64 * LARGE, 76 * LARGE] }, plane: { at: [0, DESK + .04, -9 * LARGE], w: 118 * LARGE, d: 46 * LARGE, strength: .7 }, cookie: "blinds" },
  cafe: { grid: { at: [0, 3, 14], size: [144, 86, 146], count: [4, 3, 4], strength: .7 }, probe: { at: [0, 0, 8], min: [-72, COUNTER, -58], max: [72, 46, 90] }, plane: { at: [0, COUNTER + .04, -4], w: 128, d: 30, strength: .7 }, cookie: "window" },
  deep: { grid: { at: [0, 2, -8], size: [90, 34, 60], count: [3, 2, 2], strength: .7 }, probe: { at: [0, 0, 8] }, ripples: .85 },
  lodge: { grid: { at: [0, HEARTH + 23, 10], size: [96, 46, 100], count: [4, 2, 4], strength: .8 }, probe: { at: [0, 0, 8], min: [-48, HEARTH, -40], max: [48, HEARTH + 46, 60] }, plane: { at: [0, HEARTH + .2, 10], w: 96, d: 100, strength: .6 }, cookie: "lantern" },
};
const FIELD_OF_VIEW = 34;
/** The time between two pictures while nothing but the place moves; what flows needs all of them. */
const IDLE_MS = 30, FLOW_MS = 13;
/** The pace that is wanted and the one at which something has to give, in milliseconds, and the fewest pixels of a picture. */
const WANTED_MS = 17, SLOW_MS = 23, LEAST = 9e5;
/** How long the camera takes between the flat page and its place before the machine. */
const RISE_MS = 850, FALL_MS = 560;
const { clamp } = THREE.MathUtils;

/** The machine in the place the player chose, on which the blocks fall. It only draws the game it is given. */
export function createArcade(canvas: HTMLCanvasElement, { slot, graphics, reducedMotion, words, theme, flat, turned, onReady, onFlat, onPoint, onPick }: ArcadeOptions) {
  const skin = skins[theme], HOME = { azimuth: 0, polar: skin.polar, zoom: 1 };
  const effects = graphics.colorGrade;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !effects, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = skin.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = graphics.softShadows ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, skin.far);
  const time = { value: 0 }, around: Around = places[theme](scene, graphics.textures, renderer);
  // Lacquer and blocks mirror the light around them.
  scene.updateMatrixWorld(true);
  const maker = new THREE.PMREMGenerator(renderer), mirror = maker.fromScene(scene, .02, 1, skin.far);
  maker.dispose();
  scene.environment = mirror.texture;
  scene.environmentIntensity = skin.mirror;
  // A lamp over the head of the player shines into the cabinet.
  const lamp = new THREE.SpotLight(skin.lamp.color, skin.lamp.intensity, 0, .5, .7, 2);
  lamp.position.set(-9, 22, 40);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(graphics.shadow);
  lamp.shadow.camera.near = 15;
  lamp.shadow.camera.far = 95;
  lamp.shadow.bias = -.0006;
  lamp.shadow.normalBias = .04;
  lamp.shadow.radius = 3;
  scene.add(lamp, lamp.target);

  // Everything the graphics level allows: relief and soft shadows, mirrors, light in the air, glow, colours and dust.
  const screen = createScreen(reducedMotion);
  const post = effects ? createPost(renderer, graphics, lamp, { neutral: true, screen: screen.uniforms, bloom: skin.bloom, shade: { reach: 2.4, touch: .6, strength: .9, far: 45 }, air: { light: around.air.light, uniforms: { ...around.air.uniforms, time }, reach: 130 } }) : null;
  post?.enter(skin.grade, skin.beams);
  const mirrors = graphics.reflections ? createMirrors(renderer, scene) : null;
  if (mirrors) around.reflect?.(mirrors);
  const collected = lights[theme], gather = graphics.depth ? createGather(renderer, scene) : null;
  gather?.prepare(collected.grid);
  const ripples = graphics.depth && collected.ripples ? createRipples(renderer, collected.ripples, 2) : null;
  if (graphics.depth) lamp.map = ripples?.texture ?? (collected.cookie ? cookie(collected.cookie) : null);
  const surfaces = effects ? createSurfaces(renderer, graphics, mirrors, null, gather) : null;
  surfaces?.light(lamp, skin.lamp.size);
  const room = rooms[theme], particles = post && graphics.particles && !reducedMotion ? createParticles(post.depth, () => camera.projectionMatrix.elements[5] * canvas.height / 2, { ...room, size: [...room.size] }) : null;
  particles?.fill({ drift: skin.drift, steam: [] }, 0, matchMedia("(max-width: 760px)").matches);

  const pace = createPace({ wanted: WANTED_MS, slow: SLOW_MS, most: graphics.pixels, least: LEAST, spare: () => !!post && (post.spare("lens") || post.spare("shade")), onPixels: () => fit() });
  const small = matchMedia("(max-width: 760px)").matches, crowd = { most: graphics.lens ? 1400 : graphics.depth ? 1000 : 600, share: () => (graphics.depth ? small ? .75 : 1 : .6) * pace.crowd };
  const seen = new THREE.Vector3(), project = (x: number, y: number) => {
    if (cabinet) cabinet.face.localToWorld(seen.set(x, y, 0)).project(camera);
    return { x: seen.x / 2 + .5, y: seen.y / 2 + .5 };
  };
  let layout: Layout | null = null, cabinet: Cabinet | null = null, tiles: ReturnType<typeof createTiles> | null = null, choice: ReturnType<typeof createMenu> | null = null;
  let last: { blocks: Blocks; readings: Reading[]; count: number; menu: Menu | null } | null = null;
  function build(next: Layout) {
    tiles?.dispose();
    if (cabinet) { scene.remove(cabinet.body); clear(cabinet.body); }
    layout = next;
    cabinet = frames[theme](scene, next, words, skin, effects);
    tiles = createTiles(scene, cabinet, next, { reducedMotion, blocks: skin.blocks, detailed: effects, theme, crowd, screen, project, onCut: around.cut });
    choice = createMenu(cabinet.face, next, skin);
    choice.draw(last?.menu ?? null);
    cabinet.limit.show(!last?.menu);
    if (last) { tiles.update(last.blocks, null, null); cabinet.score.draw(last.readings); cabinet.cover.draw(last.count); }
  }

  const goal = { azimuth: turned.azimuth, polar: HOME.polar + turned.polar, zoom: turned.zoom }, view = { ...goal };
  const keep = () => { turned.azimuth = goal.azimuth; turned.polar = goal.polar - HOME.polar; turned.zoom = goal.zoom; };
  /** 1 while the camera stands where the picture lies over the flat page, 0 in its place before the machine. */
  const lie = { at: Number(flat), goal: Number(flat) };
  /** How near the camera is to the screen while a mode is chosen there, from 0 to 1, and how much nearer that is. */
  const dive = { at: 0, by: 1 };
  let fitted = "", distance = 60, close = 60, shift = { x: 0, y: 0 }, size = { w: 1, h: 1 };
  const middle = new THREE.Vector3(), aim = new THREE.Vector3();
  function fit() {
    const full = canvas.getBoundingClientRect(), box = slot.getBoundingClientRect();
    if (!full.width || !full.height || box.width < 40 || box.height < 40) return;
    const key = [full.width, full.height, box.left, box.top, box.width, box.height, devicePixelRatio, pace.pixels].map(Math.round).join();
    if (key === fitted) return;
    fitted = key;
    const next = layoutFor(box.width, box.height);
    if (next !== layout) build(next);
    const ratio = Math.min(devicePixelRatio, 2.5, Math.max(.6, Math.sqrt(pace.pixels / (full.width * full.height))));
    renderer.setPixelRatio(ratio);
    renderer.setSize(full.width, full.height, false);
    // With room to spare what stands above and below the board is seen as well; on a phone every pixel goes to the board.
    const roomy = !next.row && box.height > 520;
    const over = roomy ? skin.over : .3, under = roomy ? skin.under : .3, beside = roomy ? 1.2 : .2;
    const wide = next.w + beside * 2, high = next.h + over + under;
    const unit = Math.min(box.width / wide, box.height / high);
    const reach = full.height / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    distance = reach / unit;
    dive.by = Math.max(1, Math.min(box.width / (next.w + .6), box.height / (next.h + 1)) / unit);
    close = reach / flatCell(next, box.width, box.height);
    middle.set(0, (over - under) / 2, 0);
    size = { w: full.width, h: full.height };
    shift = { x: full.width / 2 - (box.left - full.left + box.width / 2), y: full.height / 2 - (box.top - full.top + box.height / 2) };
    camera.aspect = full.width / full.height;
    invalidate();
  }
  function look() {
    // Straight before the leaning front the board looks as flat as in the page.
    const open = 1 - lie.at ** 3 * (lie.at * (lie.at * 6 - 15) + 10), azimuth = view.azimuth * open, angle = LEAN + view.polar * open, near = dive.at ** 2 * (3 - 2 * dive.at);
    const away = Math.exp(THREE.MathUtils.lerp(Math.log(close), Math.log(distance / view.zoom / dive.by ** near), open));
    aim.copy(middle).multiplyScalar(open * (1 - near));
    camera.position.set(Math.sin(azimuth) * Math.cos(angle) * away, Math.sin(angle) * away, Math.cos(azimuth) * Math.cos(angle) * away).add(aim);
    camera.lookAt(aim);
    if (open === 1) { camera.translateX(screen.push.x * .55); camera.translateY(screen.push.y * .55); camera.rotateZ(screen.push.roll); }
    camera.setViewOffset(size.w, size.h, shift.x, shift.y, size.w, size.h);
    camera.updateMatrixWorld();
  }

  const flows = around.flows === true, lively = !reducedMotion && (graphics.particles || flows), rest = flows && graphics.particles ? FLOW_MS : IDLE_MS;
  /** The place has a clock of its own, which stands still while the page is hidden and never jumps after a slow picture. */
  let flow = 4.2;
  let frame = 0, before = 0, drawn = 0, dirty = true, disposed = false, resting = false, ready = false, shaded = false, laid = true;
  function invalidate() {
    dirty = true;
    if (!frame && !disposed && !resting && ready) frame = requestAnimationFrame(render);
  }
  function draw(now: number, still = false) {
    look();
    surfaces?.prepare(scene);
    tiles?.prepare(renderer, camera);
    // What moves by itself in a place throws no shadow on the board.
    renderer.shadowMap.needsUpdate = !still;
    if (!post) { renderer.render(scene, camera); return; }
    mirrors?.draw(camera, 1);
    // Everything is in focus, however far away it is.
    post.draw(scene, camera, 1, null, picture => tiles?.over(renderer, picture) ?? picture);
    particles?.draw(renderer, camera, now, 1);
  }
  function render(now: number) {
    frame = 0;
    if (disposed || resting) return;
    const gap = now - before, passed = Math.min(50, gap);
    before = now;
    flow += passed / 1000;
    let moving = false;
    for (const key of ["azimuth", "polar", "zoom"] as const) {
      const left = goal[key] - view[key];
      if (Math.abs(left) < .0005) { view[key] = goal[key]; continue; }
      view[key] += left * (1 - Math.exp(-passed / 90));
      moving = true;
    }
    if (lie.at !== lie.goal) {
      const by = passed / (lie.goal ? FALL_MS : RISE_MS);
      lie.at = reducedMotion ? lie.goal : lie.goal ? Math.min(1, lie.at + by) : Math.max(0, lie.at - by);
      moving = true;
    }
    const dived = Number(!!choice?.open);
    if (dive.at !== dived) {
      dive.at = reducedMotion ? dived : clamp(dive.at + Math.sign(dived - dive.at) * passed / 900, 0, 1);
      moving = true;
    }
    if (choice?.step(passed, reducedMotion)) moving = true;
    if (tiles?.step(passed)) moving = true;
    if (screen.step(passed / 1000)) moving = true;
    if (around.move?.(passed)) moving = true;
    if (cabinet?.step(passed)) moving = true;
    if (cabinet?.limit.step(passed)) moving = true;
    if (cabinet?.score.step(passed)) moving = true;
    if (cabinet?.cover.step(passed, reducedMotion)) moving = true;
    const busy = moving || dirty;
    if ((busy || flows) && shaded && gap < 400) pace.note(gap, canvas.width * canvas.height);
    // While nothing else moves, the place goes on at its own pace.
    shaded = busy || (lively && now - drawn > rest);
    if (shaded) {
      if (lively) { around.step(flow); time.value = flow; ripples?.draw(flow); }
      dirty = false;
      drawn = now;
      draw(now, !busy);
    }
    if (lie.at === 1 && lie.goal === 1 && !laid) { laid = true; onFlat(); }
    if (moving || dirty || lively) frame ||= requestAnimationFrame(render);
    else before = performance.now();
  }

  // Dragging looks around the cabinet; two fingers or the wheel come closer.
  const fingers = new Map<number, { x: number; y: number }>();
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const zoom = (by: number) => { goal.zoom = clamp(goal.zoom * by, .55, 1.7); keep(); invalidate(); };
  /** The plate of the menu under the pointer, and the one on which it went down. */
  const point = new THREE.Vector2();
  const under = (event: PointerEvent) => {
    if (!choice?.open || lie.at) return -1;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return choice.hit(point.set((event.clientX - left) / width * 2 - 1, 1 - (event.clientY - top) / height * 2), camera);
  };
  let held = -1, pointed = -1, walked = 0;
  const hover = (at: number) => {
    if (at === pointed) return;
    pointed = at;
    if (at < 0) delete canvas.dataset.pointing; else { canvas.dataset.pointing = "true"; onPoint(at); }
  };
  const down = (event: PointerEvent) => {
    walked = 0;
    held = event.isPrimary && !event.button ? under(event) : -1;
    if (held >= 0) { choice?.press(held); invalidate(); }
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.dataset.dragging = "true";
  };
  const move = (event: PointerEvent) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) { hover(under(event)); return; }
    const old = fingers.size === 2 ? apart() : 0, dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    walked += Math.hypot(dx, dy);
    if (held >= 0 && walked < 9) return;
    if (held >= 0) { held = -1; choice?.press(-1); }
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (old) return zoom(apart() / old);
    goal.azimuth = clamp(goal.azimuth - dx * .005, -.95, .95);
    goal.polar = clamp(goal.polar + dy * .004, -.24, .5);
    keep();
    invalidate();
  };
  const up = (event: PointerEvent) => {
    fingers.delete(event.pointerId);
    if (held >= 0) {
      choice?.press(-1);
      invalidate();
      if (event.type === "pointerup" && under(event) === held) onPick(held);
      held = -1;
    }
    if (!fingers.size) delete canvas.dataset.dragging;
  };
  const wheel = (event: WheelEvent) => { event.preventDefault(); zoom(Math.exp(-event.deltaY * .001)); };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", wheel, { passive: false });
  const observer = new ResizeObserver(fit);
  observer.observe(canvas);
  observer.observe(slot);
  addEventListener("scroll", fit, { passive: true });
  fit();
  // Nothing stops the flat game while the picture is prepared.
  surfaces?.prepare(scene);
  // With effects everything is drawn as HDR light first, which takes shaders of its own.
  const hdr = post ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
  renderer.setRenderTarget(hdr);
  const compiled = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  void compiled.catch(() => {}).then(() => {
    hdr?.dispose();
    if (disposed) return;
    ripples?.draw(flow);
    // Shadows on the board belong to the blocks that fall there, so the light is collected before the first of them.
    gather?.bake({ ...collected, far: skin.far });
    ready = true;
    before = performance.now();
    if (tiles) tiles.warm(() => draw(before)); else draw(before);
    onReady();
    invalidate();
  });

  return {
    update(blocks: Blocks, readings: Reading[], count: number, impact: Impact | null, call: Call | null, menu: Menu | null) {
      const landed = last && blocks.landed === last.blocks.landed + 1;
      last = { blocks, readings, count, menu };
      choice?.draw(menu);
      // A place that takes over from another one begins as near as that one was.
      if (!flat && !ready) { dive.at = Number(!!menu); choice?.step(0, true); }
      cabinet?.limit.show(!menu);
      if (!menu) hover(-1);
      tiles?.update(blocks, impact, call);
      if (landed && impact?.cleared.length && !reducedMotion) around.cleared?.(impact.cleared.length);
      cabinet?.cover.draw(count);
      cabinet?.limit.warn(!!blocks.piece && isBlocked(blocks.board, GATE.rows + 4));
      cabinet?.score.draw(readings);
      invalidate();
    },
    /** Lies down over the flat page, or rises from it. */
    lay(flat: boolean) { lie.goal = Number(flat); laid = false; invalidate(); },
    /** Keeps its last picture while another place fades in over it. */
    rest(still: boolean) { resting = still; if (still) { cancelAnimationFrame(frame); frame = 0; } else invalidate(); },
    press(action: BlockAction, held: boolean) { cabinet?.press(action, held); invalidate(); },
    resetView() { Object.assign(goal, HOME); keep(); invalidate(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("scroll", fit);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
      tiles?.dispose();
      clear(scene);
      mirror.dispose();
      around.dispose?.();
      post?.dispose();
      mirrors?.dispose();
      surfaces?.dispose();
      gather?.dispose();
      ripples?.dispose();
      if (!ripples) lamp.map?.dispose();
      particles?.dispose();
      lamp.shadow.dispose();
      renderer.dispose();
    },
  };
}
export type Arcade = ReturnType<typeof createArcade>;
