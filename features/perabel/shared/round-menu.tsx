"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "@/features/perabel/shared/round-menu.css";

type Props = {
  label: string;
  /** What stands on the round button. */
  face: ReactNode;
  className: string;
  /** Fills the button, for something that is switched on. */
  on?: boolean;
  onOpen?: () => void;
  /** A press on a button inside `data-closes`, or on a switch marked with it, also closes the panel. */
  children: ReactNode;
};

/** A round button over the table that opens a small panel below it. */
export function RoundMenu({ label, face, className, on = false, onOpen, children }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => {
      // A dialog opened from the panel is closed first.
      if (event.key !== "Escape" || (event.target as Element).closest?.("dialog")) return;
      setOpen(false);
      button.current?.focus();
    };
    addEventListener("pointerdown", outside, true);
    addEventListener("keydown", escape);
    return () => { removeEventListener("pointerdown", outside, true); removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <div ref={box} className={`round-menu ${className}`}>
      <button ref={button} type="button" className="round-button" data-on={on} aria-label={label} title={label}
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { if (!open) onOpen?.(); setOpen(!open); }}>{face}</button>
      {open && <div id={id} className="round-panel" role="group" aria-label={label}
        onClick={(event) => {
          const target = event.target as Element;
          if (!target.closest("[data-closes] button, input[data-closes]")) return;
          setOpen(false);
          // The switch leaves the page with the panel, so the keyboard goes back to the round button.
          if (target.matches("input")) button.current?.focus();
        }}>
        {children}
      </div>}
    </div>
  );
}
