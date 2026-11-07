"use client";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "../shared/room-provider";
import { roomMembers, type GameRoom } from "../shared/types";

export function RoomChat({ room }: { room: GameRoom }) {
  const { client, viewerId, status } = useGameClient();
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
    <section className="room-chat" aria-label="대기방 채팅">
      <header>
        <MessageCircle size={18} />
        <h2>Chat</h2>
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
        {!room.chat?.length && (
          <p className="room-chat-empty">첫 인사를 나눠보세요</p>
        )}
        {room.chat?.map((message) => {
          const own = message.playerId === viewerId;
          const index = roomMembers(room).indexOf(message.playerId);
          return (
            <div
              key={message.id}
              className={`room-chat-message ${own ? "is-mine" : ""}`}
            >
              <span>
                {own
                  ? "나"
                  : index < 0
                    ? "퇴장한 참가자"
                    : `플레이어 ${index + 1}`}
              </span>
              <p>{message.text}</p>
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
          aria-label="대기방 메시지"
          placeholder="메시지"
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
