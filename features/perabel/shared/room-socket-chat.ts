import type { Socket } from "socket.io-client";
import { isRoomMessage, ROOM_CHAT_PENDING_LIMIT, type RoomMessage } from "@/features/perabel/shared/types";
import type { OutgoingRoomMessage } from "@/features/perabel/room/room-chat-messages";
import type { GameSnapshot } from "@/features/perabel/shared/room-socket";

type ChatContext = {
  socket: Socket;
  snapshot: () => GameSnapshot;
  update: (patch: Partial<GameSnapshot>) => void;
  request: (event: string, payload: unknown) => Promise<unknown>;
  connectionVersion: () => number;
  isActive: () => boolean;
};

export function createRoomChat({ socket, snapshot, update, request, connectionVersion, isActive }: ChatContext) {
  let chatReadyAt = 0;
  let chatQueue: Promise<void> = Promise.resolve();
  let chatSequence = 0;
  let activeChatId: string | null = null;

  function receiveChat(roomCode: string, message: RoomMessage) {
    const room = snapshot().room;
    if (!room || room.roomCode !== roomCode) return;
    const previous = room.chat ?? [];
    const index = previous.findIndex((item) => item.id === message.id || (message.clientMessageId && item.clientMessageId === message.clientMessageId && item.playerId === message.playerId));
    const chat = index < 0 ? [...previous, message].slice(-100) : previous.map((item, i) => i === index ? message : item);
    update({ room: { ...room, chat } });
  }
  socket.on("room:chat", (value: unknown) => {
    if (!value || typeof value !== "object") return;
    const event = value as { roomCode?: string; message?: unknown };
    const room = snapshot().room;
    if (
      !room ||
      event.roomCode !== room.roomCode ||
      !isRoomMessage(event.message)
    )
      return;
    let message = event.message;
    // Older servers broadcast before acknowledging and do not echo client IDs.
    const pending = snapshot().chatOutbox.find((item) => item.clientMessageId === activeChatId && item.playerId === message.playerId && item.text === message.text);
    if (!message.clientMessageId && pending) message = { ...message, clientMessageId: pending.clientMessageId };
    receiveChat(room.roomCode, message);
  });

  function sendChat(text: string) {
    const code = snapshot().room?.roomCode;
    const version = connectionVersion();
    if (!code) return Promise.reject(new Error("메시지를 보낼 방을 확인해 주세요."));
    if (snapshot().chatOutbox.filter((item) => item.roomCode === code && item.delivery === "sending").length >= ROOM_CHAT_PENDING_LIMIT)
      return Promise.reject(new Error("전송 대기 메시지가 5개예요. 잠시 기다려 주세요."));
    const clientMessageId = globalThis.crypto?.randomUUID?.() ?? `chat-${Date.now().toString(36)}-${++chatSequence}`;
    const message: OutgoingRoomMessage = { id: `local:${clientMessageId}`, clientMessageId, roomCode: code, playerId: snapshot().viewerId, text: text.trim(), sentAt: Date.now(), delivery: "sending" };
    update({ chatOutbox: [...snapshot().chatOutbox, message] });
    const send = async () => {
      for (;;) {
        const delay = chatReadyAt - Date.now();
        if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay));
        if (!isActive() || version !== connectionVersion() || snapshot().room?.roomCode !== code || !code)
          throw new Error("연결이 변경되었습니다. 메시지를 다시 확인해 주세요.");
        try {
          activeChatId = clientMessageId;
          const response = await request("room:chat", { text: message.text, clientMessageId });
          if (!response || typeof response !== "object" || !("success" in response) || response.success !== true)
            throw new Error("채팅 응답을 확인해 주세요.");
          chatReadyAt = Date.now() + 750;
          if ("message" in response) {
            if (!isRoomMessage(response.message) || response.message.clientMessageId !== clientMessageId || response.message.playerId !== message.playerId || !("roomCode" in response) || response.roomCode !== code)
              throw new Error("채팅 전송 결과를 확인해 주세요.");
            receiveChat(code, response.message);
          } else if (!snapshot().room?.chat?.some((item) => item.clientMessageId === clientMessageId && item.playerId === message.playerId)) {
            receiveChat(code, { id: message.id, clientMessageId, playerId: message.playerId, text: message.text, sentAt: Date.now() });
          }
          return;
        } catch (cause) {
          // Only retry an explicit rate-limit rejection; delivery is still pending.
          if (cause instanceof Error && /잠시\s*후\s*다시\s*보내\s*주세요/.test(cause.message)) {
            chatReadyAt = Date.now() + 750;
            continue;
          }
          throw cause;
        } finally {
          if (activeChatId === clientMessageId) activeChatId = null;
        }
      }
    };
    const queued = chatQueue.catch(() => {}).then(send).catch((cause: unknown) => {
      if (snapshot().room?.chat?.some((item) => item.clientMessageId === clientMessageId && item.playerId === message.playerId)) return;
      update({ chatOutbox: snapshot().chatOutbox.map((item) => item.clientMessageId === clientMessageId ? { ...item, delivery: "failed", error: cause instanceof Error ? cause.message : "전송에 실패했어요." } : item) });
      throw cause;
    });
    chatQueue = queued;
    return queued;
  }

  return sendChat;
}
