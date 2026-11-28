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
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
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
