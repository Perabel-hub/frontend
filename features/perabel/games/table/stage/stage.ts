import * as THREE from "three";
import { clock } from "@/features/perabel/shared/effects/clock";
import type { Graphics } from "@/features/perabel/games/table/graphics";
import type { ActionKind, DeskState } from "@/features/perabel/games/table/desk";
import type { Place } from "@/features/perabel/games/table/places";
import type { Aside, Spot } from "@/features/perabel/games/table/stage/desk-places";
import { isWide } from "@/features/perabel/games/table/stage/desk-places";
import { createDeskScene } from "@/features/perabel/games/table/stage/desk-scene";
import { cookie } from "@/features/perabel/games/table/stage/effects/cookies";
import { createGather, type Gathering } from "@/features/perabel/games/table/stage/effects/gather";
import { createMirrors } from "@/features/perabel/games/table/stage/effects/mirrors";
import { createParticles } from "@/features/perabel/games/table/stage/effects/particles";
import { createPost } from "@/features/perabel/games/table/stage/effects/post";
import { createSurfaces } from "@/features/perabel/games/table/stage/effects/surfaces";
import { listen, type About, type Focus, type Pointer, type Carry } from "@/features/perabel/games/table/stage/input";
import { createMotion, type Motion } from "@/features/perabel/games/table/stage/motion";
import { bakePicture } from "@/features/perabel/games/table/stage/effects/bake-picture";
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
  graphics: Graphics;
  canvas: HTMLCanvasElement;
  /** From where the table is seen. It only exists once the game has been built. */
  camera: () => THREE.PerspectiveCamera;
  /** How far the lights of the room are turned down, from 0 to 1. */
  mood: { dim: number };
  /** Bends the finished picture: `vec2 bendAt(vec2 at, out float part)` tells where the light of a pixel comes from and how far its colours part. Nothing happens on a device without a last pass. */
  bend: (shader: string, uniforms: Record<string, THREE.IUniform>) => void;
  /** Hands over finishes of the game: they are thrown away with the scene. */
  own: (materials: Iterable<THREE.Material>) => void;
  /** Paints a picture once on the graphics card; `fragment` writes `gl_FragColor` from `vUv`. Throw it away with the scene. */
  bake: (fragment: string, size: number, color?: boolean) => THREE.WebGLRenderTarget;
  /** Brings the eye closer by this part, 0 being the player's own view. */
  lean: (amount: number) => void;
  /** Holds back the opening until `ready` is called, for a picture that is still loading. */
  wait: () => () => void;
  /** Makes every shader of the scene ready, also of what is not seen yet, for pictures that are drawn into `target`. */
  compile: (target: THREE.WebGLRenderTarget | null) => Promise<unknown>;
  onLand: (light: boolean) => void;
};
/** What a game puts on the table. It only draws the state it is given. */
export type TableScene<State> = {
  frame: Frame;
  /** What the game keeps behind and in front of its frame. */
  aside?: Aside;
  /** What the game lays beside its frame when the picture is wide or narrow. It has to stay in sight as well. */
  spread?: (wide: boolean) => Spot[];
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
  /** The name of something under the pointer that the page can tell about. */
  about?: (pointer: Pointer, mouse: boolean) => string | null;
  /** Lets the player take something up and put it down elsewhere without letting go. Without it every drag turns the table. */
  carry?: Carry;
  /** A finger or the mouse rests on this place, or on none any more. */
  press?: (at: number | null) => void;
  /** The doors open and the player takes a seat. */
  arrive?: () => void;
  dispose?: () => void;
};
export type StageOptions = {
  slot: HTMLElement;
  /** The part of the page in which the game and the things beside it are shown. */
  room: HTMLElement;
  place: Place;
  graphics: Graphics;
  reducedMotion: boolean;
  keyboard: boolean;
  /** The first picture is complete, with everything that had to load. */
  onReady?: () => void;
  /** The picture has become wide enough for things beside the game, or too narrow. */
  onSpread?: (wide: boolean) => void;
  onPick: (at: number) => void;
  /** A button that lies on the table was pressed. */
  onPress: (button: ActionKind) => void;
  onCursor: (at: number) => void;
  /** The mouse has stayed over something the page can tell about, or a finger rests on it; null once it has gone. */
  onAbout?: (about: About | null) => void;
  onLand: (light: boolean) => void;
};

/** The largest blur behind the game, as a part of the height of the picture. */
const LENS = 0.012;
/** The probes that hold the light in the air of a room. */
const AIR: Gathering["grid"] = { at: [0, 0, 0], size: [44, 8, 30], count: [4, 2, 3], strength: 1, everywhere: true };
/** How far a place moves to the right when a game has something large there. */
const SHIFT = 1.8;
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
  // The canvas may have belonged to another table before, whose blending would spoil the pictures that are baked now.
  renderer.resetState();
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
  const edge = new THREE.Vector3();
  function invalidate() {
    stale = true;
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  const mood = { dim: 0 }, usual = { lamp: 0, fill: 0, rim: 0, mirror: 1 };
  const game = build({
    scene, motion, focus, compact, reducedMotion, invalidate, onLand, graphics, canvas, mood,
    camera: () => view.camera,
    bend: (shader, uniforms) => post?.bend(shader, uniforms),
    bake: (fragment, size, color = false) => bakePicture(renderer, fragment, size, color),
    lean: (amount) => view.lean(amount),
    anisotropy: renderer.capabilities.getMaxAnisotropy(),
    own(added) { for (const material of added) materials.add(material); },
    wait() {
      waiting++;
      return () => { waiting--; invalidate(); };
    },
    compile(target) {
      // The light of the room is only collected once nothing is waited for, but its probes are part of every shader.
      if (uncollected && room3) gather?.prepare(AIR);
      const grids = scene.children.filter((thing): thing is THREE.Object3D & { isLight?: boolean } => "isLightProbeGrid" in thing), before = renderer.getRenderTarget();
      // They are only counted among the lights if they say that they are some.
      for (const grid of grids) grid.isLight = true;
      renderer.setRenderTarget(target);
      const done = renderer.compileAsync(scene, view.camera);
      renderer.setRenderTarget(before);
      for (const grid of grids) delete grid.isLight;
      return done;
    },
  });
  const desk = createDeskScene({ scene, ground: -game.frame.thick, across: game.frame.across, deep: game.frame.deep, aside: game.aside ?? { reach: 0 }, anisotropy: renderer.capabilities.getMaxAnisotropy(), reducedMotion, invalidate });
  let extra: Spot[] = [], spread: boolean | null = null;
  function beside(aspect: number) {
    const points = desk.arrange(aspect), wide = isWide(aspect);
    if (wide !== spread) { spread = wide; extra = game.spread?.(wide) ?? []; options.onSpread?.(wide); }
    // Without anything on the desk nothing is in its final place yet.
    return points.length ? [...points, ...extra.flatMap(({ x, z, w, d }) => [-1, 1].flatMap(a => [-1, 1].map(b => new THREE.Vector3(x + a * w / 2, 0, z + b * d / 2))))] : points;
  }
  /** The place moves along, so that the game and what lies beside it are in the middle of the real table. */
  function makeRoom() {
    surroundings.shift(extra.length ? SHIFT : 0);
    surroundings.makeRoom([...desk.buttons(), ...extra], graphics.lens);
  }
  const view = createView(canvas, renderer, { ...options, pixels: graphics.pixels, frame: game.frame, beside });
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
  const gather = graphics.depth ? createGather(renderer, scene) : null, surfaces = createSurfaces(renderer, graphics, mirrors, post, gather);
  /** The collected light is out of date: after a move, and once more when the last picture has been loaded. */
  let uncollected = true, room3: ReturnType<typeof surroundings.enter> | null = null;
  const particles = graphics.particles && post ? createParticles(post.depth, () => view.reach(renderer.domElement.height)) : null;
  function enter(place: Place) {
    room3 = surroundings.enter(place);
    room3.table.traverse(object => { if (object.userData.lens) object.visible = graphics.lens; });
    const { light, air, beams, grade } = room3;
    uncollected = true;
    makeRoom();
    mirrors?.tidy();
    particles?.fill(air, -game.frame.thick, compact);
    post?.enter(grade, beams);
    renderer.toneMappingExposure = light.exposure;
    fill.color.set(light.sky);
    fill.groundColor.set(light.ground);
    fill.intensity = light.ambient;
    lamp.map?.dispose();
    lamp.map = graphics.depth && light.cookie ? cookie(light.cookie) : null;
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
    remember();
  }
  function remember() { Object.assign(usual, { lamp: lamp.intensity, fill: fill.intensity, rim: rim.intensity, mirror: scene.environmentIntensity }); }
  /** A show may turn down the lights of the room, but never to nothing. */
  function darken() {
    const left = 1 - 0.8 * mood.dim;
    lamp.intensity = usual.lamp * left;
    fill.intensity = usual.fill * left;
    rim.intensity = usual.rim * left;
    scene.environmentIntensity = usual.mirror * left;
  }
  enter(options.place);
  /** Takes the light of the room and of the lamp as it is thrown back, in place of the even light from above. */
  function collect() {
    const around = gather && room3 && surroundings.around();
    if (!around) return;
    const { light, walls } = room3!, ground = -game.frame.thick, sky = new THREE.Color(light.sky).multiplyScalar(light.ambient), even = sky.r * .21 + sky.g * .72 + sky.b * .07;
    fill.intensity = light.ambient;
    scene.environmentIntensity = 1;
    gather.bake({
      // As bright together as the even light was, but from where it really comes.
      beyond: { cube: around.cube, light: light.mirror + even * .85 / (Math.PI * around.bright), mirror: light.mirror },
      grid: { ...AIR, at: [0, ground + 4, 0] },
      probe: { at: [0, ground + 5, 0], min: [-walls.half, ground, -walls.half], max: [walls.half, ground + walls.high, walls.half] },
      plane: { at: [0, ground + .07, 0], w: 46, d: 32, strength: 1 }, far: 400,
    });
    fill.intensity = light.ambient * .22;
  }

  /** Draws everything. */
  function paint(now = performance.now()) {
    stale = false;
    view.look();
    surfaces.prepare(scene);
    if (uncollected && !waiting) { uncollected = false; collect(); remember(); }
    darken();
    surroundings.draw(view.camera);
    renderer.shadowMap.needsUpdate = true;
    if (!post) {
      renderer.render(scene, view.camera);
      return;
    }
    mirrors?.draw(view.camera, 1);
    // What lies further away than the game loses its sharpness.
    let far = 0;
    for (const x of [-1, 1]) for (const z of [-1, 1]) far = Math.max(far, -edge.set(x * game.frame.across / 2, 0, z * game.frame.deep / 2).applyMatrix4(view.camera.matrixWorldInverse).z);
    post.draw(scene, view.camera, 1, { far: far + 1, wide: LENS, sky: false });
    particles?.draw(renderer, view.camera, now, 1);
  }
  /** Nothing but dust and steam has moved, so the last picture is used again. */
  function breathe() {
    if (drift || frame || disposed || !particles || reducedMotion) return;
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
    if (post?.spare("lens")) invalidate();
    else if (view.ease()) view.fit();
    else post?.spare("shade");
  }
  function fit() {
    const change = view.fit();
    if (!change) return;
    makeRoom();
    // An emptied picture would flash.
    if (change === "emptied") paint();
    invalidate();
  }
  function render(now: number) {
    frame = 0;
    if (disposed) return;
    if (!stale && post) {
      post.refresh();
      particles?.draw(renderer, view.camera, now, 1);
      breathe();
      return;
    }
    const moving = view.step();
    if (motion.step(clock.stamp(now))) {
      motion.clear();
      game.settle();
    }
    const flipping = desk.step(now), busy = (game.step?.(clock.stamp(now)) ?? false) || flipping;
    const going = moving || motion.busy || busy;
    pace(now, going);
    paint(now);
    if (!ready && !waiting) {
      ready = true;
      options.onReady?.();
    }
    if (going) invalidate();
    else breathe();
  }

  const quiet = listen(canvas, {
    view, focus, keyboard, onPick, onPress, onCursor,
    active: game.active, pick: game.pick, walk: game.walk, press: game.press, carry: game.carry, about: game.about, onAbout: options.onAbout, onFocus: game.refocus, onTurn: invalidate,
    desk,
  });
  // The slot can move without changing size, for example when a notice appears above it.
  const observer = new ResizeObserver(fit);
  for (const element of [canvas, slot, room, slot.closest(".gm-game")]) if (element) observer.observe(element);
  addEventListener("scroll", fit, { passive: true });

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
    arrive() { game.arrive?.(); if (view.arrive()) invalidate(); },
    /** A light runs once round this player on the card. */
    shine(seat: number) { desk.shine(seat); },
    resetView() { view.reset(); invalidate(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(drift);
      observer.disconnect();
      removeEventListener("scroll", fit);
      quiet();
      game.dispose?.();
      desk.dispose();
      surroundings.dispose();
      particles?.dispose();
      mirrors?.dispose();
      surfaces.dispose();
      gather?.dispose();
      lamp.map?.dispose();
      post?.dispose();
      clear(scene);
      canvas.parentElement?.querySelectorAll(".table-scene-old").forEach(old => old.remove());
      for (const material of materials) material.dispose();
      // The picture itself takes the most room, and a page may only keep a few of them.
      renderer.setSize(1, 1, false);
      renderer.dispose();
      // The same canvas may get another table in the same breath.
      setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss(); });
    },
  };
}
export type LiveStage<State> = ReturnType<typeof createStage<State>>;
