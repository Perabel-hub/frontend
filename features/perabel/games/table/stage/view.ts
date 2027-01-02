import * as THREE from "three";

const FIELD_OF_VIEW = 30;
const TILT = THREE.MathUtils.degToRad(10);
/** Which part of the way the view goes in one frame: quickly after the hand, slowly when the player arrives. */
const FOLLOW = 0.16, ARRIVE = 0.05;

/** The part of the table that must stay in sight, centred at the origin with its surface at y = 0. */
export type Frame = {
  /** Width and depth. They have the proportions of the box in the page that the table is given. */
  across: number;
  deep: number;
  /** How far things reach above the surface, and how far the board under it stands off the table. */
  tall: number;
  thick: number;
  /** The angle from which the player looks, 0 being straight above. Without one it is almost that. */
  tilt?: number;
  /** The player always looks from the same side. A drag then moves a picture that was made larger, instead of turning the table. */
  fixed?: boolean;
};
type Options = {
  frame: Frame;
  /** The element the frame is fitted into; the picture around it fills the whole canvas. */
  slot: HTMLElement;
  /** The part of the page in which the table is shown. */
  room: HTMLElement;
  /** Further points that have to stay in sight there, for a room of these proportions. */
  beside: (aspect: number) => THREE.Vector3[];
  /** The most pixels to shade, so that a laptop does not have to fill a whole 4K screen twice over. */
  pixels: number;
  reducedMotion: boolean;
};

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The camera: it fits the frame into the page and lets the player turn it. */
export function createView(canvas: HTMLCanvasElement, renderer: THREE.WebGLRenderer, { frame, slot, room, beside, pixels, reducedMotion }: Options) {
  const { across, deep, tall, thick } = frame;
  const HOME = { azimuth: 0, polar: frame.tilt ?? TILT, zoom: 1 };
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 140);
  const goal = { ...HOME, x: 0, z: 0 }, view = { ...goal };
  /** A show may lean in a little, whatever the player has chosen. */
  let lean = 1;
  /** How far away the player sits, and how the picture is moved so that everything lies in the middle of its room. */
  let seat = { distance: 26, x: 0, y: 0 }, wanted = seat;
  let fitted = "", drawn = "", framed: { size: string; around: string } | null = null;
  let budget = pixels, pace = FOLLOW;
  let place = { width: 1, height: 1, left: 0, above: 0, fullWidth: 1, fullHeight: 1 };
  const centre = new THREE.Vector3(), HOME_AT = { ...HOME, x: 0, z: 0 };

  function aim({ azimuth, polar, zoom, x, z }: typeof HOME_AT) {
    centre.set(x, -0.2, z);
    const r = seat.distance / zoom;
    camera.position.set(Math.sin(azimuth) * Math.sin(polar) * r, Math.cos(polar) * r, Math.cos(azimuth) * Math.sin(polar) * r).add(centre);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
  }

  return {
    camera,
    /** Draws fewer pixels from now on. Returns false when there is nothing left to save. */
    ease() {
      if (budget <= 6e5) return false;
      budget = Math.min(budget, canvas.width * canvas.height) * 0.7;
      fitted = "";
      return true;
    },
    /** Something new has to stay in sight. */
    refit() { fitted = ""; },
    /** Looks from the player's place. */
    look() {
      camera.setViewOffset(place.width, place.height, place.left + seat.x, place.above + seat.y, place.fullWidth, place.fullHeight);
      aim({ ...view, zoom: view.zoom * lean });
    },
    /**
     * The frame is measured against the slot in the page layout,
     * and the same camera is then widened until the picture covers the whole canvas.
     * Returns whether anything had moved, and whether the picture was emptied and has to be drawn at once.
     */
    fit(): "moved" | "emptied" | null {
      const full = canvas.getBoundingClientRect(), box = slot.getBoundingClientRect(), free = room.getBoundingClientRect();
      if (!full.width || !full.height || !box.width || !box.height || !free.width || !free.height) return null;
      const left = full.left - box.left, above = full.top - box.top;
      const key = [full.width, full.height, box.width, box.height, left, above, free.left, free.top, free.width, free.height, devicePixelRatio].map(Math.round).join();
      if (key === fitted) return null;
      fitted = key;
      const ratio = Math.min(devicePixelRatio, 2, Math.max(budget < pixels ? 0.6 : 1, Math.sqrt(budget / (full.width * full.height))));
      const size = [full.width, full.height].map(Math.round).join(), emptied = drawn !== `${size} ${ratio}`;
      if (emptied) {
        drawn = `${size} ${ratio}`;
        renderer.setPixelRatio(ratio);
        renderer.setSize(full.width, full.height, false);
      }
      camera.clearViewOffset();
      camera.aspect = box.width / box.height;
      camera.updateProjectionMatrix();
      const corners = [-1, 1].flatMap(x => [-1, 1].flatMap(z => [tall, -thick].map(y => new THREE.Vector3(x * (across / 2), y, z * (deep / 2)))));
      corners.push(...beside(free.width / free.height));
      // What is seen now, told from the new place of the slot
      const grown = box.height / place.height;
      const gliding = seat !== wanted, before = { distance: seat.distance * grown, x: box.width / 2 - left - (place.width / 2 - place.left - seat.x), y: box.height / 2 - above - (place.height / 2 - place.above - seat.y) };
      /** The edges of everything in the pixels of the slot, seen from this far away. */
      const spread = (distance: number) => {
        seat = { distance, x: 0, y: 0 };
        aim(HOME_AT);
        const seen = corners.map(p => p.clone().project(camera)), x = seen.map(p => (p.x + 1) / 2 * box.width), y = seen.map(p => (1 - p.y) / 2 * box.height);
        return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) };
      };
      let near = 8, far = 90;
      for (let i = 0; i < 24; i++) {
        const middle = (near + far) / 2, { left, right, top, bottom } = spread(middle);
        if (right - left > free.width * 0.99 || bottom - top > free.height * 0.98) near = middle; else far = middle;
      }
      const edge = spread(far);
      wanted = {
        distance: far,
        x: (edge.left + edge.right) / 2 - (free.left - box.left + free.width / 2),
        y: (edge.top + edge.bottom) / 2 - (free.top - box.top + free.height / 2),
      };
      place = { width: box.width, height: box.height, left, above, fullWidth: full.width, fullHeight: full.height };
      // The chat glides by itself, so the table keeps up with it. When something else needs room or the things
      // beside the game are laid out differently, the table glides; a new window size is taken over at once.
      const around = [free.left, free.top, free.height, corners.length].map(Math.round).join();
      seat = !reducedMotion && framed?.size === size && (gliding || framed.around !== around) ? before : wanted;
      // Until things lie beside the game, nothing has been in its final place yet.
      framed = corners.length === 8 ? null : { size, around };
      return emptied ? "emptied" : "moved";
    },
    /** How many pixels one unit covers at a distance of one unit, on a canvas this high. */
    reach: (height: number) => height * camera.projectionMatrix.elements[5] / 2,
    /** Moves one frame towards where the view should be. Returns whether it is still on its way. */
    step() {
      let moving = false;
      for (const key of ["azimuth", "polar", "zoom", "x", "z"] as const) {
        const gap = goal[key] - view[key];
        if (Math.abs(gap) < 0.0004 || reducedMotion) view[key] = goal[key];
        else { view[key] += gap * pace; moving = true; }
      }
      if (!moving) pace = FOLLOW;
      if (seat !== wanted) {
        const keys = ["distance", "x", "y"] as const, near = keys.every(key => Math.abs(wanted[key] - seat[key]) < 0.02);
        const { lerp } = THREE.MathUtils;
        seat = near ? wanted : { distance: lerp(seat.distance, wanted.distance, 0.16), x: lerp(seat.x, wanted.x, 0.16), y: lerp(seat.y, wanted.y, 0.16) };
        moving = true;
      }
      return moving;
    },
    get angle() { return { ...goal }; },
    /** Starts further away and to the side, and glides to the player's place. Returns whether it moves. */
    arrive() {
      if (reducedMotion) return false;
      Object.assign(goal, HOME_AT);
      Object.assign(view, frame.fixed ? { ...HOME_AT, zoom: 0.84 } : { azimuth: -0.55, polar: HOME.polar + 0.6, zoom: 0.62 });
      pace = ARRIVE;
      return true;
    },
    turn(azimuth: number, polar: number) {
      pace = FOLLOW;
      goal.azimuth = azimuth;
      goal.polar = clamp(polar, 0.05, 1.25);
    },
    /** Moves the picture with the finger, as far as something of the game lies outside of it. Only for a fixed view. */
    pan(from: { x: number; z: number }, dx: number, dy: number) {
      pace = FOLLOW;
      const unit = 2 * Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2)) * seat.distance / goal.zoom / place.height, free = Math.max(0, 1 - 1 / goal.zoom);
      goal.x = clamp(from.x - dx * unit, -across / 2 * free, across / 2 * free);
      goal.z = clamp(from.z - dy * unit, -deep / 2 * free, deep / 2 * free);
    },
    fixed: !!frame.fixed,
    lean(amount: number) { lean = 1 + amount; },
    zoom(next: number) {
      pace = FOLLOW;
      goal.zoom = clamp(next, 0.7, 2.6);
      const free = Math.max(0, 1 - 1 / goal.zoom);
      goal.x = clamp(goal.x, -across / 2 * free, across / 2 * free);
      goal.z = clamp(goal.z, -deep / 2 * free, deep / 2 * free);
    },
    reset() { pace = FOLLOW; Object.assign(goal, HOME_AT, { azimuth: Math.round(goal.azimuth / (2 * Math.PI)) * 2 * Math.PI }); },
  };
}
export type View = ReturnType<typeof createView>;
