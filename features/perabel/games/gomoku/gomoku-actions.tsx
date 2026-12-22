import { useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { InGameRoomSettings } from "@/features/perabel/shared/in-game-room-settings";
import { gomokuCoordinate } from "@/features/perabel/games/gomoku/gomoku-format";
import { Clock3, ArrowLeft, Flag, Undo2, Handshake } from "lucide-react";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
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
  const [history, setHistory] = useState(false);
  const undoDisabled = !canUndo;
  return (<section className="gm-menu-controls" aria-label="대국 메뉴">
    <p className="gm-menu-caption">대국 메뉴</p>
    <label className="gm-sequence-toggle"><span>착수 순서 표시</span><input
      type="checkbox"
      role="switch"
      aria-label="수순 표시"
      checked={numbers}
      onChange={(event) => onNumbersChange(event.target.checked)}
    /></label>
    <nav className="gm-actions gm-tools" aria-label="대국 기능">
      <GameSpectators room={room} />
      <button type="button" onClick={() => setHistory(true)}><Clock3 size={21} /><span>착수 기록</span></button>
      <InGameRoomSettings room={room} />
    </nav>
    {history && <GameDialog title="착수 기록" onClose={() => setHistory(false)}>
      <div className="board-move-history">
        <ol>{game.moves.map(({ x, y, stone }, i) => (
          <li key={i}>{i + 1}. {stone === 1 ? "흑" : "백"} {gomokuCoordinate(x, y, game.size ?? 15)}</li>
        ))}</ol>
        {!game.moves.length && <p>아직 둔 수가 없어요.</p>}
      </div>
    </GameDialog>}
    <nav className="gm-actions gm-play-actions" aria-label="대국 조작">
      <button className="gm-draw" aria-label="무승부 요청" disabled={!permissions.canDraw} onClick={() => void draw("request")}>
        <Handshake size={21} />
        <span>{game.drawRequest?.playerId === viewerId ? "요청 중" : "무승부 요청"}</span>
      </button>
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
      <button
        className="gm-surrender"
        aria-label="대국 포기"
        disabled={!permissions.canResign}
        onClick={() => openPanel("resign")}
      >
        <Flag size={21} />
        <span>기권</span>
      </button>
    </nav>
    {(finished || room.hostId === viewerId) && <div className="gm-return-area">
      <button
        className="gm-return-button"
        aria-label="대기실로 돌아가기"
        disabled={!canReturnToRoom}
        title={!finished && room.hostId !== viewerId ? "대국 중에는 방장만 대기실로 돌아갈 수 있어요." : "대기실로 돌아가기"}
        onClick={() => { if (canReturnToRoom) { if (finished) void returnToRoom(); else openPanel("return"); } }}
      >
        <ArrowLeft size={17} />
        <span>대기실로 돌아가기</span>
      </button>
    </div>}
  </section>);
}
