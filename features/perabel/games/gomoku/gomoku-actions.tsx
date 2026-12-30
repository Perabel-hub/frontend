import { useTranslation } from "@/features/i18n/language-provider";
import { Flag, Undo2, Handshake } from "lucide-react";
import { MatchMenu } from "@/features/perabel/shared/match-menu";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import type { GameRoom, GomokuView } from "@/features/perabel/shared/types";
import type { GomokuPanel, GomokuPermissions } from "@/features/perabel/games/gomoku/gomoku-permissions";

type Props = {
  /** Everything, or only one half of it. */
  part?: "actions" | "rest";
  room: GameRoom;
  game: GomokuView;
  viewerId: string;
  permissions: GomokuPermissions;
  numbers: boolean;
  view3d: View3D;
  onNumbersChange: (numbers: boolean) => void;
  openPanel: (panel: GomokuPanel) => void;
  returnToRoom: () => Promise<void>;
  undo: (action: "request" | "accept" | "reject") => Promise<void>;
  draw: (action: "request" | "accept" | "reject") => Promise<void>;
};

export function GomokuActions({
  part,
  room,
  game,
  viewerId,
  permissions,
  numbers,
  view3d,
  onNumbersChange,
  openPanel,
  returnToRoom,
  undo, draw
}: Props) {
  const t = useTranslation();
  const { finished, canUndo, canReturn: canReturnToRoom } = permissions;
  const undoDisabled = !canUndo;
  return (
    <MatchMenu room={room} view3d={view3d} apart part={part} showReturn={finished || room.hostId === viewerId} canReturn={canReturnToRoom}
      onReturn={() => { if (finished) void returnToRoom(); else openPanel("return"); }}
      options={
        <label className="gm-display-toggle">
          <span>{t("착수 순서 표시")}</span>
          <input type="checkbox" role="switch" aria-label={t("수순 표시")} checked={numbers}
            onChange={(event) => onNumbersChange(event.target.checked)} />
        </label>
      }
    >
      <button
        className="gm-undo"
        aria-label={t("무르기 요청")}
        disabled={undoDisabled}
        title={!game.allowUndo ? t("이 방은 무르기를 허용하지 않습니다.") : t("상대에게 무르기를 요청합니다.")}
        onClick={() => { if (!undoDisabled) void undo("request"); }}
      >
        <Undo2 size={21} />
        <span>{game.undoRequest?.playerId === viewerId ? t("요청 중") : t("무르기 요청")}</span>
      </button>
      <button className="gm-draw" title={game.drawLocked?.includes(viewerId) ? t("한 수를 더 둔 뒤 다시 요청할 수 있어요.") : undefined} aria-label={t("무승부 요청")} disabled={!permissions.canDraw} onClick={() => void draw("request")}>
        <Handshake size={21} />
        <span>{game.drawRequest?.playerId === viewerId ? t("요청 중") : t("무승부 요청")}</span>
      </button>
      <button
        className="gm-surrender"
        aria-label={t("대국 포기")}
        disabled={!permissions.canResign}
        onClick={() => openPanel("resign")}
      >
        <Flag size={21} />
        <span>{t("기권")}</span>
      </button>
    </MatchMenu>
  );
}
