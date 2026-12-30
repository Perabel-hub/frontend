import * as THREE from "three";
import type { DeskScene } from "@/features/perabel/games/table/stage/desk-scene";
import type { View } from "@/features/perabel/games/table/stage/view";

const DRAG_THRESHOLD = 7;

/** Where the player points: a line from the eye through the pointer. */
export type Pointer = {
  ray: THREE.Raycaster;
  /** The point it meets at this height above the table, or null when it looks past it. The vector is reused. */
  at: (y: number) => THREE.Vector3 | null;
};
/** The place under the mouse and the one chosen with the keyboard. Places are numbered by the game. */
export type Focus = { hover: number | null; cursor: number | null };
type Options = {
  view: View;
  focus: Focus;
  keyboard: boolean;
  /** Whether the player may act now, so that places light up under the mouse. */
  active: () => boolean;
  pick: (pointer: Pointer) => number | null;
  /** The place reached from `from` by one arrow key, or the first one when there is none yet. */
  walk: (from: number | null, x: number, z: number) => number | null;
  onFocus: () => void;
  onCursor: (at: number) => void;
  onPick: (at: number) => void;
  onTurn: () => void;
  /** The buttons that lie on the table, if there are any. */
  desk?: DeskScene | null;
  onPress?: (id: string) => void;
  /** The space bar returns to the player's place and is not a way to play. */
  keepSpace?: boolean;
};

/** A tap plays, a drag turns the table, a wheel or pinch leans in, and the arrow keys walk over the places. */
export function listen(canvas: HTMLCanvasElement, { view, focus, keyboard, active, pick, walk, onFocus, onCursor, onPick, onTurn, desk, onPress, keepSpace }: Options) {
  const ray = new THREE.Raycaster(), position = new THREE.Vector2(), hit = new THREE.Vector3();
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  const pointer: Pointer = { ray, at(y) { level.constant = -y; return ray.ray.intersectPlane(level, hit); } };
  function aim(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    position.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(position, view.camera);
  }
  function find(event: PointerEvent) {
    aim(event);
    return desk?.covers(pointer) ? null : pick(pointer);
  }
  function button(event: PointerEvent) {
    if (!desk) return null;
    aim(event);
    const id = view.stand === 1 ? desk.find(pointer) : null;
    canvas.toggleAttribute("data-press", id !== null && event.pointerType === "mouse");
    desk.point(event.pointerType === "mouse" ? id : null);
    return id;
  }

  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; moved: boolean; azimuth: number; polar: number } | null = null;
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
      if (pointers.size === 1) drag = { x: event.clientX, y: event.clientY, moved: false, azimuth, polar };
      else { drag = null; if (pointers.size === 2) pinch = { gap: gap(), zoom }; }
    },
    pointermove(event: PointerEvent) {
      if (!pointers.has(event.pointerId)) {
        if (event.pointerType !== "mouse") return;
        const over = button(event) === null && active() ? find(event) : null;
        canvas.dataset.over = String(over !== null);
        setHover(over);
        return;
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch && pointers.size === 2) view.zoom(pinch.zoom * gap() / pinch.gap);
      else if (drag) {
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;
        drag.moved = true;
        canvas.dataset.dragging = "true";
        if (focus.hover !== null) setHover(null);
        view.turn(drag.azimuth - dx * 0.006, drag.polar - dy * 0.005);
      }
      onTurn();
    },
    pointerup(event: PointerEvent) {
      const tapped = drag && !drag.moved && pointers.size === 1 && pointers.has(event.pointerId);
      release(event);
      if (!tapped) return;
      const id = button(event);
      if (id !== null) {
        desk?.press(id);
        onPress?.(id);
        return;
      }
      const at = find(event);
      if (at !== null) onPick(at);
    },
    pointercancel: release,
    pointerleave() { if (!pointers.size) { setHover(null); desk?.point(null); } },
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
      } else if ((event.key === "Enter" || (event.key === " " && !keepSpace)) && focus.cursor !== null) onPick(focus.cursor);
      else return;
      event.preventDefault();
    },
    blur() { if (focus.cursor !== null) { focus.cursor = null; onFocus(); } },
  };
  function release(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    // Lifting one finger of a pinch must never play a piece or jerk the view.
    drag = null;
    if (!pointers.size) delete canvas.dataset.dragging;
  }
  for (const [name, listener] of Object.entries(events)) canvas.addEventListener(name, listener as EventListener, { passive: false });
  return () => { for (const [name, listener] of Object.entries(events)) canvas.removeEventListener(name, listener as EventListener); };
}
