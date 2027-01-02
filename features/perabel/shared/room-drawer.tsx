"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "@/features/i18n/language-provider";
import { ChevronRight, X } from "lucide-react";
import "@/features/perabel/shared/room-drawer.css";

export function RoomDrawer({
  title,
  id,
  onClose,
  children,
  heading,
  bodyClassName = "",
  bare = false,
}: {
  title: string;
  id: string;
  onClose: () => void;
  children: ReactNode;
  /** Stands beside the button that closes the drawer, instead of the title and how to close it. */
  heading?: string;
  bodyClassName?: string;
  /** True to leave out the heading. A swipe or a press beside the drawer closes it. */
  bare?: boolean;
}) {
  const t = useTranslation();
  const swipe = useRef<{x: number; y: number; at: number} | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  const pressed = useRef(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => { close.current = onClose; }, [onClose]);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const desktop = window.matchMedia("(min-width: 901px)");
    const onResize = () => { if (desktop.matches) close.current(); };
    desktop.addEventListener("change", onResize);
    onResize();
    return () => {
      desktop.removeEventListener("change", onResize);
      element?.close();
    };
  }, []);

  function dismiss() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
    else setClosing(true);
  }

  return (
    <dialog
      ref={dialog}
      id={id}
      className="room-drawer"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      // The tap on the table that opened the drawer is followed by a click, which would land on the drawer.
      onPointerDownCapture={() => { pressed.current = true; }}
      onClickCapture={(event) => { if (event.detail && !pressed.current) { event.preventDefault(); event.stopPropagation(); } }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
      onTouchStart={(event) => {
        const touch = event.touches[0];
        swipe.current = event.touches.length === 1 && !(event.target as Element).closest("input, textarea")
          ? { x: touch.clientX, y: touch.clientY, at: event.timeStamp } : null;
      }}
      onTouchCancel={() => { swipe.current = null; }}
      onTouchEnd={(event) => {
        const start = swipe.current;
        swipe.current = null;
        if (!start || event.touches.length) return;
        const touch = event.changedTouches[0];
        const distance = touch.clientX - start.x;
        const flick = distance > 23 && distance > (event.timeStamp - start.at) * .45;
        if ((distance > 64 || flick) && distance > Math.abs(touch.clientY - start.y)) dismiss();
      }}
    >
      <div className="room-drawer-surface" data-closing={closing}
        onAnimationEnd={(event) => { if (closing && event.target === event.currentTarget) onClose(); }}>
        {bare ? <div className="sr-only"><h2 id={`${id}-title`}>{title}</h2><button type="button" autoFocus onClick={dismiss}>{t("닫기")}</button></div>
          : <header className="room-drawer-heading" data-named={!!heading}>
          {!heading ? <div className="room-drawer-drag">
            <ChevronRight size={18} aria-hidden="true" />
            <div>
              <h2 id={`${id}-title`}>{title}</h2>
              <span>{t("오른쪽으로 밀어 닫기")}</span>
            </div>
          </div> : <><h2 id={`${id}-title`} className="sr-only">{title}</h2><strong className="room-drawer-name" title={heading}>{heading}</strong></>}
          <button type="button" aria-label={`${title} · ${t("닫기")}`} autoFocus onClick={dismiss}><X size={20} /></button>
        </header>}
        <div className={`room-drawer-body ${bodyClassName}`}>{children}</div>
      </div>
    </dialog>
  );
}
