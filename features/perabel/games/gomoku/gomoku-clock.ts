import type { GomokuView } from "@/features/perabel/shared/types";

export function gomokuRemainingSeconds(game: GomokuView, turnSeconds: number, now: number) {
  if (game.drawClock && turnSeconds) return Math.min(turnSeconds, Math.ceil(game.drawClock.remainingMs / 1000));
  if (!game.endsAt || turnSeconds === 0) return turnSeconds;
  // pausedAt comes from the server; reconnect grace duration is independent of the clock.
  const effectiveNow = game.pausedAt ?? now;
  return Math.min(turnSeconds, Math.max(0, Math.ceil((game.endsAt - effectiveNow) / 1000)));
}

export function gomokuReconnectDeadline(disconnected: Record<string, number> = {}) {
  const deadlines = Object.values(disconnected);
  return deadlines.length ? Math.min(...deadlines) : null;
}

export function gomokuElapsedMs(game: Pick<GomokuView, "startedAt" | "finishedAt" | "pausedAt" | "pausedDurationMs">, now: number) {
  if (game.startedAt === undefined) return null;
  const stoppedAt = Math.min(game.finishedAt ?? Infinity, game.pausedAt ?? Infinity);
  const effectiveNow = Number.isFinite(stoppedAt) ? stoppedAt : now;
  return Math.max(0, effectiveNow - game.startedAt - (game.pausedDurationMs ?? 0));
}

export function gomokuClockOffset(game: GomokuView, receivedAt: number) {
  return game.serverNow === undefined ? 0 : game.serverNow - receivedAt;
}

export function formatGomokuElapsed(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const tail = String(seconds % 60).padStart(2, "0");
  if (minutes < 60) return `${String(minutes).padStart(2, "0")}:${tail}`;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${tail}`;
}
