"use client";
import { useEffect, useId, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { useRoomChatUnread } from "@/features/perabel/room/use-room-chat-unread";
import { useGameActions } from "@/features/perabel/shared/room-provider";
import type { GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/room/side-chat.css";

const key = "perabel:chat-popup";
function opened() {
  try { return localStorage.getItem(key) === "true"; } catch { return false; }
}

/** The chat of a computer: a round button that opens a popup over the table, which keeps its size. `children` stand beside the button. */
export function SideChat({ room, children }: { room: GameRoom; children?: React.ReactNode }) {
  const t = useTranslation(), client = useGameActions(), id = useId();
  const [open, setOpen] = useState(opened);
  const popup = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  const unread = useRoomChatUnread(client, open, true);
  const label = open ? t("채팅 닫기") : t("채팅 열기");
  function show(next: boolean) {
    setOpen(next);
    try { localStorage.setItem(key, String(next)); } catch { /* The choice holds for this visit. */ }
  }
  useEffect(() => {
    const own = popup.current;
    if (!open || !own) return;
    const escape = (event: KeyboardEvent) => {
      // Escape also ends the writing of a Korean or Japanese syllable.
      if (event.key !== "Escape" || event.isComposing) return;
      show(false);
      button.current?.focus();
    };
    own.addEventListener("keydown", escape);
    return () => own.removeEventListener("keydown", escape);
  }, [open]);
  return (
    <aside className="gm-sidebar side-chat" data-open={open}>
      <div className="side-tools">
        <button ref={button} type="button" className="round-button side-chat-button" aria-expanded={open} aria-controls={id} title={label}
          aria-label={!open && unread ? `${label}, ${unread}` : label} onClick={() => show(!open)}>
          <MessageCircle size={21} aria-hidden="true" />
          {!open && unread > 0 && <b aria-hidden="true">{Math.min(99, unread)}</b>}
        </button>
        {children}
      </div>
      <div ref={popup} id={id} className="side-chat-popup"><RoomChat room={room} /></div>
    </aside>
  );
}
