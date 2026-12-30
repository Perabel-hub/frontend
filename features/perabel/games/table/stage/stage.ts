import * as THREE from "three";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import type { ActionKind, DeskState } from "@/features/perabel/games/table/desk";
import type { Place } from "@/features/perabel/games/table/places";
import type { Aside } from "@/features/perabel/games/table/stage/desk-places";
import { createDeskScene } from "@/features/perabel/games/table/stage/desk-scene";
import { createMirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { createParticles } from "@/features/perabel/games/table/stage/effects/particles";
import { createPost } from "@/features/perabel/games/table/stage/effects/post";
import { createSurfaces } from "@/features/perabel/games/table/stage/effects/surfaces";
import { listen, type Focus, type Pointer } from "@/features/perabel/games/table/stage/input";
import { createMotion, type Motion } from "@/features/perabel/games/table/stage/motion";
import { clear, createSurroundings } from "@/features/perabel/games/table/stage/surroundings";
import { createView, type Frame } from "@/features/perabel/games/table/stage/view";

/** What a game gets to build its table with. */
export type Stage = {
  scene: THREE.Scene;
  motion: Motion;
  focus: Focus;
  /** A phone or small window, which gets simpler shapes. */
  compact: boolean;
  reducedMotion: boolean;
  /** The sharpness of textures seen at a flat angle. */
  anisotropy: number;
  /** Asks for a new picture. Nothing is drawn while the table is still, so a long game does not drain a phone. */
  invalidate: () => void;
  /** Hands over finishes of the game: they are dulled while the table lies flat, and thrown away with the scene. */
  own: (materials: Iterable<THREE.Material>) => void;
  /** Holds back the opening until `ready` is called, for a picture that is still loading. */
  wait: () => () => void;
  onLand: (light: boolean) => void;
};
/** What a game puts on the table. It only draws the state it is given. */
export type TableScene<State> = {
  frame: Frame;
  /** What the game keeps behind and in front of its frame. */
  aside?: Aside;
  /** Low pieces such as stones and cards need finer shadows and less light from the side. */
  low?: boolean;
  update: (state: State) => void;
  /** Moves what the game animates itself, and returns whether it is still moving. */
  step?: (now: number) => boolean;
  /** Everything in `motion` has arrived. */
  settle: () => void;
  /** The mouse or the keyboard points somewhere else. */
  refocus: () => void;
  active: () => boolean;
  pick: (pointer: Pointer) => number | null;
  walk: (from: number | null, x: number, z: number) => number | null;
};
export type StageOptions = {
  slot: HTMLElement;
  /** The part of the page in which the game and the things beside it are shown. */
  room: HTMLElement;
  place: Place;
  graphics: Graphics;
  reducedMotion: boolean;
  keyboard: boolean;
  rise: number;
  /** The first picture is complete, with everything that had to load. */
  onReady?: () => void;
  onRise: (progress: number) => void;
  onSettled: (open: boolean) => void;
  onPick: (at: number) => void;
  /** A button that lies on the table was pressed. */
  onPress: (button: ActionKind) => void;
  onCursor: (at: number) => void;
  onLand: (light: boolean) => void;
};

/** Dust and steam move this often while nothing else does. */
const DRIFT_MS = 33;
/** A picture that takes longer than this, this many times in a row, asks too much of the device. */
const SLOW_MS = 36, SLOW_TIMES = 14;

/** One table in the place the player chose: light, camera, input and the drawing loop for any game. */
export function createStage<State>(canvas: HTMLCanvasElement, options: StageOptions, build: (stage: Stage) => TableScene<State>) {
  const { slot, room, graphics, reducedMotion, keyboard, onPick, onPress, onCursor, onLand } = options;
  // With effects the scene is smoothed before it reaches the screen.
  const effects = graphics.colorGrade;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !effects, powerPreference: "high-performance" });
  const compact = matchMedia("(max-width: 760px)").matches;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = graphics.softShadows ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), motion = createMotion(scene);
  const focus: Focus = { hover: null, cursor: null };
  const materials = new Set<THREE.Material>();
  let waiting = 0, frame = 0, drift = 0, disposed = false, stale = true, ready = false, furnished = false;
  let before = 0, slow = 0;
  function invalidate() {
    stale = true;
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  const game = build({
    scene, motion, focus, compact, reducedMotion, invalidate, onLand,
    anisotropy: renderer.capabilities.getMaxAnisotropy(),
    own(added) { for (const material of added) materials.add(material); },
    wait() {
      waiting++;
      return () => { waiting--; invalidate(); };
    },
  });
  const desk = createDeskScene({ scene, ground: -game.frame.thick, across: game.frame.across, deep: game.frame.deep, aside: game.aside ?? { reach: 0 }, anisotropy: renderer.capabilities.getMaxAnisotropy(), reducedMotion, invalidate });
  const view = createView(canvas, renderer, { ...options, pixels: graphics.pixels, frame: game.frame, beside: aspect => desk.arrange(aspect) });
  for (const material of materials) if (material instanceof THREE.MeshStandardMaterial) view.calm(material);
  const surroundings = createSurroundings(renderer, scene, -game.frame.thick, graphics.textures);

  // One main light, a coloured rim and a soft fill; each place sets its own
  const fill = new THREE.HemisphereLight();
  const lamp = new THREE.SpotLight(0xffffff, 1, 0, 0.8, 0.9, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(compact ? 1024 : graphics.shadow);
  lamp.shadow.bias = -0.0004;
  lamp.shadow.camera.near = 5;
  lamp.shadow.camera.far = 48;
  const rim = new THREE.DirectionalLight();
  rim.position.set(8, 5, -9);
  scene.add(fill, lamp, lamp.target, rim);
  const post = effects ? createPost(renderer, graphics, lamp) : null;
  const mirrors = graphics.reflections ? createMirrors(renderer, scene) : null;
  const surfaces = createSurfaces(renderer, graphics, mirrors, post);
  const particles = graphics.particles && post ? createParticles(post.depth, () => view.reach(renderer.domElement.height)) : null;
  function enter(place: Place) {
    const { light, air, beams, grade } = surroundings.enter(place);
    surroundings.makeRoom(desk.buttons());
    mirrors?.tidy();
    particles?.fill(air, -game.frame.thick, compact);
    post?.enter(grade, beams);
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
    lamp.shadow.normalBias = (game.low ? 0.01 : 0.03) * (far ? 1.6 : 2.2);
    surfaces.light(lamp, light.size);
    rim.color.set(light.rim);
    rim.intensity = light.rimStrength * (game.low ? 0.6 : 1);
  }
  enter(options.place);

  /** Draws everything. Returns whether it has to be drawn once more, because something was smeared by its speed. */
  function paint(now = performance.now()) {
    const { stand } = view;
    stale = false;
    view.look();
    surfaces.prepare(scene);
    surroundings.draw(view.camera);
    renderer.shadowMap.needsUpdate = true;
    if (!post) {
      renderer.render(scene, view.camera);
      return false;
    }
    mirrors?.draw(view.camera, stand);
    const smeared = post.draw(scene, view.camera, now, reducedMotion ? 0 : stand, stand, surroundings.table);
    particles?.draw(renderer, view.camera, now, stand);
    return smeared;
  }
  /** Nothing but dust and steam has moved, so the last picture is used again. */
  function breathe() {
    if (drift || frame || disposed || !particles || reducedMotion || !view.stand) return;
    drift = window.setTimeout(() => {
      drift = 0;
      if (!frame && !disposed) frame = requestAnimationFrame(render);
    }, DRIFT_MS);
  }
  /** Shades fewer pixels when the device cannot keep up. */
  function pace(now: number, busy: boolean) {
    const passed = now - before;
    before = busy ? now : 0;
    if (!busy || passed > 400 || passed === now) return;
    slow = passed > SLOW_MS ? slow + 1 : Math.max(0, slow - 2);
    if (slow < SLOW_TIMES) return;
    slow = 0;
    if (view.ease()) view.fit();
  }
  function fit() {
    const change = view.fit();
    if (!change) return;
    surroundings.makeRoom(desk.buttons());
    // An emptied picture would flash, and while the table lies flat it has to stay exactly over the one in the page.
    if (change === "emptied" || view.stand < 1) paint();
    invalidate();
  }
  function render(now: number) {
    frame = 0;
    if (disposed) return;
    if (!stale && post) {
      post.refresh(view.stand);
      particles?.draw(renderer, view.camera, now, view.stand);
      breathe();
      return;
    }
    const { moving, rising } = view.step(now, !waiting);
    if (motion.step(now)) {
      motion.clear();
      game.settle();
    }
    const flipping = desk.step(now), busy = (game.step?.(now) ?? false) || flipping;
    const going = moving || motion.busy || busy;
    pace(now, going);
    const smeared = paint(now);
    if (!ready && !waiting) {
      ready = true;
      options.onReady?.();
    }
    if (rising) view.report();
    if (going || smeared) invalidate();
    else breathe();
  }

  const quiet = listen(canvas, {
    view, focus, keyboard, onPick, onPress, onCursor,
    active: game.active, pick: game.pick, walk: game.walk, onFocus: game.refocus, onTurn: invalidate,
    desk,
  });
  // The slot can move without changing size, for example when a notice appears above it.
  const observer = new ResizeObserver(fit);
  for (const element of [canvas, slot, room, slot.closest(".gm-game")]) if (element) observer.observe(element);
  addEventListener("scroll", fit, { passive: true });
  options.onRise(options.rise);

  return {
    update(state: State) {
      fit();
      game.update(state);
    },
    /** What lies beside the game. The first time, everything has to find its place. */
    furnish(state: DeskState) {
      if (!desk.update(state) && furnished) return;
      furnished = true;
      view.refit();
      fit();
    },
    show(open: boolean) { if (view.show(open)) invalidate(); },
    /** Moves the table to another place; the old picture fades out over the new one. */
    move(next: Place) {
      const old = document.createElement("canvas");
      if (!reducedMotion && canvas.width) {
        paint();
        old.width = canvas.width;
        old.height = canvas.height;
        old.getContext("2d")?.drawImage(canvas, 0, 0);
        old.className = "table-scene-old";
        old.ariaHidden = "true";
        canvas.after(old);
        old.addEventListener("animationend", () => old.remove());
      }
      enter(next);
      invalidate();
      paint();
    },
    /** Shows the way to the player's place. */
    arrive() { if (view.arrive()) invalidate(); },
    resetView() { view.reset(); invalidate(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(drift);
      observer.disconnect();
      removeEventListener("scroll", fit);
      quiet();
      desk.dispose();
      surroundings.dispose();
      particles?.dispose();
      mirrors?.dispose();
      surfaces.dispose();
      post?.dispose();
      clear(scene);
      canvas.parentElement?.querySelectorAll(".table-scene-old").forEach(old => old.remove());
      for (const material of materials) material.dispose();
      renderer.dispose();
    },
  };
}
export type LiveStage<State> = ReturnType<typeof createStage<State>>;
