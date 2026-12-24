"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { memo, useState } from "react";
import { useGameActions } from "@/features/perabel/shared/room-provider";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { MobileChatButton } from "@/features/perabel/room/mobile-chat-button";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { useRoomChatUnread } from "@/features/perabel/room/use-room-chat-unread";
import type { RoomChatScrollPosition } from "@/features/perabel/room/room-chat-scroll";
import type { GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/room/mobile-room-chat.css";

export const MobileRoomChat = memo(function MobileRoomChat({ room, onOpen }: { room: GameRoom; onOpen?: () => void }) {
  const t = useTranslation();
  const client = useGameActions();
  const [open, setOpen] = useState(false);
  const [atBottom, setAtBottom] = useState(false);
  const [position] = useState<RoomChatScrollPosition>(() => ({ initialized: false, anchorId: null, offset: 0, scrollTop: 0 }));
  const unread = useRoomChatUnread(client, open && atBottom);

  return <>
    <MobileChatButton unread={unread} open={open} onOpen={() => { setAtBottom(false); setOpen(true); onOpen?.(); }} />
    {open && <RoomDrawer id="mobile-room-chat" title={room.status === "playing" ? t("대국 채팅") : t("대기방 채팅")} bodyClassName="mobile-room-chat-body" onClose={() => { setOpen(false); setAtBottom(false); }}>
      <RoomChat room={room} scrollPosition={position} unreadCount={unread} onAtBottomChange={setAtBottom} />
    </RoomDrawer>}
  </>;
});
