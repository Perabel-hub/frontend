"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useDragControls, useReducedMotion } from "motion/react";
import { ChevronRight, X } from "lucide-react";
import "@/features/perabel/shared/room-drawer.css";

export function RoomDrawer({
  title,
  id,
  onClose,
  children,
  showHeading = true,
  bodyClassName = "",
}: {
  title: string;
  id: string;
  onClose: () => void;
  children: ReactNode;
  showHeading?: boolean;
  bodyClassName?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  const [closing, setClosing] = useState(false);
  const reduced = useReducedMotion();
  const drag = useDragControls();

  useEffect(() => { close.current = onClose; }, [onClose]);
  useEffect(() => {
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element?.showModal();
    const desktop = window.matchMedia("(min-width: 901px)");
    const onResize = () => { if (desktop.matches) close.current(); };
    desktop.addEventListener("change", onResize);
    onResize();
    return () => {
      desktop.removeEventListener("change", onResize);
      element?.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  function dismiss() {
    if (reduced) onClose();
    else setClosing(true);
  }

  return (
    <dialog
      ref={dialog}
      id={id}
      className="room-drawer"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
      onPointerDownCapture={(event) => {
        if (event.button !== 0 || !event.isPrimary || closing) return;
        if ((event.target as Element).closest("dialog") !== event.currentTarget) return;
        drag.start(event);
      }}
    >
      <motion.div
        className="room-drawer-surface"
        initial={reduced ? false : { x: "100%" }}
        animate={{ x: closing ? "100%" : 0 }}
        transition={{ duration: reduced ? 0 : 0.24, ease: "easeOut" }}
        onAnimationComplete={() => { if (closing) onClose(); }}
        drag="x"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.65 }}
        dragSnapToOrigin
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) <= Math.abs(info.offset.y)) return;
          if (info.offset.x > 70 || (info.offset.x > 20 && info.velocity.x > 450)) dismiss();
        }}
      >
        <header className="room-drawer-heading" data-compact={!showHeading}>
          {showHeading ? <div className="room-drawer-drag">
            <ChevronRight size={18} aria-hidden="true" />
            <div>
              <h2 id={`${id}-title`}>{title}</h2>
              <span>화면 어디서든 오른쪽으로 밀어 닫기</span>
            </div>
          </div> : <h2 id={`${id}-title`} className="sr-only">{title}</h2>}
          <button type="button" aria-label={`${title} 닫기`} onClick={dismiss}><X size={20} /></button>
        </header>
        <div className={`room-drawer-body ${bodyClassName}`}>{children}</div>
      </motion.div>
    </dialog>
  );
}
