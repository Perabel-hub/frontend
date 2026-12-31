import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import { clear } from "@/features/perabel/games/table/stage/surroundings";
import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";
import { createCabinet, LEAN, type Cabinet, type Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import type { Cover } from "@/features/perabel/solo/blocks/arcade/cover";
import { createHall } from "@/features/perabel/solo/blocks/arcade/hall";
import { layoutFor, type Layout } from "@/features/perabel/solo/blocks/arcade/layout";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import { createSea } from "@/features/perabel/solo/blocks/arcade/sea";
import { skins } from "@/features/perabel/solo/blocks/arcade/skins";
import { createStand } from "@/features/perabel/solo/blocks/arcade/stand";
import { createTiles, type Blocks, type Call } from "@/features/perabel/solo/blocks/arcade/tiles";

export type ArcadeOptions = {
  /** The part of the page in which the cabinet is shown. The room around it fills the canvas. */
  slot: HTMLElement;
  graphics: Graphics;
  reducedMotion: boolean;
  words: Words;
  theme: Theme;
  onReady: () => void;
  /** The button on the screen of the machine was pressed. */
  onStart: () => void;
};
const FIELD_OF_VIEW = 34;
const IDLE_MS = 40, SLOW_MS = 36, SLOW_TIMES = 14;
const { clamp } = THREE.MathUtils;

/** The machine in the place the player chose, on which the blocks fall. It only draws the game it is given. */
export function createArcade(canvas: HTMLCanvasElement, { slot, graphics, reducedMotion, words, theme, onReady, onStart }: ArcadeOptions) {
  const skin = skins[theme], HOME = { azimuth: 0, polar: skin.polar, zoom: 1 };
  const effects = graphics.colorGrade;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !effects, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = skin.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, skin.far);
  const around = (theme === "sea" ? createSea : createHall)(scene, graphics.textures);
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

  let layout: Layout | null = null, cabinet: Cabinet | null = null, tiles: ReturnType<typeof createTiles> | null = null;
  let last: { blocks: Blocks; readings: Reading[]; cover: Cover | null } | null = null;
  function build(next: Layout) {
    tiles?.dispose();
    if (cabinet) { scene.remove(cabinet.body); clear(cabinet.body); }
    layout = next;
    cabinet = skin.wet ? createStand(scene, next, words, skin, effects) : createCabinet(scene, next, words, skin);
    tiles = createTiles(scene, cabinet, next, reducedMotion, skin.wet, effects);
    if (last) { tiles.update(last.blocks, null, null); cabinet.score.draw(last.readings); cabinet.cover.draw(last.cover); }
  }

  const composer = effects ? new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })) : null;
  if (composer) {
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), skin.bloom, .5, 1));
    composer.addPass(new OutputPass());
  }

  const view = { ...HOME }, goal = { ...HOME };
  let budget = graphics.pixels, fitted = "", distance = 60, shift = { x: 0, y: 0 }, size = { w: 1, h: 1 }, middle = new THREE.Vector3();
  function fit() {
    const full = canvas.getBoundingClientRect(), box = slot.getBoundingClientRect();
    if (!full.width || !full.height || box.width < 40 || box.height < 40) return;
    const key = [full.width, full.height, box.left, box.top, box.width, box.height, devicePixelRatio, budget].map(Math.round).join();
    if (key === fitted) return;
    fitted = key;
    const next = layoutFor(box.width, box.height);
    if (next !== layout) build(next);
    const ratio = Math.min(devicePixelRatio, 2, Math.max(.6, Math.sqrt(budget / (full.width * full.height))));
    renderer.setPixelRatio(ratio);
    renderer.setSize(full.width, full.height, false);
    composer?.setPixelRatio(ratio);
    composer?.setSize(full.width, full.height);
    // With room to spare the sign and the desk are seen as well; on a phone every pixel goes to the board.
    const roomy = !next.row && box.height > 520;
    const over = roomy ? 5.7 : .3, under = roomy ? 4.8 : .3, beside = roomy ? 1.2 : .2;
    const wide = next.w + beside * 2, high = next.h + over + under;
    const unit = Math.min(box.width / wide, box.height / high);
    distance = full.height / unit / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2));
    middle = new THREE.Vector3(0, (over - under) / 2, 0);
    size = { w: full.width, h: full.height };
    shift = { x: full.width / 2 - (box.left - full.left + box.width / 2), y: full.height / 2 - (box.top - full.top + box.height / 2) };
    camera.aspect = full.width / full.height;
    invalidate();
  }
  function look() {
    const { azimuth, polar, zoom } = view, angle = LEAN + polar, away = distance / zoom;
    camera.position.set(Math.sin(azimuth) * Math.cos(angle) * away, Math.sin(angle) * away, Math.cos(azimuth) * Math.cos(angle) * away).add(middle);
    camera.lookAt(middle);
    camera.setViewOffset(size.w, size.h, shift.x, shift.y, size.w, size.h);
    camera.updateMatrixWorld();
  }

  let frame = 0, before = 0, drawn = 0, slow = 0, dirty = true, disposed = false, ready = false;
  function invalidate() {
    dirty = true;
    if (!frame && !disposed && ready) frame = requestAnimationFrame(render);
  }
  function draw() {
    look();
    tiles?.prepare(renderer, camera);
    if (composer) composer.render(); else renderer.render(scene, camera);
  }
  function render(now: number) {
    frame = 0;
    if (disposed) return;
    const gap = now - before, passed = Math.min(50, gap);
    before = now;
    let moving = false;
    for (const key of ["azimuth", "polar", "zoom"] as const) {
      const left = goal[key] - view[key];
      if (Math.abs(left) < .0005) { view[key] = goal[key]; continue; }
      view[key] += left * (1 - Math.exp(-passed / 90));
      moving = true;
    }
    if (tiles?.step(passed)) moving = true;
    if (cabinet?.step(passed)) moving = true;
    if (cabinet?.cover.step(passed, now, reducedMotion || !graphics.particles)) moving = true;
    const busy = moving || dirty;
    // While nothing else moves, the other screens go on at their own pace.
    if (busy || (graphics.particles && !reducedMotion && now - drawn > IDLE_MS)) {
      if (graphics.particles && !reducedMotion && now - drawn > IDLE_MS / 2) around.step(now / 1000);
      dirty = false;
      drawn = now;
      draw();
      slow = busy && gap > SLOW_MS && gap < 400 ? slow + 1 : Math.max(0, slow - 2);
      if (slow >= SLOW_TIMES && budget > 5e5) {
        slow = 0;
        budget = Math.min(budget, canvas.width * canvas.height) * .7;
        fit();
      }
    }
    if (moving || dirty || (graphics.particles && !reducedMotion)) frame ||= requestAnimationFrame(render);
    else before = performance.now();
  }

  // The button on the screen is met by a ray from the eye through the finger.
  const ray = new THREE.Raycaster(), spot = new THREE.Vector2();
  let pressed: { x: number; y: number } | null = null;
  function meets(event: PointerEvent) {
    if (!cabinet || !ready) return false;
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(spot.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2), camera);
    return cabinet.cover.meets(ray);
  }
  function point(event: PointerEvent) {
    const over = meets(event);
    canvas.toggleAttribute("data-press", over);
    cabinet?.cover.point(over, !!pressed);
    invalidate();
  }

  // Dragging looks around the cabinet; two fingers or the wheel come closer.
  const fingers = new Map<number, { x: number; y: number }>();
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const zoom = (by: number) => { goal.zoom = clamp(goal.zoom * by, .55, 1.7); invalidate(); };
  const down = (event: PointerEvent) => {
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.dataset.dragging = "true";
    pressed = fingers.size === 1 && meets(event) ? { x: event.clientX, y: event.clientY } : null;
    point(event);
  };
  const move = (event: PointerEvent) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) { if (event.pointerType === "mouse") point(event); return; }
    // A finger that rests on the button does not turn the view.
    if (pressed) {
      if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < 8) return;
      pressed = null;
      point(event);
    }
    const old = fingers.size === 2 ? apart() : 0, dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (old) return zoom(apart() / old);
    goal.azimuth = clamp(goal.azimuth - dx * .005, -.95, .95);
    goal.polar = clamp(goal.polar + dy * .004, -.24, .5);
    invalidate();
  };
  const up = (event: PointerEvent) => {
    fingers.delete(event.pointerId);
    if (!fingers.size) delete canvas.dataset.dragging;
    const start = !!pressed && event.type === "pointerup" && meets(event);
    pressed = null;
    point(event);
    if (start) onStart();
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
  void renderer.compileAsync(scene, camera).catch(() => {}).then(() => {
    if (disposed) return;
    ready = true;
    before = performance.now();
    draw();
    onReady();
    invalidate();
  });

  return {
    update(blocks: Blocks, readings: Reading[], cover: Cover | null, impact: Impact | null, call: Call | null) {
      last = { blocks, readings, cover };
      tiles?.update(blocks, impact, call);
      cabinet?.cover.draw(cover);
      cabinet?.score.draw(readings);
      invalidate();
    },
    press(action: BlockAction, held: boolean) { cabinet?.press(action, held); invalidate(); },
    resetView() { Object.assign(goal, HOME); invalidate(); },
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
      composer?.passes.forEach(pass => pass.dispose());
      composer?.dispose();
      lamp.shadow.dispose();
      renderer.dispose();
    },
  };
}
export type Arcade = ReturnType<typeof createArcade>;
