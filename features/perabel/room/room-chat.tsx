"use client";
import { useContext, useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { memberName, roomMembers, type GameRoom } from "@/features/perabel/shared/types";

import { RoomAvatar, RoomIdentity } from "@/features/perabel/room/room-profile";

export function RoomChat({ room }: { room: GameRoom }) {
  const { client, viewerId, status } = useGameClient();
  const chatLabel = room.status === "playing" ? "대국 채팅" : "대기방 채팅";
  const { profile } = useContext(RoomIdentity);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  useEffect(() => {
    if (follow.current && log.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [room.chat]);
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
          if (el)
            follow.current =
              el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
      >
        {!room.chat?.length && <p className="room-chat-empty">메시지 없음</p>}
        {room.chat?.map((message) => {
          const own = message.playerId === viewerId;
          const index = roomMembers(room).indexOf(message.playerId);
          return (
            <div
              key={message.id}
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
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim() || sending || status !== "connected") return;
          setSending(true);
          setError("");
          try {
            await client.sendChat(text);
            setText("");
            follow.current = true;
          } catch (cause) {
            setError(
              cause instanceof Error ? cause.message : "전송에 실패했어요.",
            );
          } finally {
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
          aria-label="메시지 보내기"
          disabled={sending || status !== "connected" || !text.trim()}
        >
          <Send size={17} />
        </Button>
      </form>
      {error && (
        <p className="room-chat-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
