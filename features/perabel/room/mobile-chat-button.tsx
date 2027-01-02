"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { MessageCircle } from "lucide-react";

export function MobileChatButton({ unread, open, onOpen }: { unread: number; open: boolean; onOpen: () => void }) {
  const t = useTranslation();
  return <button
    type="button"
    className="mobile-chat-button"
    aria-label={t("채팅")}
    title={t("채팅")}
    aria-describedby={unread > 0 ? "mobile-chat-unread" : undefined}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-controls={open ? "mobile-room-chat" : undefined}
    onClick={onOpen}
  >
    <MessageCircle size={25} aria-hidden="true" />
    {unread > 0 && <span id="mobile-chat-unread" className="mobile-chat-badge" role="status" aria-label={t(`안 읽은 채팅 ${Math.min(99, unread)}개`)}>{Math.min(99, unread)}</span>}
  </button>;
}
