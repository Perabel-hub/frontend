import { useTranslation } from "@/features/i18n/language-provider";
import { useState } from "react";
import type { GomokuView } from "@/features/perabel/shared/types";
import { useGameSelector } from "@/features/perabel/shared/room-provider";
import { formatGomokuElapsed, gomokuElapsedMs, gomokuClockOffset } from "@/features/perabel/games/gomoku/gomoku-clock";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";

export function GomokuElapsed({ game }: { game: GomokuView }) {
  const t = useTranslation();
  const connected = useGameSelector((state) => state.status === "connected");
  const [offset] = useState(() => gomokuClockOffset(game, Date.now()));
  const now = useGomokuNow(connected && game.startedAt !== undefined && game.phase === "playing" && game.pausedAt == null);
  const elapsed = gomokuElapsedMs(game, now + offset);
  return (
    <div className="gm-elapsed">
      <span>{t("플레이 시간")}</span>
      <time aria-label={t("플레이 시간")} data-syncing={elapsed === null} dateTime={elapsed === null ? undefined : `PT${Math.floor(elapsed / 1000)}S`}>
        {elapsed === null ? t("시간 확인 중") : formatGomokuElapsed(elapsed)}
      </time>
    </div>
  );
}
