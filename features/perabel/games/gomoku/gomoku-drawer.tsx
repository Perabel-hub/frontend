"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useDragControls, useReducedMotion } from "motion/react";
import { ChevronLeft, X } from "lucide-react";

export function GomokuDrawer({
  title,
  id,
  onClose,
  children,
}: {
  title: string;
  id: string;
  onClose: () => void;
  children: ReactNode;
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
      className="gm-drawer"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
    >
      <motion.div
        className="gm-drawer-surface"
        initial={reduced ? false : { x: "-100%" }}
        animate={{ x: closing ? "-100%" : 0 }}
        transition={{ duration: reduced ? 0 : 0.24, ease: "easeOut" }}
        onAnimationComplete={() => { if (closing) onClose(); }}
        drag="x"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.65, right: 0 }}
        dragSnapToOrigin
        onDragEnd={(_, info) => {
          if (info.offset.x < -70 || (info.offset.x < -20 && info.velocity.x < -450)) dismiss();
        }}
      >
        <header className="gm-drawer-heading">
          <div className="gm-drawer-drag" onPointerDown={(event) => drag.start(event)}>
            <ChevronLeft size={18} aria-hidden="true" />
            <div>
              <h2 id={`${id}-title`}>{title}</h2>
              <span>왼쪽으로 밀어서 닫기</span>
            </div>
          </div>
          <button type="button" aria-label={`${title} 닫기`} onClick={dismiss}><X size={20} /></button>
        </header>
        <div className="gm-drawer-body">{children}</div>
      </motion.div>
    </dialog>
  );
}
