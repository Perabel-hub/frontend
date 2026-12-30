"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { useState, type ReactNode } from "react";
import { Check, Eye, Flag, Trophy } from "lucide-react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { BottomBar } from "@/features/perabel/shared/bottom-bar";
import { memberName, type GameRoom } from "@/features/perabel/shared/types";
import "@/features/perabel/shared/game-result-dialog.css";

export function GameResultDialog({
  gameId, finished, players, winnerIds, result, room, viewerId,
  canReturn, onReturn, children,
}: {
  gameId: string;
  finished: boolean;
  players: string[];
  winnerIds: string[];
  result: string;
  room: GameRoom;
  viewerId: string;
  canReturn: boolean;
  onReturn: () => Promise<unknown>;
  children?: ReactNode;
}) {
  const t = useTranslation();
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  if (!finished) return null;
  if (dismissedId === gameId) return (
    <BottomBar>
      <button type="button" className="gm-place-button" disabled={!canReturn} onClick={() => void onReturn().catch(() => {})}>{t("대기실로 돌아가기")}</button>
      <button type="button" className="secondary-button game-result-reopen" onClick={() => setDismissedId(null)}>
      <Trophy size={16} aria-hidden="true" /> {t("결과 다시 보기")}
      </button>
    </BottomBar>
  );

  const spectator = !players.includes(viewerId);
  const draw = winnerIds.length === 0 || (players.length > 1 && players.every((id) => winnerIds.includes(id)));
  const won = winnerIds.includes(viewerId);
  const outcome = draw ? "draw" : spectator ? "spectator" : won ? "win" : "loss";
  const title = draw ? "무승부" : spectator
    ? `${winnerIds.map((id) => memberName(room, id)).join(", ")} 승리`
    : won ? winnerIds.length > 1 ? "공동 승리!" : "승리!" : "패배";
  const Icon = draw ? Check : spectator ? Eye : won ? Trophy : Flag;

  return (
    <GameDialog title={t("게임 결과")} className={`game-result is-${outcome}`} onClose={() => setDismissedId(gameId)}>
      <div className="game-result-content">

        <div className="game-result-medal" aria-hidden="true"><Icon size={36} strokeWidth={1.5} /></div>
        <h3>{t(title)}</h3>
        <p>{t(result || (draw ? "팽팽한 한 판이 끝났어요." : "한 판이 끝났어요. 결과를 확인해 주세요."))}</p>
        {children}
        <div className="dialog-actions">
          <button type="button" className="secondary-button" onClick={() => setDismissedId(gameId)}>{t("판 보기")}</button>
          <button type="button" className="primary-button" disabled={!canReturn} onClick={() => void onReturn().catch(() => {})}>{t("대기실로")}</button>
        </div>
      </div>
    </GameDialog>
  );
}
