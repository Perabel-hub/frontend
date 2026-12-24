import { Flag, Undo2, Handshake } from "lucide-react";
import { MatchMenu } from "@/features/perabel/shared/match-menu";
import type { GameRoom, GomokuView } from "@/features/perabel/shared/types";
import type { GomokuPanel, GomokuPermissions } from "@/features/perabel/games/gomoku/gomoku-permissions";

type Props = {
  room: GameRoom;
  game: GomokuView;
  viewerId: string;
  permissions: GomokuPermissions;
  numbers: boolean;
  onNumbersChange: (numbers: boolean) => void;
  openPanel: (panel: GomokuPanel) => void;
  returnToRoom: () => Promise<void>;
  undo: (action: "request" | "accept" | "reject") => Promise<void>;
  draw: (action: "request" | "accept" | "reject") => Promise<void>;
};

export function GomokuActions({
  room,
  game,
  viewerId,
  permissions,
  numbers,
  onNumbersChange,
  openPanel,
  returnToRoom,
  undo, draw
}: Props) {
  const { finished, canUndo, canReturn: canReturnToRoom } = permissions;
  const undoDisabled = !canUndo;
  return (
    <MatchMenu room={room} showReturn={finished || room.hostId === viewerId} canReturn={canReturnToRoom}
      onReturn={() => { if (finished) void returnToRoom(); else openPanel("return"); }}
      options={
        <label className="gm-sequence-toggle">
          <span>착수 순서 표시</span>
          <input type="checkbox" role="switch" aria-label="수순 표시" checked={numbers}
            onChange={(event) => onNumbersChange(event.target.checked)} />
        </label>
      }
    >
      <button
        className="gm-undo"
        aria-label="무르기 요청"
        disabled={undoDisabled}
        title={!game.allowUndo ? "이 방은 무르기를 허용하지 않습니다." : "상대에게 무르기를 요청합니다."}
        onClick={() => { if (!undoDisabled) void undo("request"); }}
      >
        <Undo2 size={21} />
        <span>{game.undoRequest?.playerId === viewerId ? "요청 중" : "무르기 요청"}</span>
      </button>
      <button className="gm-draw" aria-label="무승부 요청" disabled={!permissions.canDraw} onClick={() => void draw("request")}>
        <Handshake size={21} />
        <span>{game.drawRequest?.playerId === viewerId ? "요청 중" : "무승부 요청"}</span>
      </button>
      <button
        className="gm-surrender"
        aria-label="대국 포기"
        disabled={!permissions.canResign}
        onClick={() => openPanel("resign")}
      >
        <Flag size={21} />
        <span>기권</span>
      </button>
    </MatchMenu>
  );
}
