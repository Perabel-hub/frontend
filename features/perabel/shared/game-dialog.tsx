"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import "@/features/perabel/shared/game-dialog.css";
export function GameDialog({
  title,
  onClose,
  children,
  className = "",
  dismissible = true,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  dismissible?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  function isBackdrop(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target !== e.currentTarget) return false;
    const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
    return e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom;
  }
  const reduced = useReducedMotion();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`game-dialog ${className}`}
      aria-label={title}
      role={dismissible ? "dialog" : "alertdialog"}
      onCancel={(e) => {
        e.preventDefault();
        if (dismissible) onClose();
      }}
      onPointerDownCapture={(e) => {
        backdropPress.current = isBackdrop(e);
      }}
      onPointerCancel={() => { backdropPress.current = false; }}
      onClick={(e) => {
        if (dismissible && backdropPress.current && isBackdrop(e)) onClose();
        backdropPress.current = false;
      }}
    >
      <motion.div
        initial={reduced ? false : { opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 330, damping: 26 }}
      >
        <div className="game-dialog-heading" data-dismissible={dismissible}>
          <h2>{title}</h2>
          {dismissible && <button className="icon-button" aria-label="닫기" onClick={onClose}>
            <X size={18} />
          </button>}
        </div>
        {children}
      </motion.div>
    </dialog>
  );
}
