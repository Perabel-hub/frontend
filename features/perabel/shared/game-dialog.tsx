"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TriangleAlert, X } from "lucide-react";
import { keepFront } from "@/features/perabel/shared/front-layer";
import "@/features/perabel/shared/game-dialog.css";
export function GameDialog({
  title,
  onClose,
  children,
  className = "",
  dismissible = true,
  showCloseButton = dismissible,
  icon,
  tone,
  scenery,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  dismissible?: boolean;
  showCloseButton?: boolean;
  /** A small picture of what the dialog is about, in the medal beside its title. */
  icon?: ReactNode;
  /** "danger" for what cannot be taken back. */
  tone?: "danger";
  /** Fills the window behind the dialog, which then becomes a card in front of it. */
  scenery?: ReactNode;
}) {
  const t = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  function isBackdrop(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target !== e.currentTarget) return false;
    const edge = scenery ? e.currentTarget.querySelector(".game-dialog-card") : null;
    const { left, right, top, bottom } = (edge ?? e.currentTarget).getBoundingClientRect();
    return e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom;
  }
  const reduced = useReducedMotion();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    keepFront();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`game-dialog ${className}`}
      data-tone={tone}
      data-scenic={scenery ? true : undefined}
      aria-label={title}
      role={dismissible ? "dialog" : "alertdialog"}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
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
      {scenery}
      <motion.div
        className={scenery ? "game-dialog-card" : undefined}
        initial={reduced ? false : scenery ? { opacity: 0, scale: 0.86, y: 44 } : { opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={scenery ? { type: "spring", stiffness: 210, damping: 21, delay: 0.4 } : { type: "spring", stiffness: 330, damping: 28 }}
      >
        <div className="game-dialog-heading" data-dismissible={dismissible && showCloseButton} data-icon={!!icon}>
          {icon && <span className="game-dialog-icon" aria-hidden="true">{icon}</span>}
          <h2>{title}</h2>
          {dismissible && showCloseButton && <button type="button" className="icon-button" aria-label={t("닫기")} onClick={onClose}>
            <X size={18} />
          </button>}
        </div>
        {children}
      </motion.div>
    </dialog>
  );
}

export function WarningDialog({ message, onClose }: { message: string; onClose?: () => void }) {
  const t = useTranslation();
  const [dismissed, setDismissed] = useState(false);
  if (!message || dismissed) return null;
  function close() {
    setDismissed(true);
    onClose?.();
  }
  return (
    <GameDialog title={t("알림")} onClose={close} showCloseButton={false} className="warning-dialog" icon={<TriangleAlert />} tone="danger">
      <p role="alert">{t(message)}</p>
      <div className="dialog-actions">
        <button type="button" className="warning-confirm" onClick={close}>{t("확인")}</button>
      </div>
    </GameDialog>
  );
}
