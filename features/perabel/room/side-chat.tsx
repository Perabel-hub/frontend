"use client";
import { useState } from "react";
import { MessageCircle, PanelRightClose } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { useRoomChatUnread } from "@/features/perabel/room/use-room-chat-unread";
import { useGameActions } from "@/features/perabel/shared/room-provider";
import type { GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/room/side-chat.css";

const key = "perabel:3d-chat";
function opened() {
  let saved: string | null = null;
  try { saved = localStorage.getItem(key); } catch { /* A wide window starts with the chat open. */ }
  return saved === null ? matchMedia("(min-width: 1200px)").matches : saved === "true";
}

/** The chat of a computer. Over the 3D table (`glass`) it clings to the right edge and can be closed. */
export function SideChat({ room, glass, children }: { room: GameRoom; glass: boolean; children?: React.ReactNode }) {
  const t = useTranslation(), client = useGameActions();
  const [open, setOpen] = useState(opened);
  const unread = useRoomChatUnread(client, open || !glass, true);
  function show(next: boolean) {
    setOpen(next);
    try { localStorage.setItem(key, String(next)); } catch { /* The choice holds for this visit. */ }
  }
  return (
    <aside className="gm-sidebar" data-glass={glass} data-open={open || !glass}>
      {children}
      <RoomChat room={room} />
      {glass && (
        <button type="button" className="side-chat-tab" aria-expanded={open} title={open ? t("채팅 닫기") : t("채팅 열기")}
          aria-label={open ? t("채팅 닫기") : unread ? `${t("채팅 열기")}, ${unread}` : t("채팅 열기")} onClick={() => show(!open)}>
          {open ? <PanelRightClose size={20} aria-hidden="true" /> : <MessageCircle size={20} aria-hidden="true" />}
          {!open && unread > 0 && <b aria-hidden="true">{unread}</b>}
        </button>
      )}
    </aside>
  );
}
