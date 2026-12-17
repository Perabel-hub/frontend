import { useRef, type HTMLAttributes } from "react";

// A drag may still synthesize a click on the link or button where it began.
export function useClickGuard(): HTMLAttributes<HTMLElement> {
  const press = useRef<{ x: number; y: number; dragged: boolean } | null>(null);
  function track(event: React.PointerEvent<HTMLElement>) {
    const start = press.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6)
      start.dragged = true;
  }
  return {
    onDragStart: (event) => event.preventDefault(),
    onPointerDownCapture(event) {
      press.current = { x: event.clientX, y: event.clientY, dragged: false };
    },
    onPointerMoveCapture: track,
    onPointerUpCapture: track,
    onPointerCancelCapture() { press.current = null; },
    onClickCapture(event) {
      if (event.detail && press.current?.dragged) {
        event.preventDefault();
        event.stopPropagation();
      }
      press.current = null;
    },
  };
}
