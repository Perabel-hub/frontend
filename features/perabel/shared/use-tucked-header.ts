"use client";
import { useEffect, type RefObject } from "react";

/** How near the mouse has to come to the upper edge of the window, and how far below the header it may stay. */
const EDGE = 4, SLACK = 14, WAIT = 350;
/** What gives way to the header. It must not jump back from under the mouse. */
const MOVED = ".side-chat, .gm-mobile-toolbar";

/**
 * During a game the header stays above the window. The mouse at the upper edge calls it, and so does the keyboard.
 * It is told through `data-shown`, because the mouse moves far too often to render the page for it.
 */
export function useTuckedHeader(ref: RefObject<HTMLElement | null>, tucked: boolean) {
  useEffect(() => {
    const header = ref.current;
    if (!tucked || !header) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const keep = () => { clearTimeout(timer); timer = undefined; };
    const show = () => { keep(); header.dataset.shown = "true"; };
    const busy = () => !!header.querySelector("details[open], dialog[open], :focus-visible");
    const hide = () => { timer ??= setTimeout(() => { timer = undefined; if (!busy()) delete header.dataset.shown; }, WAIT); };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      // A pressed button means that the table is being turned.
      if (event.clientY <= EDGE && !event.buttons) show();
      else if (!header.dataset.shown) return;
      else if (event.clientY <= header.offsetHeight + SLACK || (event.target as Element).closest?.(MOVED)) keep();
      else hide();
    };
    // A quick mouse is out of the window before it was seen at the edge.
    const leave = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (event.clientY <= EDGE && !event.buttons) show();
      if (header.dataset.shown) hide();
    };
    const focus = () => { if (header.querySelector(":focus-visible")) show(); };
    const page = document.documentElement;
    addEventListener("pointermove", move);
    page.addEventListener("pointerleave", leave);
    header.addEventListener("focusin", focus);
    header.addEventListener("focusout", hide);
    return () => {
      keep();
      delete header.dataset.shown;
      removeEventListener("pointermove", move);
      page.removeEventListener("pointerleave", leave);
      header.removeEventListener("focusin", focus);
      header.removeEventListener("focusout", hide);
    };
  }, [ref, tucked]);
}
