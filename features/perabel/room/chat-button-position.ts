export type ChatButtonPoint = { x: number; y: number };
export function clampChatButton(point: ChatButtonPoint, width: number, height: number, size = 56, topBoundary = 12): ChatButtonPoint {
  const maxY = Math.max(12, height - size - 12);
  const minY = Math.min(maxY, Math.max(12, topBoundary));
  return {
    x: Math.max(12, Math.min(Math.max(12, width - size - 12), point.x)),
    y: Math.max(minY, Math.min(maxY, point.y)),
  };
}

export function isChatButtonDrag(start: ChatButtonPoint, next: ChatButtonPoint) {
  return Math.hypot(next.x - start.x, next.y - start.y) > 7;
}
