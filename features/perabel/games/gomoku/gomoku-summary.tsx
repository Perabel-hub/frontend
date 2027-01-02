import { useTranslation } from "@/features/i18n/language-provider";
import { memo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Target } from "lucide-react";
import type { GomokuView } from "@/features/perabel/shared/types";
import { gomokuCoordinate } from "@/features/perabel/games/gomoku/gomoku-format";
import { GomokuElapsed } from "@/features/perabel/games/gomoku/gomoku-elapsed";

export const GomokuSummary = memo(function GomokuSummary({ game }: { game: GomokuView }) {
  const t = useTranslation();
  const reduced = useReducedMotion();
  const detailEntrance = reduced ? false : { opacity: 0, y: 6 };
  const detailTransition = { duration: reduced ? 0 : 0.45, ease: "easeOut" as const };
  const last = game.moves.at(-1);
  const coordinate = (x: number, y: number) => gomokuCoordinate(x, y, game.size ?? 15);
  return (<div className="gm-board-footer">
    <div className="gm-move-count">
      <span>{t("진행 수")}</span>
      <motion.strong
        key={`${game.id}:${game.moves.length}`}
        initial={reduced ? false : { opacity: 0, y: 8, scale: 1.06 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={detailTransition}
        aria-live="polite"
      >
        {game.moves.length}
        <small>{t("수")}</small>
      </motion.strong>
    </div>
    <div className="gm-last-move">
      <span>
        <Target size={14} /> {t("마지막 착수")}
      </span>
      <motion.div
        className="gm-last-move-value"
        key={`${game.id}:${game.moves.length}`}
        initial={detailEntrance}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...detailTransition, delay: reduced ? 0 : 0.06 }}
        aria-live="polite"
      >
        <strong>{last ? `${last.stone === 1 ? t("흑") : t("백")} ${coordinate(last.x, last.y)}` : t("아직 없음")}</strong>
        {last && <small>{t(`${game.moves.length}번째 착수`)}</small>}
      </motion.div>
    </div>
    <GomokuElapsed key={`${game.serverNow ?? "local"}:${game.pausedAt ?? "running"}:${game.pausedDurationMs ?? 0}`} game={game} />
  </div>);
});
