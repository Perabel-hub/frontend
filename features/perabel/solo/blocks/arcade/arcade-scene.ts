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
import { createSurfaceMaps, createSurfaces } from "@/features/perabel/games/table/stage/effects/surfaces";
import { clear } from "@/features/perabel/games/table/stage/surroundings";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/block-impact";
import { isTight } from "@/features/perabel/solo/blocks/block-impact";
import { momentsOf, type Moment } from "@/features/perabel/solo/blocks/block-moments";
import { createLife, type Life, type Liveliness } from "@/features/perabel/solo/blocks/arcade/life/life";
import { createCabinet, LEAN, type Cabinet, type Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import { COUNTER, createBistro } from "@/features/perabel/solo/blocks/arcade/bistro";
import { BED, createDeep } from "@/features/perabel/solo/blocks/arcade/deep";
import { createFrame, styles } from "@/features/perabel/solo/blocks/arcade/frame";
import { createLodge, HEARTH } from "@/features/perabel/solo/blocks/arcade/lodge";
import { createRetro, DESK, LARGE } from "@/features/perabel/solo/blocks/arcade/retro";
import { createSpace } from "@/features/perabel/solo/blocks/arcade/space";
import { BOARDS, createDojo } from "@/features/perabel/solo/blocks/arcade/dojo";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import { createHall, FLOOR } from "@/features/perabel/solo/blocks/arcade/hall";
import { layoutFor, type Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import { createMenu, type Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import { SAND } from "@/features/perabel/solo/blocks/arcade/ocean";
import { createRack } from "@/features/perabel/solo/blocks/arcade/rack";
import { createSea } from "@/features/perabel/solo/blocks/arcade/sea";
import { skins } from "@/features/perabel/solo/blocks/arcade/skins";
import { createSign } from "@/features/perabel/solo/blocks/arcade/sign";
import { createStand } from "@/features/perabel/solo/blocks/arcade/stand";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
import { createTiles, type Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";

/** How far the player has turned the view from where it stands by itself. The next place takes it over. */
export type Turned = { azimuth: number; polar: number; zoom: number };
/** One renderer draws every place, so that what they have in common is made once: shaders and the pictures of the surfaces. */
export function createStage(canvas: HTMLCanvasElement, graphics: Graphics) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !graphics.colorGrade, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = graphics.softShadows ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const maps = graphics.textures ? createSurfaceMaps(renderer, graphics, true) : null;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  /** Resolves when the graphics card has done all that it was given. */
  async function settled() {
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return;
    gl.flush();
    while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise(resolve => setTimeout(resolve, 12));
    gl.deleteSync(fence);
  }
  return { canvas, renderer, graphics, maps, settled, dispose() { maps?.dispose(); renderer.dispose(); } };
}
export type Stage = ReturnType<typeof createStage>;
/** The game as it stands. */
export type Shown = { blocks: Blocks; readings: Reading[]; count: number; menu: Menu | null };
export type ArcadeOptions = {
  /** The part of the page in which the cabinet is shown. The room around it fills the canvas. */
  slot: HTMLElement;
  reducedMotion: boolean;
  words: Words;
  theme: Theme;
  turned: Turned;
  /** How lively the place is, which may change at any time. */
  lively: Liveliness;
  /** A plate of the menu lies under the pointer, or was pressed (or the key beside the board, see `KEY`). */
  onPoint: (at: number) => void;
  onPick: (at: number) => void;
  /** A knob is pushed so far along its groove, from 0 to 1, and was let go there. */
  onSlide: (at: number, share: number, done: boolean) => void;
  /** Something in the place can be heard. */
  onHeard: Tell;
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
  /** Something happened in the game that the place may answer to, each in its own way. */
  feel?(moment: Moment): void;
  /** The place turns into the dots of an old game: from which distance on, up to which one, how many dots stand in the height of the picture, and how much. The scene sets the first. */
  dots?: { value: THREE.Vector4 };
  /** Hands over the mirrors, for surfaces with a shader of their own. */
  reflect?(mirrors: Mirrors): void;
  /** Light that is seen in the air: `vec3 lightAt(vec3 here)`. */
  air: Omit<NonNullable<Finish["air"]>, "reach">;
  dispose?(): void;
};
const places: Record<Theme, (scene: THREE.Scene, detailed: boolean, renderer: THREE.WebGLRenderer, tell: Tell, rich: boolean, life: Life) => Around> = { arcade: createHall, sea: createSea, dojo: createDojo, space: createSpace, retro: createRetro, cafe: createBistro, deep: createDeep, lodge: createLodge };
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
  cafe: { grid: { at: [0, 3, 16], size: [170, 86, 146], count: [4, 3, 4], strength: .7 }, probe: { at: [0, 0, 8], min: [-86, COUNTER, -58], max: [86, 46, 90] }, plane: { at: [0, COUNTER + .04, -4], w: 158, d: 30, strength: .7 }, cookie: "window" },
  deep: { grid: { at: [0, 2, -8], size: [90, 34, 60], count: [3, 2, 2], strength: .7 }, probe: { at: [0, 0, 8] }, ripples: .85 },
  lodge: { grid: { at: [0, HEARTH + 23, 10], size: [96, 46, 100], count: [4, 2, 4], strength: .8 }, probe: { at: [0, 0, 8], min: [-48, HEARTH, -40], max: [48, HEARTH + 46, 60] }, plane: { at: [0, HEARTH + .2, 10], w: 96, d: 100, strength: .6 }, cookie: "lantern" },
};
const FIELD_OF_VIEW = 34;
/** The time between two pictures while nothing but the place moves; what flows needs all of them. */
const IDLE_MS = 30, FLOW_MS = 13;
/** The pace that is wanted and the one at which something has to give, in milliseconds, and the fewest pixels of a picture. */
const WANTED_MS = 17, SLOW_MS = 23, LEAST = 9e5;
const { clamp } = THREE.MathUtils;

/** The machine in the place the player chose, on which the blocks fall. It only draws the game it is given. */
export function createArcade({ canvas, renderer, graphics, maps }: Stage, { slot, reducedMotion, words, theme, turned, lively: chosen, onPoint, onPick, onSlide, onHeard }: ArcadeOptions, first: Shown) {
  const skin = skins[theme], HOME = { azimuth: 0, polar: skin.polar, zoom: 1 };
  const effects = graphics.colorGrade;
  renderer.toneMappingExposure = skin.exposure;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, skin.far);
  const small = matchMedia("(max-width: 760px)").matches;
  let wishes = chosen;
  const life = createLife(scene, { most: graphics.lens ? small ? 900 : 2400 : graphics.depth ? small ? 700 : 1400 : 500, share: () => (graphics.depth ? small ? .7 : 1 : .5) * pace.crowd, chosen });
  const time = { value: 0 }, around: Around = places[theme](scene, graphics.textures, renderer, onHeard, graphics.reflections, life);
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
  /** What lies behind the board steps back while the game runs: from which distance on, how far that takes, and how much. */
  const calm = { value: new THREE.Vector3(1e6, 1, 0) };
  let playing = 0;
  const post = effects ? createPost(renderer, graphics, lamp, { neutral: true, screen: screen.uniforms, calm, dots: around.dots, bloom: skin.bloom, shade: { reach: 2.4, touch: .6, strength: .9, far: 45 }, air: { light: around.air.light, uniforms: { ...around.air.uniforms, time }, reach: 130 } }) : null;
  post?.enter(skin.grade, skin.beams);
  const mirrors = graphics.reflections ? createMirrors(renderer, scene) : null;
  if (mirrors) around.reflect?.(mirrors);
  const collected = lights[theme], gather = graphics.depth ? createGather(renderer, scene) : null;
  gather?.prepare(collected.grid);
  const ripples = graphics.depth && collected.ripples ? createRipples(renderer, collected.ripples, 2) : null;
  if (graphics.depth) lamp.map = ripples?.texture ?? (collected.cookie ? cookie(collected.cookie) : null);
  const surfaces = graphics.textures ? createSurfaces(renderer, graphics, mirrors, null, gather, maps ?? undefined) : null;
  surfaces?.light(lamp, skin.lamp.size);
  const room = rooms[theme], particles = post && graphics.particles && !reducedMotion ? createParticles(post.depth, () => camera.projectionMatrix.elements[5] * canvas.height / 2, { ...room, size: [...room.size] }) : null;
  particles?.fill({ drift: skin.drift, steam: [] }, 0, matchMedia("(max-width: 760px)").matches);

  const pace = createPace({ wanted: WANTED_MS, slow: SLOW_MS, most: graphics.pixels, least: LEAST, spare: () => !!post && (post.spare("lens") || post.spare("shade")), onPixels: () => fit() });
  const crowd = { most: graphics.lens ? small ? 2400 : 8000 : graphics.depth ? small ? 1600 : 3000 : 800, share: () => (graphics.depth ? small ? .75 : graphics.lens ? 1.5 : 1 : .6) * pace.crowd * wishes.particles };
  const seen = new THREE.Vector3(), project = (x: number, y: number) => {
    if (cabinet) cabinet.face.localToWorld(seen.set(x, y, 0)).project(camera);
    return { x: seen.x / 2 + .5, y: seen.y / 2 + .5 };
  };
  let layout: Layout | null = null, cabinet: Cabinet | null = null, tiles: ReturnType<typeof createTiles> | null = null, choice: ReturnType<typeof createMenu> | null = null;
  let last = first;
  function build(next: Layout) {
    tiles?.dispose();
    if (cabinet) { scene.remove(cabinet.body); clear(cabinet.body); }
    layout = next;
    cabinet = frames[theme](scene, next, words, skin, effects);
    createSign(theme, cabinet, next, effects);
    tiles = createTiles(scene, cabinet, next, { reducedMotion, blocks: skin.blocks, detailed: effects, theme, crowd, screen, project, onCut: around.cut, ground: room.base });
    choice = createMenu(cabinet.face, next, skin, words, () => { choice?.draw(last.menu); invalidate(); });
    choice.draw(last.menu);
    tiles.update(last.blocks, null, null);
    cabinet.score.draw(last.readings);
    cabinet.cover.draw(last.count);
  }

  const goal = { azimuth: turned.azimuth, polar: HOME.polar + turned.polar, zoom: turned.zoom }, view = { ...goal };
  const keep = () => { turned.azimuth = goal.azimuth; turned.polar = goal.polar - HOME.polar; turned.zoom = goal.zoom; };
  /** How near the camera is to the screen while a mode is chosen there, from 0 to 1, and how much nearer that is. */
  const dive = { at: 0, by: 1 };
  let fitted = "", distance = 60, shift = { x: 0, y: 0 }, size = { w: 1, h: 1 };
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
    const roomy = !next.row && box.height > 420;
    const over = roomy ? skin.over : .3, under = roomy ? skin.under : .3, beside = roomy ? 1.2 : .2;
    const wide = next.w + beside * 2, high = next.h + over + under;
    const unit = Math.min(box.width / wide, box.height / high);
    const reach = full.height / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    distance = reach / unit;
    dive.by = Math.max(1, Math.min(box.width / (next.w + .6), box.height / (next.h + 1)) / unit);
    middle.set(0, (over - under) / 2, 0);
    size = { w: full.width, h: full.height };
    shift = { x: full.width / 2 - (box.left - full.left + box.width / 2), y: full.height / 2 - (box.top - full.top + box.height / 2) };
    camera.aspect = full.width / full.height;
    invalidate();
  }
  function look() {
    const { azimuth } = view, angle = LEAN + view.polar, near = dive.at ** 2 * (3 - 2 * dive.at), away = distance / view.zoom / dive.by ** near;
    aim.copy(middle).multiplyScalar(1 - near);
    camera.position.set(Math.sin(azimuth) * Math.cos(angle) * away, Math.sin(angle) * away, Math.cos(azimuth) * Math.cos(angle) * away).add(aim);
    camera.lookAt(aim);
    if (wishes.shake) {
      camera.translateX(screen.push.x * .55);
      camera.translateY(screen.push.y * .55);
      camera.rotateZ(screen.push.roll);
    }
    calm.value.set(away + 12, 46, playing);
    if (around.dots) around.dots.value.x = away + 5;
    camera.setViewOffset(size.w, size.h, shift.x, shift.y, size.w, size.h);
    camera.updateMatrixWorld();
  }

  let tight = false;
  function feel(moment: Moment) {
    const shown = life.take(moment);
    if (!shown) return;
    around.feel?.(shown);
    cabinet?.feel?.(shown);
  }
  const flows = around.flows === true, lively = !reducedMotion && (graphics.particles || flows), rest = flows && graphics.particles ? FLOW_MS : IDLE_MS;
  /** The place has a clock of its own, which stands still while the page is hidden and never jumps after a slow picture. */
  let flow = 4.2;
  let frame = 0, before = 0, drawn = 0, dirty = true, disposed = false, resting = true, ready = false, shaded = false;
  function invalidate() {
    dirty = true;
    if (!frame && !disposed && !resting && ready) frame = requestAnimationFrame(render);
  }
  function draw(now: number, still = false) {
    renderer.toneMappingExposure = skin.exposure;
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
    flow += passed / 1000 * (wishes.still ? .3 : 1 - .15 * playing);
    let moving = false;
    const wanted = Number(!last.menu);
    if (playing !== wanted) { playing = reducedMotion ? wanted : clamp(playing + Math.sign(wanted - playing) * passed / 1800, 0, 1); moving = true; }
    if (life.step(passed / 1000)) moving = true;
    for (const key of ["azimuth", "polar", "zoom"] as const) {
      const left = goal[key] - view[key];
      if (Math.abs(left) < .0005) { view[key] = goal[key]; continue; }
      view[key] += left * (1 - Math.exp(-passed / 90));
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
    if (moving || dirty || lively) frame ||= requestAnimationFrame(render);
    else before = performance.now();
  }

  // Dragging looks around the cabinet; two fingers or the wheel come closer.
  const fingers = new Map<number, { x: number; y: number }>();
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const zoom = (by: number) => { goal.zoom = clamp(goal.zoom * by, .55, 1.7); keep(); invalidate(); };
  /** The plate of the menu under the pointer, and the one on which it went down. */
  const point = new THREE.Vector2();
  const aimed = (event: PointerEvent) => {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    return point.set((event.clientX - left) / width * 2 - 1, 1 - (event.clientY - top) / height * 2);
  };
  const under = (event: PointerEvent) => choice?.hit(aimed(event), camera) ?? -1;
  /** `sliding` is the plate whose knob follows the finger. */
  let held = -1, pointed = -1, walked = 0, sliding = -1;
  const slide = (event: PointerEvent, done = false) => { if (choice?.slides(sliding)) onSlide(sliding, choice.along(sliding, aimed(event), camera), done); };
  const hover = (at: number) => {
    if (at === pointed) return;
    pointed = at;
    if (at === -1) delete canvas.dataset.pointing; else canvas.dataset.pointing = "true";
    if (at >= 0) onPoint(at);
  };
  const down = (event: PointerEvent) => {
    walked = 0;
    held = event.isPrimary && !event.button ? under(event) : -1;
    if (held >= 0) onPoint(held);
    if (choice?.slides(held)) { sliding = held; held = -1; slide(event); }
    if (held !== -1) { choice?.press(held); invalidate(); }
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.dataset.dragging = "true";
  };
  const move = (event: PointerEvent) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) { hover(under(event)); return; }
    if (sliding >= 0) { if (event.isPrimary) slide(event); return; }
    const old = fingers.size === 2 ? apart() : 0, dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    walked += Math.hypot(dx, dy);
    if (held !== -1 && walked < 9) return;
    if (held !== -1) { held = -1; choice?.press(-1); }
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
    if (sliding >= 0 && event.isPrimary) { slide(event, true); sliding = -1; }
    if (held !== -1) {
      choice?.press(-1);
      invalidate();
      if (event.type === "pointerup" && under(event) === held) onPick(held);
      held = -1;
    }
    if (!fingers.size) delete canvas.dataset.dragging;
  };
  const wheel = (event: WheelEvent) => { event.preventDefault(); zoom(Math.exp(-event.deltaY * .001)); };
  /** A press must not take the focus from the menu. */
  const stay = (event: Event) => event.preventDefault();
  const observer = new ResizeObserver(fit);
  /** Follows the page and the pointer while this place is the one that is seen. */
  function listen(on: boolean) {
    observer.disconnect();
    if (on) { observer.observe(canvas); observer.observe(slot); }
    const change = on ? "addEventListener" : "removeEventListener";
    window[change]("scroll", fit, { passive: true });
    for (const [name, each] of [["mousedown", stay], ["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["wheel", wheel]] as const) canvas[change](name, each as EventListener, { passive: false });
    if (on) return;
    fingers.clear();
    held = pointed = sliding = -1;
    delete canvas.dataset.pointing;
    delete canvas.dataset.dragging;
  }
  function sleep() {
    resting = true;
    cancelAnimationFrame(frame);
    frame = 0;
    listen(false);
    // Only the place that is seen holds pictures as large as the window.
    post?.release();
    mirrors?.release();
    tiles?.release();
    lamp.shadow.map?.dispose();
    lamp.shadow.map = null;
  }
  fit();
  // Nothing stops the page while the picture is prepared.
  surfaces?.prepare(scene);
  // With effects everything is drawn as HDR light first, which takes shaders of its own.
  const hdr = post ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
  renderer.setRenderTarget(hdr);
  const compiled = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  const done = compiled.catch(() => {}).then(() => {
    hdr?.dispose();
    if (disposed) return;
    ripples?.draw(flow);
    // Shadows on the board belong to the blocks that fall there, so the light is collected before the first of them.
    renderer.toneMappingExposure = skin.exposure;
    gather?.bake({ ...collected, far: skin.far });
    ready = true;
    before = performance.now();
    // Shaders and pictures reach the graphics card with a picture of any size, so a small one will do.
    renderer.setPixelRatio(.2);
    if (tiles) tiles.warm(() => draw(before)); else draw(before);
    sleep();
  });

  return {
    /** Resolves when every shader is there and the first picture has been drawn. */
    done,
    update({ blocks, readings, count, menu }: Shown, impact: Impact | null, call: Call | null) {
      const old = last.blocks, started = !blocks.landed && old.landed > 0, counted = last.count;
      last = { blocks, readings, count, menu };
      choice?.draw(menu);
      if (!menu && pointed >= 0) hover(-1);
      tiles?.update(blocks, impact, call, !!menu);
      life.rest(!!menu);
      if (started) { life.fresh(); tight = false; }
      if (!reducedMotion && !menu) {
        const before = tight;
        tight = !blocks.over && isTight(blocks, tight);
        if (count !== counted) feel({ kind: count ? "count" : "start", level: 1, side: 0, force: 0, rows: 0, combo: 0 });
        for (const each of momentsOf(old, blocks, impact, { before, next: tight })) feel(each);
      }
      cabinet?.cover.draw(count);
      cabinet?.score.draw(readings);
      invalidate();
    },
    /** Takes over the canvas and draws its first picture at once. */
    wake(shown: Shown) {
      Object.assign(goal, { azimuth: turned.azimuth, polar: HOME.polar + turned.polar, zoom: turned.zoom });
      Object.assign(view, goal);
      this.update(shown, null, null);
      // It begins as near as the place before it was.
      dive.at = Number(!!shown.menu);
      playing = 1 - dive.at;
      choice?.step(0, true);
      resting = false;
      fitted = "";
      listen(true);
      fit();
      before = performance.now();
      draw(before);
      invalidate();
    },
    /** Draws once more, so that the canvas can be copied right after. */
    still() { draw(performance.now(), true); },
    sleep,
    press(action: BlockAction, held: boolean) { cabinet?.press(action, held); if (held && action === "down" && !reducedMotion) feel({ kind: "soft", level: 1, side: 0, force: 0, rows: 0, combo: 0 }); invalidate(); },
    /** The player has chosen another liveliness. */
    tune(next: Liveliness) { wishes = next; life.tune(next); invalidate(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      listen(false);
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
    },
  };
}
export type Arcade = ReturnType<typeof createArcade>;
