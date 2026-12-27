import type { ConnectionStatus, GameRoom, GomokuView } from "@/features/perabel/shared/types";

export function gomokuPermissions(
  room: GameRoom,
  game: GomokuView,
  viewerId: string,
  status: ConnectionStatus,
  pending: boolean,
  turnExpired: boolean,
) {
  const finished = game.phase === "finished";
  const paused = Object.keys(room.disconnected ?? {}).length > 0;
  const spectator = !game.players.includes(viewerId);
  const ready = status === "connected" && !pending && !paused;
  const playing = ready && !finished && !spectator;
  const myTurn = !finished && !paused && game.turnId === viewerId;
  return {
    finished,
    paused,
    spectator,
    myTurn,
    canPlay: playing && myTurn && !turnExpired && !game.drawRequest,
    canUndo: playing && !!game.allowUndo && !game.undoRequest && !game.drawRequest &&
      game.moves.some((move) => move.stone === game.players.indexOf(viewerId) + 1),
    canResign: playing,
    canAnswerUndo: playing,
    canDraw: playing && !turnExpired && !game.drawRequest && !game.undoRequest &&
      !game.drawLocked?.includes(viewerId),
    canAnswerDraw: playing && !turnExpired && !!game.drawRequest && game.drawRequest.playerId !== viewerId,
    canReturn: status === "connected" && !pending &&
      (finished || (room.hostId === viewerId && !paused)),
    connectionBlocked: !finished && (paused || status !== "connected"),
  };
}

export type GomokuPermissions = ReturnType<typeof gomokuPermissions>;
export type GomokuPanel = "return" | "resign";
