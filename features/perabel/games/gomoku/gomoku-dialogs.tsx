import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Trophy, X } from "lucide-react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import type { GameClient } from "@/features/perabel/shared/room-socket";
import type { ConnectionStatus, GomokuView } from "@/features/perabel/shared/types";
import type { GomokuPanel, GomokuPermissions } from "@/features/perabel/games/gomoku/gomoku-permissions";
import { gomokuCoordinate } from "@/features/perabel/games/gomoku/gomoku-format";

type Props = {
  game: GomokuView;
  viewerId: string;
  client: GameClient;
  pending: boolean;
  status: ConnectionStatus;
  permissions: GomokuPermissions;
  panel: GomokuPanel | null;
  setPanel: (panel: GomokuPanel | null) => void;
  resultDismissed: boolean;
  setResultDismissed: (dismissed: boolean) => void;
  name: (id: string) => string;
  returnToRoom: () => Promise<void>;
  undo: (action: "request" | "accept" | "reject") => Promise<void>;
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
  resultDismissed,
  setResultDismissed,
  name,
  returnToRoom,
  undo
}: Props) {
  const reduced = useReducedMotion();
  const { finished, paused, spectator, canReturn: canReturnToRoom } = permissions;
  const won = game.winnerId === viewerId;
  const resultTitle = !game.winnerId ? "무승부" : spectator ? name(game.winnerId) + " 승리" : won ? "승리!" : "패배";
  const last = game.moves.at(-1);
  const coordinate = (x: number, y: number) => gomokuCoordinate(x, y, game.size ?? 15);
  return (
    <>
      {panel === "resign" && !finished && (
        <GameDialog title="대국을 포기할까요?" onClose={() => setPanel(null)}>
          <p>상대의 승리로 대국이 끝납니다. 방에는 그대로 남아 결과를 확인할 수 있어요.</p>
          <div className="dialog-actions">
            <button className="secondary-button" onClick={() => setPanel(null)}>
              계속 두기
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
            >
              포기하기
            </button>
          </div>
        </GameDialog>
      )}
      {!finished && !spectator && game.undoRequest && game.undoRequest.playerId !== viewerId && (
        <GameDialog title="상대가 무르기를 요청했어요" onClose={() => void undo("reject")}>
          <p>수락하면 상대의 마지막 수까지 되돌립니다. 요청 중에도 착수 시간은 흐릅니다.</p>
          <div className="dialog-actions">
            <button
              className="secondary-button"
              disabled={pending || paused || status !== "connected"}
              onClick={() => void undo("reject")}
            >
              거절
            </button>
            <button
              className="primary-button"
              disabled={pending || paused || status !== "connected"}
              onClick={() => void undo("accept")}
            >
              수락
            </button>
          </div>
        </GameDialog>
      )}
      {panel === "history" && (
        <GameDialog title="착수 기록" onClose={() => setPanel(null)}>
          <ol className="gm-moves">
            {game.moves
              .map((m, i) => ({ ...m, number: i + 1 }))
              .reverse()
              .map((m) => (
                <li key={m.number}>
                  <span>{String(m.number).padStart(2, "0")}</span>
                  <i className="gm-player-stone" data-stone={m.stone} />
                  <strong>{coordinate(m.x, m.y)}</strong>
                  {m.number === game.moves.length && <small>마지막</small>}
                </li>
              ))}
          </ol>
          {!last && <p className="gm-empty">아직 둔 돌이 없어요.</p>}
        </GameDialog>
      )}
      {panel === "return" && (
        <GameDialog title="대국을 중단할까요?" onClose={() => setPanel(null)}>
          <p>진행 중인 판을 마치고 모두 대기방으로 돌아갑니다.</p>
          <div className="dialog-actions">
            <button className="secondary-button" onClick={() => setPanel(null)}>
              계속 두기
            </button>
            <button className="primary-button" disabled={!canReturnToRoom} onClick={() => void returnToRoom()}>
              대기방으로
            </button>
          </div>
        </GameDialog>
      )}
      {finished && !resultDismissed && (
        <GameDialog
          title="대국 결과"
          className={`gm-result ${won ? "is-win" : ""}`}
          onClose={() => setResultDismissed(true)}
        >
          <div className="gm-result-content">
            {won && !reduced && (
              <div className="gm-confetti" aria-hidden="true">
                {Array.from({ length: 18 }, (_, i) => (
                  <motion.i
                    key={i}
                    style={
                      {
                        "--confetti-color": ["#2563eb", "#60a5fa", "#facc15", "#a78bfa"][i % 4],
                      } as CSSProperties
                    }
                    initial={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
                    animate={{
                      opacity: 0,
                      x: Math.cos(i) * 160,
                      y: -90 + Math.sin(i) * 150,
                      rotate: i * 75,
                    }}
                    transition={{ duration: 1.6, delay: 0.15 }}
                  />
                ))}
              </div>
            )}
            <motion.div
              className="gm-result-icon"
              initial={reduced ? false : { scale: 0, rotate: -25 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 12,
                delay: 0.1,
              }}
            >
              {!game.winnerId ? <Check size={36} /> : won || spectator ? <Trophy size={36} /> : <X size={36} />}
            </motion.div>
            <h3>{resultTitle}</h3>
            <p>{game.result}</p>
            <div className="dialog-actions">
              <button className="secondary-button" onClick={() => setResultDismissed(true)}>
                판 살펴보기
              </button>
              <button
                className="primary-button"
                disabled={pending || status !== "connected"}
                onClick={() => void returnToRoom()}
              >
                대기실로
              </button>
            </div>
          </div>
        </GameDialog>
      )}
    </>
  );
}
