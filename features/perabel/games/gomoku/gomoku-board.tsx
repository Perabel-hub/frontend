import { useTranslation } from "@/features/i18n/language-provider";
import { memo, useEffect, useMemo, useState } from "react";
import type { GomokuView } from "@/features/perabel/shared/types";
import {
  GOMOKU_COLUMNS,
  gomokuCoordinate,
} from "@/features/perabel/games/gomoku/gomoku-format";

import { BoardView } from "@/features/perabel/games/board/board-view";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { isGomokuDoubleThree } from "@/features/perabel/games/gomoku/gomoku-forbidden";

type GomokuBoardProps = {
  game: GomokuView;
  canPlay: boolean;
  numbers: boolean;
  view3d: View3D;
  desk: Desk;
  ownSide: number;
  confirmPlacement: boolean;
  /** Hears which place waits to be confirmed. */
  onChoose: (index: number | null) => void;
  onMove: (index: number) => Promise<unknown>;
};

// Clock ticks and menu changes do not need to render every intersection again.
export const GomokuBoard = memo(function GomokuBoard({
  game,
  canPlay,
  numbers,
  view3d,
  desk,
  ownSide,
  confirmPlacement,
  onChoose,
  onMove,
}: GomokuBoardProps) {
  const t = useTranslation();
  const size = game.size ?? 15;
  const coordinate = (x: number, y: number) => gomokuCoordinate(x, y, size);
  const [candidate, setCandidate] = useState<{
    index: number;
    gameId: string;
    moveNumber: number;
  } | null>(null);
  // Mark the current turn's forbidden intersections for players and spectators.
  const nextStone = game.turnId === game.players[1] ? 2 : 1;
  const forbidden = useMemo(() => {
    const cells = new Set<number>();
    if (game.phase !== "playing" || game.forbidDoubleThree === false) return cells;
    game.board.forEach((stone, index) => {
      if (!stone && isGomokuDoubleThree(game.board, size, index % size, Math.floor(index / size), nextStone))
        cells.add(index);
    });
    return cells;
  }, [game.board, game.phase, game.forbidDoubleThree, size, nextStone]);
  const selected =
    confirmPlacement &&
    candidate &&
    candidate.gameId === game.id &&
    candidate.moveNumber === game.moves.length &&
    canPlay &&
    !game.board[candidate.index] &&
    !forbidden.has(candidate.index)
      ? candidate.index
      : null;
  useEffect(() => { onChoose(selected); }, [onChoose, selected]);
  const moveNumbers = useMemo(() => {
    const numbers = Array<number>(size * size).fill(0);
    game.moves.forEach((move, index) => {
      numbers[move.y * size + move.x] = index + 1;
    });
    return numbers;
  }, [game.moves, size]);
  const winningCells = useMemo(
    () => new Set(game.winningCells),
    [game.winningCells],
  );
  const winLine = useMemo(() => {
    if (game.phase !== "finished" || !game.winnerId || winningCells.size < 5) return null;
    // The engine reports a straight contiguous run, but the move index is first in its array.
    return [...winningCells].sort((a, b) => a - b);
  }, [game.phase, game.winnerId, winningCells]);
  const last = game.moves.at(-1);
  const lastIndex = last ? last.y * size + last.x : -1;
  function describe(index: number) {
    const stone = game.board[index];
    return `${coordinate(index % size, Math.floor(index / size))}${stone ? ` ${stone === 1 ? t("흑") : t("백")}, ${t(`${moveNumbers[index]}수`)}${lastIndex === index ? `, ${t("마지막 착수")}` : ""}` : forbidden.has(index) ? ` ${t("3·3 금수, 착수 불가")}` : ` ${t("빈 자리")}`}`;
  }
  function choose(index: number) {
    if (!canPlay || game.board[index] || forbidden.has(index)) return;
    if (confirmPlacement)
      setCandidate({ index, gameId: game.id, moveNumber: game.moves.length });
    else void onMove(index).catch(() => {});
  }
  return (
    <div className="gm-main">
      <div className="gm-board-scroll">
        <BoardView view3d={view3d} scene={{
          game: "gomoku",
          width: size,
          height: size,
          columns: GOMOKU_COLUMNS,
          label: `${size}×${size} ${t("오목판")}. ${t(confirmPlacement ? "터치로 자리를 선택한 뒤 착수 버튼으로 확인" : "마우스로 클릭하여 착수")}`,
          state: {
            board: game.board.map((stone) => ["", "b", "w"][stone]),
            moves: game.moves.length,
            last: last && lastIndex,
            own: ownSide === 0 || ownSide === 1 ? ownSide : null,
            canPlace: canPlay,
            selected,
            forbidden: [...forbidden],
            numbers: numbers ? moveNumbers : undefined,
            winning: winLine ?? undefined,
          },
          describe,
          // Gomoku stones are placed only by pointer.
          keyboard: false,
          desk,
          onPick: choose,
        }} />
      </div>
    </div>
  );
});
