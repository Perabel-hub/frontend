import { memo } from "react";
import { MatchPlayers } from "@/features/perabel/shared/match-players";
import type { ConnectionStatus, GameRoom, GomokuView } from "@/features/perabel/shared/types";
import { useGomokuClock } from "@/features/perabel/games/gomoku/use-gomoku-clock";

type Props = {
  room: GameRoom;
  game: GomokuView;
  viewerId: string;
  ownName: string;
  status: ConnectionStatus
};

export const GomokuPlayerPanel = memo(function GomokuPlayerPanel({ room, game, viewerId, ownName, status }: Props) {
  const finished = game.phase === "finished";
  const paused = Object.keys(room.disconnected ?? {}).length > 0;
  const turnSeconds = game.turnSeconds ?? room.gomokuTurnSeconds ?? 60;
  const remaining = useGomokuClock(game, turnSeconds, !finished && !paused && status === "connected");
  return <MatchPlayers {...{ game, room, viewerId, ownName, remaining }}
    connected={status === "connected"} labels={["흑", "백"]} seconds={turnSeconds} />;
});
