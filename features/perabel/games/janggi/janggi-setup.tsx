import { useTranslation } from "@/features/i18n/language-provider";
import { useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { useGomokuNow } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import "@/features/perabel/games/janggi/janggi-setup.css";

function SetupCountdown({ game, paused }: { game: BoardMatchState["game"]; paused: boolean }) {
  const t = useTranslation();
  const [offset] = useState(() => (game.serverNow ?? Date.now()) - Date.now());
  const now = useGomokuNow(!paused) + offset;
  if (!game.endsAt) return null;
  const seconds = Math.max(0, Math.ceil((game.endsAt - (game.pausedAt ?? now)) / 1000));
  return <>
    <p className="formation-countdown" role="timer">{t("남은 시간")} <strong>{seconds}{t("초 단위")}</strong></p>
    <p>{t("시간이 지나면 고르지 않은 쪽은 기본 포진(마상 · 상마)으로 시작돼요.")}</p>
  </>;
}

export function JanggiSetup({ match }: { match: BoardMatchState }) {
  const t = useTranslation();
  const { game, viewerId, player, ownSide, pending, paused, status, error, move } = match;
  // Both seats see their own rank at the bottom. A set bit puts the horse outside.
  const [formation, setFormation] = useState(3);
  const ready = game.setupReady ?? [];
  const choosing = player && !ready.includes(viewerId);
  const offline = paused || status !== "connected";
  const left = formation & 1 ? "마상" : "상마";
  const right = formation & 2 ? "상마" : "마상";
  const countdown = <SetupCountdown key={`${game.serverNow ?? 0}:${game.pausedAt ?? 0}`} game={game} paused={offline} />;
  const side = ownSide === 0 ? "초" : "한";
  if (!choosing) {
    const title = player ? "상대방의 포진 선택을 기다리는 중" : "참가자의 포진 선택을 기다리는 중";
    return <GameDialog className="janggi-setup" title={t(title)} dismissible={false} onClose={() => {}}>
      <p role="status">{offline ? t("재접속을 기다리고 있어요.") : `${ready.length}/2`}</p>
      {countdown}
    </GameDialog>;
  }
  return (
    <GameDialog className="janggi-setup" title={t("마·상 포진 선택")} dismissible={false} onClose={() => {}}>
      <p>{t("마와 상의 배치를 선택해 주세요.")}</p>
      {countdown}
      <div className="formation-preview" data-side={side} role="img" aria-label={t(side) + " " + t("포진") + " " + left + " " + right}>
        {["車", ...left, "士", "", "士", ...right, "車"].map((piece, i) =>
          piece ? <span key={i} data-pair={piece === "마" || piece === "상"}>{piece}</span> : <i key={i} />
        )}
      </div>
      <div className="formation-controls">
        {[0, 1, 2, 3].map(option => {
          const leftPair = option & 1 ? ["마", "상"] : ["상", "마"];
          const rightPair = option & 2 ? ["상", "마"] : ["마", "상"];
          return (
            <button type="button" key={option} className="secondary-button" disabled={pending || offline}
              aria-pressed={formation === option} onClick={() => setFormation(option)}>
              {leftPair.map(t).join(" · ")} / {rightPair.map(t).join(" · ")}
            </button>
          );
        })}
      </div>
      <p className="formation-status" role="status">
        {offline ? t("재접속을 기다리고 있어요.") : error || (ready.length ? t("상대가 준비됐어요. 확정하면 대국이 시작돼요.") : t("두 사람 모두 확정하면 대국이 시작돼요."))}
      </p>
      <button type="button" className="primary-button formation-confirm" disabled={pending || offline}
        onClick={() => void move({ action: "setup", formation })}>
        {pending ? t("확정 중…") : t("포진 확정")}
      </button>
    </GameDialog>
  );
}
