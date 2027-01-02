"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { TriangleAlert, X } from "lucide-react";
import { bannerPicture } from "@/features/perabel/shared/game-pictures";
import { keepFront } from "@/features/perabel/shared/front-layer";
import type { GameType } from "@/features/perabel/shared/types";
import "@/features/perabel/shared/game-dialog.css";

/** The picture of a game behind the title of a dialog. */
export const dialogPhoto = (game: GameType) => ({ "--photo": `url("${bannerPicture(game)}")` }) as CSSProperties;

export function GameDialog({
  title,
  onClose,
  children,
  className = "",
  dismissible = true,
  showCloseButton = dismissible,
  icon,
  tone,
  ask = false,
  photo,
  scenery,
  settled = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  dismissible?: boolean;
  showCloseButton?: boolean;
  /** A small picture of what the dialog is about, beside its title. */
  icon?: ReactNode;
  /** "danger" for what cannot be taken back. */
  tone?: "danger";
  /** A short message or question: the icon stands over the title, and everything is centred. */
  ask?: boolean;
  /** The game that the dialog is about, whose photo lies behind the title. */
  photo?: GameType;
  /** Fills the window behind the dialog, which then becomes a card in front of it. */
  scenery?: ReactNode;
  /** The card comes at once and nearly in its place, because what it is about has already been seen. */
  settled?: boolean;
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
      data-ask={ask || undefined}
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
        className={scenery ? "game-dialog-card" : "game-dialog-sheet"}
        // Without scenery the whole window moves, from its stylesheet.
        initial={reduced || !scenery ? false : settled ? { opacity: 0, scale: 0.96 } : { opacity: 0, scale: 0.86, y: 44 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={settled ? { duration: 0.42, ease: [0.22, 1, 0.36, 1] } : { type: "spring", stiffness: 210, damping: 21, delay: 0.4 }}
      >
        <div className="game-dialog-heading" data-dismissible={dismissible && showCloseButton} data-icon={!!icon} data-photo={photo} style={photo && dialogPhoto(photo)}>
          {icon && <span className="game-dialog-icon" aria-hidden="true">{icon}</span>}
          <h2>{title}</h2>
          {dismissible && showCloseButton && <button type="button" className="icon-button" aria-label={t("닫기")} onClick={onClose}>
            <X size={20} />
          </button>}
        </div>
        <div className="game-dialog-body">{children}</div>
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
    <GameDialog title={t("알림")} onClose={close} showCloseButton={false} className="warning-dialog" icon={<TriangleAlert />} ask>
      <p role="alert">{t(message)}</p>
      <div className="dialog-actions">
        <button type="button" className="primary-button warning-confirm" onClick={close}>{t("확인")}</button>
      </div>
    </GameDialog>
  );
}
