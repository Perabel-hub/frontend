import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { memo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Clock3 } from "lucide-react";
import { memberName, type ConnectionStatus, type GameRoom, type GomokuView } from "@/features/perabel/shared/types";
import { useGomokuClock } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { formatGomokuClock } from "@/features/perabel/games/gomoku/gomoku-format";

type Props = {
  room: GameRoom;
  game: GomokuView;
  viewerId: string;
  ownName: string;
  status: ConnectionStatus
};

export const GomokuPlayerPanel = memo(function GomokuPlayerPanel({ room, game, viewerId, ownName, status }: Props) {
  const reduced = useReducedMotion();
  const detailEntrance = reduced ? false : { opacity: 0, y: 6 };
  const detailTransition = { duration: reduced ? 0 : 0.45, ease: "easeOut" as const };
  const finished = game.phase === "finished";
  const paused = Object.keys(room.disconnected ?? {}).length > 0;
  const turnSeconds = game.turnSeconds ?? room.gomokuTurnSeconds ?? 60;
  const unlimited = turnSeconds === 0;
  const remaining = useGomokuClock(game, turnSeconds, !finished && !paused && status === "connected");
  const name = (id: string) => memberName(room, id, viewerId, ownName);
  return (<div className="gm-players">
    {game.players.map((id, i) => (
      <motion.div
        layout={!reduced}
        transition={{ layout: { duration: reduced ? 0 : 0.45 } }}
        key={id}
        className="gm-player"
        data-active={!finished && game.turnId === id && !paused}
      >
        <span className="gm-player-piece"><RoomAvatar id={id} number={i + 1} /></span>
        <div className="gm-player-identity">
          <strong title={name(id)}>{name(id)}</strong>
          <span className="gm-stone-name">{i === 0 ? "흑돌" : "백돌"}</span>
        </div>
        {!finished && (
          <div className="gm-player-time">
            <span className="gm-clock-caption">남은 시간</span>
            <span
              className="gm-player-clock"
              data-active={game.turnId === id}
              data-urgent={!unlimited && game.turnId === id && remaining <= 10 && !paused}
              role="timer"
              aria-label={unlimited ? `${name(id)} 착수 시간 무제한` : `${name(id)} 남은 착수 시간 ${game.turnId === id ? remaining : turnSeconds}초`}
            >
              <Clock3 size={12} aria-hidden="true" />
              {unlimited ? "∞" : formatGomokuClock(game.turnId === id ? remaining : turnSeconds)}
            </span>
          </div>
        )}
        <motion.small
          className="gm-turn-status"
          key={`${game.turnId}:${paused}:${finished}:${room.disconnected?.[id] ?? 0}`}
          initial={detailEntrance}
          animate={{ opacity: 1, y: 0 }}
          transition={detailTransition}
          aria-live="polite"
        >
          {room.disconnected?.[id]
            ? "연결 끊김"
            : paused
              ? "재접속 대기"
              : !finished && game.turnId === id
                ? id === viewerId
                  ? "내 차례"
                  : "상대 차례"
                : finished && game.winnerId === id
                  ? "승리"
                  : finished
                    ? "대국 종료"
                    : "대기 중"}
        </motion.small>
        {!finished && !unlimited && (
          <span
            className="gm-time-track"
            data-active={game.turnId === id}
            data-urgent={game.turnId === id && remaining <= 10 && !paused}
          >
            <span
              style={{
                width: `${(game.turnId === id ? remaining / turnSeconds : 1) * 100}%`,
              }}
            />
          </span>
        )}
      </motion.div>
    ))}
  </div>);
});
