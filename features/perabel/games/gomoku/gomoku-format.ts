export const GOMOKU_COLUMNS = "ABCDEFGHIJKLMNOPQRS";

export function gomokuCoordinate(x: number, y: number, size: number) {
  return `${GOMOKU_COLUMNS[x]}${size - y}`;
}

export function formatGomokuClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
