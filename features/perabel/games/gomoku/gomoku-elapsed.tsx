import type { GomokuView } from "@/features/perabel/shared/types";
import { useGameSelector } from "@/features/perabel/shared/room-provider";
import { formatGomokuElapsed, gomokuElapsedMs } from "@/features/perabel/games/gomoku/gomoku-clock";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";

export function GomokuElapsed({ game }: { game: GomokuView }) {
  const connected = useGameSelector((state) => state.status === "connected");
  const now = useGomokuNow(connected && game.startedAt !== undefined && game.phase === "playing" && game.pausedAt == null);
  const elapsed = gomokuElapsedMs(game, now);
  return <div className="gm-elapsed"><span>플레이 시간</span><time aria-label="플레이 시간" dateTime={elapsed === null ? undefined : `PT${Math.floor(elapsed / 1000)}S`}>{elapsed === null ? "—" : formatGomokuElapsed(elapsed)}</time></div>;
}
