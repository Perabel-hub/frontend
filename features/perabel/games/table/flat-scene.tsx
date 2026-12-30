"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Place } from "@/features/perabel/games/table/places";
import "@/features/perabel/games/table/flat-scene.css";

/** The part of the place that is on the picture, in units of the 3D table. Its middle lies under the middle of the game. */
const WIDE = 38, DEEP = 24;
/** The table lies a little below the top of the game, so from above it looks this much smaller. */
const BELOW = 0.96;

/** The place around the flat table as it is seen from straight above. `units` is the width of the game on the 3D table. */
export function FlatScene({ place, units }: { place: Place; units: number }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const page = slot?.closest("main"), box = slot?.parentElement;
  useEffect(() => {
    if (!page || !box) return;
    const lay = () => {
      const own = layer.current, { left, top, width, height } = box.getBoundingClientRect();
      if (!own || !width) return;
      const x = left + width / 2, y = top + height / 2, { clientWidth, clientHeight } = own;
      // On a narrow screen the picture grows until it reaches every edge.
      const unit = Math.max(width / units * BELOW, 2 * Math.max(x, clientWidth - x) / WIDE, 2 * Math.max(y, clientHeight - y) / DEEP);
      own.style.setProperty("--wide", `${unit * WIDE}px`);
      own.style.setProperty("--deep", `${unit * DEEP}px`);
      own.style.setProperty("--x", `${x - unit * WIDE / 2}px`);
      own.style.setProperty("--y", `${y - unit * DEEP / 2}px`);
    };
    lay();
    const observer = new ResizeObserver(lay);
    for (const element of [box, page, box.closest(".gm-game"), box.closest(".gm-main, .board-stage"), layer.current]) if (element) observer.observe(element);
    addEventListener("scroll", lay, { passive: true });
    return () => { observer.disconnect(); removeEventListener("scroll", lay); };
  }, [page, box, units]);
  return <span ref={setSlot} hidden>{page && createPortal(
    <div ref={layer} className="flat-scene" aria-hidden="true" style={{ "--picture": `url("/textures/tables/${place}.webp")` } as CSSProperties} />, page)}</span>;
}
