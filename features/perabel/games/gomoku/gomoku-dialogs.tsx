import { useTranslation } from "@/features/i18n/language-provider";
import { DoorOpen, Flag, Handshake, Undo2 } from "lucide-react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { GameClient } from "@/features/perabel/shared/room-socket";
import type { ConnectionStatus, GomokuView } from "@/features/perabel/shared/types";
import type { GomokuPanel, GomokuPermissions } from "@/features/perabel/games/gomoku/gomoku-permissions";

type Props = {
  game: GomokuView;
  viewerId: string;
  client: GameClient;
  pending: boolean;
  status: ConnectionStatus;
  permissions: GomokuPermissions;
  panel: GomokuPanel | null;
  setPanel: (panel: GomokuPanel | null) => void;
  returnToRoom: () => Promise<void>;
  undo: (action: "request" | "accept" | "reject") => Promise<void>;
  draw: (action: "request" | "accept" | "reject") => Promise<void>;
};

export function GomokuDialogs({
  game,
  viewerId,
  client,
  pending,
  status,
  permissions,
  panel,
  setPanel,
  returnToRoom,
  undo, draw
}: Props) {
  const t = useTranslation();
  const { finished, paused, spectator, canReturn: canReturnToRoom } = permissions;
  return (
    <>
      {panel === "resign" && !finished && !game.drawRequest && (
        <GameDialog ask icon={<Flag />} tone="danger" title={t("대국을 포기할까요?")} onClose={() => setPanel(null)}>
          <p>{t("상대의 승리로 대국이 끝납니다. 방에는 그대로 남아 결과를 확인할 수 있어요.")}</p>
          <div className="dialog-actions">
            <button className="secondary-button" onClick={() => setPanel(null)}>{t("계속 두기")}
            </button>
            <button
              className="primary-button"
              disabled={!permissions.canResign}
              onClick={() =>
                void client
                  .gomokuResign(game.id)
                  .then(() => setPanel(null))
                  .catch(() => { })
              }
            >{t("포기하기")}
            </button>
          </div>
        </GameDialog>
      )}
      {!finished && !spectator && game.undoRequest && game.undoRequest.playerId !== viewerId && (
        <GameDialog ask className="gm-undo-ask" icon={<Undo2 />} title={t("상대가 무르기를 요청했어요")} onClose={() => void undo("reject")}>
          <p>{t("수락하면 상대의 마지막 수까지 되돌립니다. 요청 중에도 착수 시간은 흐릅니다.")}</p>
          <div className="dialog-actions">
            <button
              className="secondary-button"
              disabled={pending || paused || status !== "connected"}
              onClick={() => void undo("reject")}
            >{t("거절")}
            </button>
            <button
              className="primary-button"
              disabled={pending || paused || status !== "connected"}
              onClick={() => void undo("accept")}
            >{t("수락")}
            </button>
          </div>
        </GameDialog>
      )}
      {!finished && !spectator && game.drawRequest && game.drawRequest.playerId !== viewerId && (
        <GameDialog ask icon={<Handshake />} title={t("상대가 무승부를 요청했어요")} dismissible={false} onClose={() => {}}>
          <p>{t("수락하면 양쪽 모두 무승부로 대국이 종료됩니다. 요청 중에도 제한 시간은 흐릅니다.")}</p>
          <div className="dialog-actions">
            <button className="secondary-button" disabled={!permissions.canAnswerDraw} onClick={() => void draw("reject")}>{t("거절")}</button>
            <button className="primary-button" disabled={!permissions.canAnswerDraw} onClick={() => void draw("accept")}>{t("수락")}</button>
          </div>
        </GameDialog>
      )}
      {panel === "return" && !game.drawRequest && (
        <GameDialog ask icon={<DoorOpen />} title={t("대국을 중단할까요?")} onClose={() => setPanel(null)}>
          <p>{t("진행 중인 판을 마치고 모두 대기방으로 돌아갑니다.")}</p>
          <div className="dialog-actions">
            <button className="secondary-button" onClick={() => setPanel(null)}>{t("계속 두기")}
            </button>
            <button className="primary-button" disabled={!canReturnToRoom} onClick={() => void returnToRoom()}>{t("대기방으로")}
            </button>
          </div>
        </GameDialog>
      )}
    </>
  );
}
