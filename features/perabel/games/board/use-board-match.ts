import { useState } from "react";
import type { BoardView, GameRoom } from "@/features/perabel/shared/types";
import { useGameClient } from "@/features/perabel/shared/room-provider";
export type BoardGameProps = { room: GameRoom; game: BoardView };
export function useBoardMatch({ room, game: g }: BoardGameProps) {
  const { client, viewerId, pending, status } = useGameClient();
  const [error, setError] = useState("");
  const ownSide = g.players.indexOf(viewerId),
    player = ownSide >= 0 && room.players.includes(viewerId);
  const paused = Object.keys(room.disconnected ?? {}).length > 0;
  const canMove =
    player &&
    g.phase === "playing" &&
    !g.undoRequest &&
    !g.drawRequest &&
    g.turnId === viewerId &&
    !pending &&
    status === "connected" &&
    !paused;
  const scoring =
    player &&
    g.phase === "scoring" &&
    !pending &&
    status === "connected" &&
    !paused;
  async function move(data: Parameters<typeof client.boardMove>[2]) {
    setError("");
    try {
      await client.boardMove(g.id, g.moves.length, data);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "착수하지 못했어요.");
      return false;
    }
  }
  return {
    room,
    game: g,
    client,
    viewerId,
    status,
    pending,
    ownSide,
    player,
    paused,
    canMove,
    scoring,
    move,
    error,
  };
}
export type BoardMatchState = ReturnType<typeof useBoardMatch>;
export function stoneMoves({ game, canMove, move }: BoardMatchState) {
  const destinations = new Set(game.legalMoves.map((m) => m.to));
  function click(i: number) {
    if (canMove && destinations.has(i)) void move({ to: i });
  }
  return { destinations, click };
}
