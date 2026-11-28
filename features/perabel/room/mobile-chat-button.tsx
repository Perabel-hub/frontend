"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { MessageCircle } from "lucide-react";
import { clampChatButton, isChatButtonDrag, type ChatButtonPoint } from "@/features/perabel/room/chat-button-position";

const positionKey = "perabel:chat-button-position:v2";

export function MobileChatButton({ unread, open, onOpen }: { unread: number; open: boolean; onOpen: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const gesture = useRef<{ id: number; start: ChatButtonPoint; origin: ChatButtonPoint; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  function place(element: HTMLButtonElement, point: ChatButtonPoint) {
    const size = element.offsetWidth || 56;
    const next = clampChatButton(point, window.innerWidth, window.innerHeight, size);
    Object.assign(element.style, { left: `${next.x}px`, top: `${next.y}px`, right: "auto", bottom: "auto" });
    return next;
  }

  useEffect(() => {
    const element = button.current;
    if (!element) return;
    const restore = () => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(positionKey) ?? "null");
        if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y))
          place(element, { x: saved.x * window.innerWidth, y: saved.y * window.innerHeight });
      } catch {}
    };
    restore();
    window.addEventListener("resize", restore);
    return () => window.removeEventListener("resize", restore);
  }, []);

  function move(event: PointerEvent<HTMLButtonElement>) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const next = { x: event.clientX, y: event.clientY };
    current.moved ||= isChatButtonDrag(current.start, next);
    if (current.moved) place(event.currentTarget, { x: current.origin.x + next.x - current.start.x, y: current.origin.y + next.y - current.start.y });
  }

  function release(event: PointerEvent<HTMLButtonElement>, cancelled: boolean) {
    if (gesture.current?.id !== event.pointerId) return;
    if (!cancelled) move(event);
    const current = gesture.current;
    gesture.current = null;
    suppressClick.current = cancelled || current.moved;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (current.moved && !cancelled) {
      const rect = event.currentTarget.getBoundingClientRect();
      try { sessionStorage.setItem(positionKey, JSON.stringify({ x: rect.left / window.innerWidth, y: rect.top / window.innerHeight })); } catch {}
    }
  }

  return <button
    ref={button}
    type="button"
    className="mobile-chat-button"
    aria-label="채팅"
    title="터치하여 채팅 열기, 드래그하여 위치 이동"
    aria-describedby={unread > 0 ? "mobile-chat-unread" : undefined}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-controls={open ? "mobile-room-chat" : undefined}
    onPointerDown={(event) => {
      if (!event.isPrimary || event.button !== 0 || gesture.current) return;
      const rect = event.currentTarget.getBoundingClientRect();
      suppressClick.current = false;
      gesture.current = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: { x: rect.left, y: rect.top }, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={move}
    onPointerUp={(event) => release(event, false)}
    onPointerCancel={(event) => release(event, true)}
    onLostPointerCapture={() => { if (gesture.current) { gesture.current = null; suppressClick.current = true; } }}
    onClick={(event) => {
      if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return; }
      onOpen();
    }}
  >
    <MessageCircle size={25} aria-hidden="true" />
    {unread > 0 && <span id="mobile-chat-unread" className="mobile-chat-badge" role="status" aria-label={`안 읽은 채팅 ${Math.min(99, unread)}개`}>{Math.min(99, unread)}</span>}
  </button>;
}
