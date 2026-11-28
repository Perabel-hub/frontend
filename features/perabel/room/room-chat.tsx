"use client";
import { memo, useContext, useLayoutEffect, useRef, useState } from "react";
import { LoaderCircle, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { memberName, roomMembers, type GameRoom } from "@/features/perabel/shared/types";

import { RoomAvatar, RoomIdentity } from "@/features/perabel/room/room-profile";
import { rememberRoomChatScroll, restoreRoomChatScroll, type RoomChatScrollPosition } from "@/features/perabel/room/room-chat-scroll";
import "@/features/perabel/room/room-chat.css";

export const RoomChat = memo(function RoomChat({ room, scrollPosition, unreadCount = 0, onAtBottomChange }: { room: GameRoom; scrollPosition?: RoomChatScrollPosition; unreadCount?: number; onAtBottomChange?: (atBottom: boolean) => void }) {
  const { client, viewerId, status } = useGameClient();
  const chatLabel = room.status === "playing" ? "대국 채팅" : "대기방 채팅";
  const { profile } = useContext(RoomIdentity);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const restored = useRef(false);
  const inFlight = useRef(false);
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
  }, [room.chat, scrollPosition, unreadCount, viewerId, onAtBottomChange]);
  return (
    <section className="room-chat" aria-label={chatLabel}>
      <header>
        <MessageCircle size={18} />
        <h2>채팅</h2>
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
        {!room.chat?.length && <p className="room-chat-empty">메시지 없음</p>}
        {room.chat?.map((message) => {
          const own = message.playerId === viewerId;
          const index = roomMembers(room).indexOf(message.playerId);
          return (
            <div
              key={message.id}
              data-chat-message={message.id}
              data-player-id={message.playerId}
              className={`room-chat-message ${own ? "is-mine" : ""}`}
            >
              <RoomAvatar id={message.playerId} number={index + 1} />
              <div className="room-chat-body">
                <span>
                  {index < 0
                    ? "퇴장한 참가자"
                    : memberName(
                        room,
                        message.playerId,
                        viewerId,
                        profile.name,
                      )}
                  <time dateTime={new Date(message.sentAt).toISOString()}>
                    {new Date(message.sentAt).toLocaleTimeString("ko-KR", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                </span>
                <p>{message.text}</p>
              </div>
            </div>
          );
        })}
      </div>
      <form
        aria-busy={sending}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim() || inFlight.current || status !== "connected") return;
          inFlight.current = true;
          const submitted = text;
          setSending(true);
          setError("");
          try {
            await client.sendChat(submitted);
            setText((current) => current === submitted ? "" : current);
            follow.current = true;
            if (log.current) {
              log.current.scrollTop = log.current.scrollHeight;
              if (scrollPosition) rememberRoomChatScroll(log.current, scrollPosition);
              onAtBottomChange?.(true);
            }
          } catch (cause) {
            setError(
              cause instanceof Error ? cause.message : "전송에 실패했어요.",
            );
          } finally {
            inFlight.current = false;
            setSending(false);
          }
        }}
      >
        <input
          aria-label={
            room.status === "playing" ? "대국 메시지" : "대기방 메시지"
          }
          placeholder="메시지를 입력하세요..."
          value={text}
          maxLength={200}
          disabled={status !== "connected"}
          onChange={(e) => setText(e.target.value)}
        />
        <Button
          type="submit"
          aria-label={sending ? "메시지 전송 중" : "메시지 보내기"}
          disabled={sending || status !== "connected" || !text.trim()}
        >
          {sending ? <LoaderCircle className="room-chat-sending-spinner" size={17} aria-hidden="true" /> : <Send size={17} />}
        </Button>
      </form>
      {sending && <div className="room-chat-sending" role="status">전송 중<span aria-hidden="true">…</span></div>}
      {error && (
        <p className="room-chat-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
});
