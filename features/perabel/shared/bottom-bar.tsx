"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { QuickActions } from "@/features/perabel/shared/match-actions";
import "@/features/perabel/shared/bottom-bar.css";

/**
 * What the player presses to play, always at the bottom of the window and never on the board.
 * It leaves an empty place of its size where it was put, so that nothing lies under it.
 * In 3D it is hidden when all it offers lies on the table as well (`onDesk`).
 * On a phone it also holds the actions of the match; without anything else to press it is only there for them.
 */
export function BottomBar({ className = "", label, mine, onDesk, children }: { className?: string; label?: string; mine?: boolean; onDesk?: boolean; children?: ReactNode }) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const page = slot?.closest("main"), bare = children ? undefined : "", spare = onDesk || !children ? "" : undefined;
  useEffect(() => {
    const own = bar.current;
    if (!slot || !page || !own) return;
    const measure = () => {
      const { left, width } = slot.getBoundingClientRect();
      page.style.setProperty("--foot", `${Math.ceil(own.getBoundingClientRect().height)}px`);
      page.style.setProperty("--bar-left", `${left}px`);
      page.style.setProperty("--bar-width", `${width}px`);
    };
    measure();
    const observer = new ResizeObserver(measure), game = slot.closest(".gm-game");
    for (const element of [own, slot, page, game]) if (element) observer.observe(element);
    addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      removeEventListener("resize", measure);
      for (const name of ["--foot", "--bar-left", "--bar-width"]) page.style.removeProperty(name);
    };
  }, [slot, page]);
  return <div ref={setSlot} className="bottom-space" data-bare={bare}>
    {page && createPortal(<div ref={bar} className={`bottom-bar ${className}`} role={label ? "group" : undefined} aria-label={label} data-turn={mine ? "mine" : undefined} data-bare={bare} data-on-desk={spare}><QuickActions place="bar" />{children}</div>, page)}
  </div>;
}
