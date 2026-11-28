export type RoomChatScrollPosition = {
  initialized: boolean;
  anchorId: string | null;
  offset: number;
  scrollTop: number;
};

function messages(log: HTMLElement) {
  return Array.from(log.querySelectorAll<HTMLElement>("[data-chat-message]"));
}

export function rememberRoomChatScroll(log: HTMLElement, position: RoomChatScrollPosition) {
  const top = log.getBoundingClientRect().top;
  const anchor = messages(log).find((message) => message.getBoundingClientRect().bottom > top);
  position.initialized = true;
  position.anchorId = anchor?.dataset.chatMessage ?? null;
  position.offset = anchor ? anchor.getBoundingClientRect().top - top : 0;
  position.scrollTop = log.scrollTop;
}

export function restoreRoomChatScroll(log: HTMLElement, position: RoomChatScrollPosition, unreadCount: number, viewerId: string) {
  const items = messages(log);
  let anchor: HTMLElement | undefined;
  if (unreadCount === 0) {
    log.scrollTop = log.scrollHeight;
  } else if (position.initialized) {
    anchor = items.find((message) => message.dataset.chatMessage === position.anchorId);
    log.scrollTop = anchor
      ? log.scrollTop + anchor.getBoundingClientRect().top - log.getBoundingClientRect().top - position.offset
      : position.anchorId ? 0 : position.scrollTop;
  } else if (unreadCount > 0) {
    const firstUnread = items.filter((message) => message.dataset.playerId !== viewerId).slice(-unreadCount)[0];
    const index = items.indexOf(firstUnread);
    anchor = items[Math.max(0, index - 1)];
    log.scrollTop = anchor ? log.scrollTop + anchor.getBoundingClientRect().top - log.getBoundingClientRect().top : 0;
  } else {
    log.scrollTop = log.scrollHeight;
  }
}
