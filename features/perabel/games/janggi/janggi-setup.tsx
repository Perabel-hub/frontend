import { useTranslation } from "@/features/i18n/language-provider";
import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import "@/features/perabel/games/janggi/janggi-setup.css";

export function JanggiSetup({ match }: { match: BoardMatchState }) {
  const t = useTranslation();
  const { game, viewerId, player, ownSide, pending, paused, status, error, move } = match;
  const [open, setOpen] = useState(true);
  // Both seats see their own rank at the bottom. A set bit puts the horse outside.
  const [formation, setFormation] = useState(3);
  const ready = game.setupReady ?? [];
  const choosing = player && !ready.includes(viewerId);
  const offline = paused || status !== "connected";
  const left = formation & 1 ? "마상" : "상마";
  const right = formation & 2 ? "상마" : "마상";
  const side = ownSide === 0 ? "초" : "한";
  if (!choosing || !open) {
    return <div className="janggi-wait" role="status">
      {choosing ? <button className="primary-button" onClick={() => setOpen(true)}>{t("마·상 포진 선택")}</button>
        : <span>{player ? t("상대방의 포진 선택을 기다리는 중") : t("참가자의 포진 선택을 기다리는 중")} · {ready.length}/2</span>}
    </div>;
  }
  return (
    <GameDialog className="janggi-setup" title={t("마·상 포진 선택")} onClose={() => setOpen(false)}>
      <p>{t("내 쪽에서 본")} {t(side)}{t("의 배치예요. 양쪽의 마와 상을 바꿔 보세요.")}</p>
      <div className="formation-preview" data-side={side} role="img" aria-label={t(side) + " " + t("포진") + " " + left + " " + right}>
        {["車", ...left, "士", "", "士", ...right, "車"].map((piece, i) =>
          piece ? <span key={i} data-pair={piece === "마" || piece === "상"}>{piece}</span> : <i key={i} />
        )}
      </div>
      <div className="formation-controls">
        {[1, 2].map(bit => (
          <button type="button" key={bit} className="secondary-button" disabled={pending}
            onClick={() => setFormation(formation ^ bit)}>
            <ArrowLeftRight aria-hidden="true" size={16} />
            {bit === 1 ? t("왼쪽 교환") : t("오른쪽 교환")}
          </button>
        ))}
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
