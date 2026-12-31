"use client";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import {
  useBoardMatch,
  type BoardGameProps,
  stoneMoves,
} from "@/features/perabel/games/board/use-board-match";

export function OthelloGame(props: BoardGameProps) {
  const match = useBoardMatch(props);
  const moves = stoneMoves(match);
  return (
    <BoardMatch
      match={match}
      labels={["흑", "백"]}
      {...moves}
    />
  );
}
