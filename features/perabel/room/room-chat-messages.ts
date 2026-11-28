import type { RoomMessage } from "@/features/perabel/shared/types";

export type OutgoingRoomMessage = RoomMessage & {
  roomCode: string;
  clientMessageId: string;
  delivery: "sending" | "failed";
  error?: string;
};

export type DisplayRoomMessage = RoomMessage & {
  delivery?: "sending" | "failed";
  error?: string;
};

export function roomChatMessages(roomCode: string, received: readonly RoomMessage[], outgoing: readonly OutgoingRoomMessage[]): DisplayRoomMessage[] {
  return [...received, ...outgoing.filter((pending) => pending.roomCode === roomCode && !received.some((message) => message.clientMessageId === pending.clientMessageId && message.playerId === pending.playerId))];
}

export function roomChatMessageKey(message: RoomMessage) {
  return message.clientMessageId ? `${message.playerId}:${message.clientMessageId}` : message.id;
}
