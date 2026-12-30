/** The doors of the entrance are a popover, because dialogs open above everything else on the page. */
let front: HTMLElement | null = null;

/** Keeps an element in front of every dialog until the returned function is called. */
export function holdFront(element: HTMLElement) {
  front = element;
  element.showPopover?.();
  return () => {
    if (front === element) front = null;
    if (element.isConnected) element.hidePopover?.();
  };
}

/** A dialog that has just opened goes behind what is held in front. */
export function keepFront() {
  if (!front?.isConnected || !front.hidePopover) return;
  // What opened last is on top. Both steps happen before the next picture, so nothing flickers.
  front.hidePopover();
  front.showPopover();
}
