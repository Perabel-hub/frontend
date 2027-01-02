"use client";
import { useLanguage, useTranslation } from "@/features/i18n/language-provider";
import { memo, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LoaderCircle, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameActions, useGameSelector } from "@/features/perabel/shared/room-provider";
import { memberName, roomMembers, ROOM_CHAT_PENDING_LIMIT, type GameRoom } from "@/features/perabel/shared/types";

import { RoomAvatar, RoomIdentity } from "@/features/perabel/room/room-profile";
import { rememberRoomChatScroll, restoreRoomChatScroll, type RoomChatScrollPosition } from "@/features/perabel/room/room-chat-scroll";
import { roomChatMessages, roomChatMessageKey } from "@/features/perabel/room/room-chat-messages";
import "@/features/perabel/room/room-chat.css";

export const RoomChat = memo(function RoomChat({ room, scrollPosition, unreadCount = 0, onAtBottomChange }: {
  room: GameRoom;
  scrollPosition?: RoomChatScrollPosition;
  unreadCount?: number;
  onAtBottomChange?: (atBottom: boolean) => void
}) {
  const t = useTranslation();

  const { locale } = useLanguage();

  const client = useGameActions();

  const viewerId = useGameSelector((state) => state.viewerId);

  const status = useGameSelector((state) => state.status);

  const chatOutbox = useGameSelector((state) => state.chatOutbox);

  const chatLabel = room.status === "playing" ? "대국 채팅" : "대기방 채팅";

  const { profile } = useContext(RoomIdentity);

  const [text, setText] = useState("");

  const draft = useRef("");

  const pendingCount = chatOutbox.filter((message) => message.roomCode === room.roomCode && message.delivery === "sending").length;

  const waiting = pendingCount >= ROOM_CHAT_PENDING_LIMIT;

  const messages = useMemo(() => roomChatMessages(room.roomCode, room.chat ?? [], chatOutbox), [room.roomCode, room.chat, chatOutbox]);

  const log = useRef<HTMLDivElement>(null);

  const follow = useRef(true);

  const restored = useRef(false);

  useLayoutEffect(() => {

    const element = log.current;

    if (!element) return;

    const syncScroll = () => {
      // A native dialog is still hidden when its children's layout effects run.

      if (element.clientHeight <= 0) return;

      if (!restored.current && scrollPosition) {

        restoreRoomChatScroll(element, scrollPosition, unreadCount, viewerId);

        follow.current = element.scrollHeight - element.scrollTop - element.clientHeight < 60;

      } else if (follow.current) element.scrollTop = element.scrollHeight;

      restored.current = true;

      if (scrollPosition) rememberRoomChatScroll(element, scrollPosition);

      onAtBottomChange?.(element.scrollHeight - element.scrollTop - element.clientHeight <= 2);

    };

    syncScroll();

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(syncScroll);

    observer?.observe(element);

    return () => observer?.disconnect();

  }, [room.chat, chatOutbox, scrollPosition, unreadCount, viewerId, onAtBottomChange]);

  return (
    <section className="room-chat" aria-label={t(chatLabel)}>
      <header>
        <MessageCircle size={18} />
        <h2>{t("채팅")}</h2>
      </header>
      <div

        ref={log}

        className="room-chat-log"

        role="log"

        aria-live="polite"

        aria-relevant="additions"

        onScroll={() => {

          const el = log.current;

          if (el) {

            follow.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 60;

            if (scrollPosition) rememberRoomChatScroll(el, scrollPosition);

            onAtBottomChange?.(el.scrollHeight - el.scrollTop - el.clientHeight <= 2);

          }

        }}

      >
        {!messages.length && <p className="room-chat-empty">{t("메시지 없음")}</p>}
        {messages.map((message) => {

          const own = message.playerId === viewerId;

          const index = roomMembers(room).indexOf(message.playerId);

          return (
            <div

              key={roomChatMessageKey(message)}

              data-chat-message={roomChatMessageKey(message)}

              data-player-id={message.playerId}

              data-delivery={message.delivery ?? "sent"}

              className={`room-chat-message ${own ? "is-mine" : ""}`}

            >
              <RoomAvatar id={message.playerId} number={index + 1} />
              <div className="room-chat-body">
                <span className="room-chat-meta">
                  <span className="room-chat-author">
                    {index < 0
                      ? t("퇴장한 참가자")
                      : memberName(
                        room,
                        message.playerId,
                        viewerId,
                        profile.name,
                      )}
                  </span>
                  <span className="room-chat-delivery-slot">
                    {message.delivery === "sending" ? <span className="room-chat-delivery" role="status" aria-label={t("전송 중")}><LoaderCircle className="room-chat-sending-spinner" size={13} aria-hidden="true" /></span> : message.delivery === "failed" ? <span className="room-chat-failed" role="status" title={message.error && t(message.error)}>{t("전송 실패")}</span> : <time dateTime={new Date(message.sentAt).toISOString()}>
                      {new Date(message.sentAt).toLocaleTimeString(locale, {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </time>}
                  </span>
                </span>
                <p>{message.text}</p>
              </div>
            </div>
          );

        })}
      </div>
      <form
        onSubmit={(e) => {

          e.preventDefault();

          const submitted = draft.current.trim();

          if (!submitted || status !== "connected") return;

          if (client.getSnapshot().chatOutbox.filter((message) => message.roomCode === room.roomCode && message.delivery === "sending").length >= ROOM_CHAT_PENDING_LIMIT) return;

          draft.current = "";

          setText("");

          follow.current = true;

          void client.sendChat(submitted).catch(() => { });

        }}
      >
        <input

          aria-label={
            room.status === "playing" ? t("대국 메시지") : t("대기방 메시지")
          }

          placeholder={waiting ? t("전송 완료를 기다리는 중…") : t("메시지를 입력하세요...")}

          value={text}

          maxLength={200}

          disabled={status !== "connected" || waiting}

          onChange={(e) => {
            draft.current = e.target.value;
            setText(e.target.value);
          }}

        />
        <Button

          type="submit"

          aria-label={waiting ? t("전송 대기 중") : t("메시지 보내기")}

          disabled={status !== "connected" || waiting || !text.trim()}

        >
          {waiting ? <LoaderCircle className="room-chat-sending-spinner" size={17} aria-hidden="true" /> : <Send size={17} />}
        </Button>
      </form>
      {waiting && <div className="room-chat-waiting" role="status">{t(`메시지 ${ROOM_CHAT_PENDING_LIMIT}개를 전송 중이에요. 잠시만 기다려 주세요.`)}</div>}
    </section>
  );

});
