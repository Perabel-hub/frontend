import * as THREE from "three";
import { HOVER_MS, type ActionKind } from "@/features/perabel/games/table/desk";
import type { DeskScene } from "@/features/perabel/games/table/stage/desk-scene";
import type { View } from "@/features/perabel/games/table/stage/view";

/** A finger that rests this long asks what something is instead of choosing it. */
const DRAG_THRESHOLD = 7, REST_MS = 350;
/** What a finger carries is held so many pixels above it, where it can be seen. */
const ABOVE_FINGER = 52;

/** Where the player points: a line from the eye through the pointer. */
export type Pointer = {
  ray: THREE.Raycaster;
  /** The point it meets at this height above the table, or null when it looks past it. The vector is reused. */
  at: (y: number) => THREE.Vector3 | null;
};
/** The place under the mouse and the one chosen with the keyboard. Places are numbered by the game. */
export type Focus = { hover: number | null; cursor: number | null };
/** Something that is carried over the table by hand. */
export type Carry = {
  /** The place from which it can be taken up under the pointer, or null where a drag turns the table. */
  grab: (pointer: Pointer) => number | null;
  /** It is taken up now. The answer says whether that place still has to be chosen. */
  start: (from: number) => boolean;
  move: (pointer: Pointer) => void;
  /** It is let go, or with `false` given back. The answer is the place where it was put down. */
  drop: (put: boolean) => number | null;
};
/** What the page is asked to tell about, and where the pointer is in the window. */
export type About = { name: string; x: number; y: number };
type Options = {
  view: View;
  focus: Focus;
  keyboard: boolean;
  /** Whether the player may act now, so that places light up under the mouse. */
  active: () => boolean;
  pick: (pointer: Pointer) => number | null;
  /** The place reached from `from` by one arrow key, or the first one when there is none yet. */
  walk: (from: number | null, x: number, z: number) => number | null;
  press?: (at: number | null) => void;
  carry?: Carry;
  about?: (pointer: Pointer, mouse: boolean) => string | null;
  onAbout?: (about: About | null) => void;
  onFocus: () => void;
  onCursor: (at: number) => void;
  onPick: (at: number) => void;
  onTurn: () => void;
  onPress: (button: ActionKind) => void;
  /** What lies on the table and hides what is behind it. */
  desk: DeskScene;
};

/** A tap plays, a drag turns the table, a wheel or pinch leans in, and the arrow keys walk over the places. The space bar belongs to the page. */
export function listen(canvas: HTMLCanvasElement, { view, focus, keyboard, active, pick, walk, press, carry, about, onAbout, onFocus, onCursor, onPick, onTurn, onPress, desk }: Options) {
  const ray = new THREE.Raycaster(), position = new THREE.Vector2(), hit = new THREE.Vector3();
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  const pointer: Pointer = { ray, at(y) { level.constant = -y; return ray.ray.intersectPlane(level, hit); } };
  function aim(event: PointerEvent, above = 0) {
    const rect = canvas.getBoundingClientRect();
    position.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - above - rect.top) / rect.height * 2);
    ray.setFromCamera(position, view.camera);
  }
  /** The button or the place under the pointer. */
  function find(event: PointerEvent, playing = true) {
    aim(event);
    const thing = desk.at(pointer);
    return { button: thing?.button ?? null, at: thing || !playing ? null : pick(pointer) };
  }
  let held: ActionKind | null = null;
  const hold = (next: ActionKind | null) => { if (held !== next) desk.hold(held = next); };

  let told: string | null = null, resting: ReturnType<typeof setTimeout> | undefined, asked = false;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const spot = { x: 0, y: 0 };
  function tell(event: PointerEvent | null) {
    const mouse = event?.pointerType === "mouse";
    if (event) { spot.x = event.clientX; spot.y = event.clientY; if (about) aim(event); }
    const name = event && about && !desk.at(pointer) ? about(pointer, mouse) : null;
    if (name !== told) {
      told = name;
      clearTimeout(waiting);
      if (!name || mouse) onAbout?.(null);
      if (name) { const say = () => onAbout?.({ name, ...spot }); if (mouse) waiting = setTimeout(say, HOVER_MS); else say(); }
    }
    return name !== null;
  }

  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; moved: boolean; azimuth: number; polar: number; grabbed: number | null } | null = null;
  let carrying = false;
  const letGo = (put: boolean) => { if (!carrying) return null; carrying = false; delete canvas.dataset.carrying; return carry!.drop(put); };
  let pinch: { gap: number; zoom: number } | null = null;
  const gap = () => { const [a, b] = [...pointers.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
  const setHover = (next: number | null) => {
    if (focus.hover === next && focus.cursor === null) return;
    focus.hover = next;
    focus.cursor = null;
    onFocus();
  };
  const events = {
    pointerdown(event: PointerEvent) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const { azimuth, polar, zoom } = view.angle;
      if (pointers.size === 1) {
        const { button, at } = find(event);
        drag = { x: event.clientX, y: event.clientY, moved: false, azimuth, polar, grabbed: button || at === null ? null : carry?.grab(pointer) ?? null };
        hold(button);
        press?.(at);
        asked = false;
        if (event.pointerType !== "mouse" && about) resting = setTimeout(() => { if (drag && !drag.moved && pointers.size === 1) asked = tell(event); }, REST_MS);
      } else { clearTimeout(resting); tell(null); hold(null); press?.(null); letGo(false); drag = null; if (pointers.size === 2) pinch = { gap: gap(), zoom }; }
    },
    pointermove(event: PointerEvent) {
      if (!pointers.has(event.pointerId)) {
        if (event.pointerType !== "mouse") return;
        const { button, at } = find(event, active());
        canvas.dataset.over = String(at !== null);
        canvas.toggleAttribute("data-press", button !== null);
        setHover(at);
        tell(event);
        return;
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && pointers.size === 2) view.zoom(pinch.zoom * gap() / pinch.gap);
      else if (drag) {
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;
        if (!drag.moved && drag.grabbed !== null) { carrying = true; canvas.dataset.carrying = "true"; if (carry!.start(drag.grabbed)) onPick(drag.grabbed); }
        drag.moved = true;
        clearTimeout(resting);
        tell(null);
        hold(null);
        press?.(null);
        canvas.dataset.dragging = "true";
        if (focus.hover !== null) setHover(null);
        if (carrying) { aim(event, event.pointerType === "mouse" ? 0 : ABOVE_FINGER); carry!.move(pointer); return; }
        view.turn(drag.azimuth - dx * 0.006, drag.polar - dy * 0.005);
      }
      onTurn();
    },
    pointerup(event: PointerEvent) {
      const tapped = drag && !drag.moved && !asked && pointers.size === 1 && pointers.has(event.pointerId);
      const pressed = held, put = letGo(true);
      release(event);
      if (put !== null) onPick(put);
      if (!tapped) return;
      const { button, at } = find(event);
      if (button && button === pressed) onPress(button);
      else if (at !== null && !pressed) onPick(at);
    },
    pointercancel: release,
    pointerleave() { if (!pointers.size) { setHover(null); tell(null); } },
    wheel(event: WheelEvent) {
      event.preventDefault();
      view.zoom(view.angle.zoom * Math.exp(-event.deltaY * 0.001));
      onTurn();
    },
    keydown(event: KeyboardEvent) {
      if (!keyboard) return;
      const steps: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const step = steps[event.key];
      if (step) {
        focus.cursor = walk(focus.cursor, ...step);
        if (focus.cursor !== null) onCursor(focus.cursor);
        onFocus();
      } else if (event.key === "Enter" && focus.cursor !== null) onPick(focus.cursor);
      else return;
      event.preventDefault();
    },
    blur() { if (focus.cursor !== null) { focus.cursor = null; onFocus(); } },
  };
  function release(event: PointerEvent) {
    letGo(false);
    pointers.delete(event.pointerId);
    clearTimeout(resting);
    if (event.pointerType !== "mouse") tell(null);
    if (pointers.size < 2) pinch = null;
    // Lifting one finger of a pinch must never play a piece or jerk the view.
    drag = null;
    hold(null);
    press?.(null);
    if (!pointers.size) delete canvas.dataset.dragging;
  }
  for (const [name, listener] of Object.entries(events)) canvas.addEventListener(name, listener as EventListener, { passive: false });
  return () => { letGo(false); clearTimeout(resting); tell(null); for (const [name, listener] of Object.entries(events)) canvas.removeEventListener(name, listener as EventListener); };
}
