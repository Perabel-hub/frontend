export type ChatButtonPoint = { x: number; y: number };
export function clampChatButton(point: ChatButtonPoint, width: number, height: number, size = 56): ChatButtonPoint {
  return {
    x: Math.max(12, Math.min(Math.max(12, width - size - 12), point.x)),
    y: Math.max(12, Math.min(Math.max(12, height - size - 12), point.y)),
  };
}

export function isChatButtonDrag(start: ChatButtonPoint, next: ChatButtonPoint) {
  return Math.hypot(next.x - start.x, next.y - start.y) > 7;
}
