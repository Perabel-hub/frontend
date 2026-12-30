import * as THREE from "three";

/** Standing up from the flat table, or lying down again. */
const RISE_MS = 1050;
const FIELD_OF_VIEW = 30;

/** The part of the table that must stay in sight, centred at the origin with its surface at y = 0. */
export type Frame = {
  /** Width and depth. They have the proportions of the flat table, which this part covers exactly from above. */
  across: number;
  deep: number;
  /** How far things reach above the surface, and how far the board under it stands off the table. */
  tall: number;
  thick: number;
  /** The angle from which the player looks, 0 being straight above. */
  tilt: number;
};
type Options = {
  frame: Frame;
  /** The element the frame is fitted into; the picture around it fills the whole canvas. */
  slot: HTMLElement;
  /** 0 starts the table lying flat, 1 standing in 3D. */
  rise: number;
  /** The most pixels to shade, so that a laptop does not have to fill a whole 4K screen twice over. */
  pixels: number;
  reducedMotion: boolean;
  onRise: (progress: number) => void;
  onSettled: (open: boolean) => void;
};

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The camera: it fits the frame into the page, stands up from the flat table and lets the player turn it. */
export function createView(canvas: HTMLCanvasElement, renderer: THREE.WebGLRenderer, { frame, slot, rise: start, pixels, reducedMotion, onRise, onSettled }: Options) {
  const { across, deep, tall, thick } = frame;
  const HOME = { azimuth: 0, polar: frame.tilt, zoom: 1 };
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 140);
  const goal = { ...HOME }, view = { ...HOME };
  let distance = 26, fitted = "";
  let rise = start, open = rise === 1, clock = 0;
  /** Seen from here, straight above, the frame covers the flat table exactly. */
  const overhead = deep / 2 / Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)) + 0.2;
  const varnish = new Map<THREE.MeshPhysicalMaterial, { roughness: number; clearcoat: number }>();
  let budget = pixels;
  let place = { width: 1, height: 1, left: 0, above: 0, fullWidth: 1, fullHeight: 1, shift: 0 };
  const centre = new THREE.Vector3(0, -0.2, 0);

  function aim({ azimuth, polar, zoom }: typeof HOME) {
    const r = distance / zoom;
    camera.position.set(Math.sin(azimuth) * Math.sin(polar) * r, Math.cos(polar) * r, Math.cos(azimuth) * Math.sin(polar) * r).add(centre);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
  }

  return {
    camera,
    /** How far the table stands: 0 looks straight down on it, 1 is the player's place. */
    get stand() { return THREE.MathUtils.smootherstep(rise, 0.26, 1); },
    /** Draws fewer pixels from now on. Returns false when there is nothing left to save. */
    ease() {
      if (budget <= 6e5) return false;
      budget = Math.min(budget, canvas.width * canvas.height) * 0.7;
      fitted = "";
      return true;
    },
    /** Finishes that would mirror the lamp from straight above and wash the picture out. */
    calm(material: THREE.MeshStandardMaterial) {
      const finish = material as THREE.MeshPhysicalMaterial;
      if (!varnish.has(finish)) varnish.set(finish, { roughness: finish.roughness, clearcoat: finish.clearcoat });
    },
    /** Looks from the player's place, or from somewhere between that and straight above. */
    look() {
      const tilt = THREE.MathUtils.smootherstep(rise, 0.26, 1), { lerp } = THREE.MathUtils;
      const turns = Math.round(view.azimuth / (2 * Math.PI)) * 2 * Math.PI;
      for (const [material, { roughness, clearcoat }] of varnish) {
        material.roughness = lerp(1, roughness, tilt);
        if (clearcoat) material.clearcoat = lerp(0.001, clearcoat, tilt);
      }
      camera.setViewOffset(place.width, place.height, place.left, place.above - place.shift * tilt, place.fullWidth, place.fullHeight);
      aim({ azimuth: lerp(turns, view.azimuth, tilt), polar: lerp(0.001, view.polar, tilt), zoom: distance / lerp(overhead, distance / view.zoom, tilt) });
    },
    /**
     * The frame fills the slot in the page layout exactly where the flat table would be,
     * and the same camera is then widened until the picture covers the whole canvas.
     * Returns whether anything had moved.
     */
    fit() {
      const full = canvas.getBoundingClientRect(), box = slot.getBoundingClientRect();
      if (!full.width || !full.height || !box.width || !box.height) return false;
      const left = full.left - box.left, above = full.top - box.top;
      const key = [full.width, full.height, box.width, box.height, left, above, devicePixelRatio].map(Math.round).join();
      if (key === fitted) return false;
      fitted = key;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(budget < pixels ? 0.6 : 1, Math.sqrt(budget / (full.width * full.height)))));
      renderer.setSize(full.width, full.height, false);
      camera.clearViewOffset();
      camera.aspect = box.width / box.height;
      camera.updateProjectionMatrix();
      const corners = [-1, 1].flatMap(x => [-1, 1].flatMap(z => [tall, -thick].map(y => new THREE.Vector3(x * (across / 2), y, z * (deep / 2)))));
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
      return true;
    },
    /** How many pixels one unit covers at a distance of one unit, on a canvas this high. */
    reach: (height: number) => height * camera.projectionMatrix.elements[5] / 2,
    /** Moves one frame towards where the view should be. `ready` is false until the first picture is complete. */
    step(now: number, ready: boolean) {
      let moving = false;
      for (const key of ["azimuth", "polar", "zoom"] as const) {
        const gap = goal[key] - view[key];
        if (Math.abs(gap) < 0.0004 || reducedMotion) view[key] = goal[key];
        else { view[key] += gap * 0.16; moving = true; }
      }
      const goalRise = Number(open), rising = rise !== goalRise;
      // The first frames prepare the picture, and a slow one must not make the table jump.
      if (rising && (ready || reducedMotion)) {
        const passed = clock ? Math.min(40, now - clock) / RISE_MS : 0;
        clock = now;
        rise = reducedMotion ? goalRise : clamp(rise + (open ? passed : -passed), 0, 1);
      }
      return { moving: moving || rising, rising };
    },
    /** Tells the page how far the table has risen, once that picture has been drawn. */
    report() {
      onRise(rise);
      if (rise === Number(open)) onSettled(open);
    },
    /** Stands the table up in 3D or lays it flat; it can turn back halfway. Returns whether it has to move. */
    show(next: boolean) {
      open = next;
      clock = 0;
      if (rise !== Number(open)) return true;
      onSettled(open);
      return false;
    },
    get angle() { return { ...goal }; },
    turn(azimuth: number, polar: number) {
      goal.azimuth = azimuth;
      goal.polar = clamp(polar, 0.05, 1.25);
    },
    zoom(next: number) { goal.zoom = clamp(next, 0.7, 2.6); },
    reset() { Object.assign(goal, HOME, { azimuth: Math.round(goal.azimuth / (2 * Math.PI)) * 2 * Math.PI }); },
  };
}
export type View = ReturnType<typeof createView>;
