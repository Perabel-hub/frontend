import * as THREE from "three";
import type { Place } from "@/features/perabel/games/table/places";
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
  place: Place;
  reducedMotion: boolean;
  keyboard: boolean;
  rise: number;
  onRise: (progress: number) => void;
  onSettled: (open: boolean) => void;
  onPick: (at: number) => void;
  onCursor: (at: number) => void;
  onLand: (light: boolean) => void;
};

/** One table in the place the player chose: light, camera, input and the drawing loop for any game. */
export function createStage<State>(canvas: HTMLCanvasElement, options: StageOptions, build: (stage: Stage) => TableScene<State>) {
  const { slot, reducedMotion, keyboard, onPick, onCursor, onLand } = options;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const compact = matchMedia("(max-width: 760px)").matches;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), motion = createMotion(scene);
  const focus: Focus = { hover: null, cursor: null };
  const materials = new Set<THREE.Material>();
  let waiting = 0, frame = 0, disposed = false;
  function invalidate() {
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
  const view = createView(canvas, renderer, { ...options, frame: game.frame });
  for (const material of materials) if (material instanceof THREE.MeshStandardMaterial) view.calm(material);
  const surroundings = createSurroundings(renderer, scene, -game.frame.thick);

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
    lamp.shadow.normalBias = (game.low ? 0.01 : 0.03) * (far ? 1.6 : 2.2);
    rim.color.set(light.rim);
    rim.intensity = light.rimStrength * (game.low ? 0.6 : 1);
  }
  enter(options.place);

  function paint() {
    view.look();
    surroundings.draw(view.camera);
    renderer.render(scene, view.camera);
  }
  function fit() {
    if (view.fit()) paint();
  }
  function render(now: number) {
    frame = 0;
    if (disposed) return;
    const { moving, rising } = view.step(now, !waiting);
    if (motion.step(now)) {
      motion.clear();
      game.settle();
    }
    const busy = game.step?.(now) ?? false;
    paint();
    if (rising) view.report();
    if (moving || motion.busy || busy) invalidate();
  }

  const quiet = listen(canvas, {
    view, focus, keyboard, onPick, onCursor,
    active: game.active, pick: game.pick, walk: game.walk, onFocus: game.refocus, onTurn: invalidate,
  });
  // The slot can move without changing size, for example when a notice appears above it.
  const observer = new ResizeObserver(fit);
  for (const element of [canvas, slot, slot.closest(".gm-game")]) if (element) observer.observe(element);
  addEventListener("scroll", fit, { passive: true });
  options.onRise(options.rise);

  return {
    update(state: State) {
      fit();
      game.update(state);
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
      paint();
    },
    resetView() { view.reset(); invalidate(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("scroll", fit);
      quiet();
      surroundings.dispose();
      clear(scene);
      canvas.parentElement?.querySelectorAll(".table-scene-old").forEach(old => old.remove());
      for (const material of materials) material.dispose();
      renderer.dispose();
    },
  };
}
export type LiveStage<State> = ReturnType<typeof createStage<State>>;
