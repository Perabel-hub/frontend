"use client";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import {
  useBoardMatch,
  type BoardGameProps,
  stoneMoves,
} from "@/features/perabel/games/board/use-board-match";

import { PieceScene } from "@/features/perabel/games/board/piece-scene";

import "@/features/perabel/games/othello/othello.css";

export function OthelloGame(props: BoardGameProps) {
  const match = useBoardMatch(props);
  const { game: g } = match;

  const moves = stoneMoves(match);
  return (
    <BoardMatch
      match={match}
      labels={["흑", "백"]}
      {...moves}
      scoreSuffix=" 돌"
    >
      <PieceScene key={g.id} game={g} flipped={false} />
    </BoardMatch>
  );
}
