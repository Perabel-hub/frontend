import { useTranslation } from "@/features/i18n/language-provider";
import { memo, useEffect, useMemo, useState } from "react";
import type { GomokuView } from "@/features/perabel/shared/types";
import {
  GOMOKU_COLUMNS,
  gomokuCoordinate,
} from "@/features/perabel/games/gomoku/gomoku-format";

import { GomokuTable } from "@/features/perabel/games/gomoku/gomoku-table";
import type { GomokuSound } from "@/features/perabel/games/gomoku/gomoku-sound";
import { gomokuEnding, gomokuRows, gomokuTactic, winningLines } from "@/features/perabel/games/gomoku/gomoku-timing";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { isGomokuDoubleThree } from "@/features/perabel/games/gomoku/gomoku-forbidden";

type GomokuBoardProps = {
  game: GomokuView;
  canPlay: boolean;
  numbers: boolean;
  view3d: View3D;
  desk: Desk;
  sound: GomokuSound;
  /** It is the viewer's turn, also while a move is on its way. */
  mine: boolean;
  /** The host chose a room for practice, in which everyone sees rows of three and four marked. */
  practice: boolean;
  /** The player wants still pictures. */
  calm: boolean;
  ownSide: number;
  confirmPlacement: boolean;
  /** Hears which place waits to be confirmed. */
  onChoose: (index: number | null) => void;
  onMove: (index: number) => Promise<unknown>;
};

/** The stones that go if the other player agrees: back to the last one of whoever asks. */
function undoneStones({ moves, players, undoRequest, size = 15 }: GomokuView) {
  const stone = players.indexOf(undoRequest!.playerId) + 1, from = moves.findLastIndex((move) => move.stone === stone);
  return from < 0 ? [] : moves.slice(from).map(({ x, y }) => y * size + x);
}

// Clock ticks and menu changes do not need to render every intersection again.
export const GomokuBoard = memo(function GomokuBoard({
  game,
  canPlay,
  numbers,
  view3d,
  desk,
  sound,
  mine,
  practice,
  calm,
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
  const lines = useMemo(
    () => game.phase === "finished" && game.winnerId ? winningLines(game.board, size, game.winningCells) : [],
    [game.phase, game.winnerId, game.board, game.winningCells, size],
  );
  const rows = useMemo(() => practice && game.phase === "playing" ? gomokuRows(game.board, size) : [], [practice, game.phase, game.board, size]);
  const order = useMemo(() => game.moves.map((move) => move.y * size + move.x), [game.moves, size]);
  const [refused, setRefused] = useState<{ at: number; times: number } | null>(null);
  const last = game.moves.at(-1);
  const lastIndex = last ? last.y * size + last.x : -1;
  function describe(index: number) {
    const stone = game.board[index];
    return `${coordinate(index % size, Math.floor(index / size))}${stone ? ` ${stone === 1 ? t("흑") : t("백")}, ${t(`${moveNumbers[index]}수`)}${lastIndex === index ? `, ${t("마지막 착수")}` : ""}` : forbidden.has(index) ? ` ${t("3·3 금수, 착수 불가")}` : ` ${t("빈 자리")}`}`;
  }
  function choose(index: number) {
    if (!canPlay || game.board[index]) return;
    // The server would refuse it, so no stone is shown there; the board says why instead.
    if (forbidden.has(index)) return setRefused((before) => ({ at: index, times: (before?.times ?? 0) + 1 }));
    if (confirmPlacement)
      setCandidate({ index, gameId: game.id, moveNumber: game.moves.length });
    else void onMove(index).catch(() => {});
  }
  return (
    <div className="gm-main">
      <div className="gm-board-scroll">
        <GomokuTable view3d={view3d} scene={{
          size,
          columns: GOMOKU_COLUMNS,
          label: `${size}×${size} ${t("오목판")}. ${t(confirmPlacement ? "터치로 자리를 선택한 뒤 착수 버튼으로 확인" : "마우스로 클릭하여 착수")}`,
          state: {
            board: game.board.map((stone) => ["", "b", "w"][stone]),
            run: game.id.startsWith("show-") ? game.id : "",
            order,
            own: ownSide === 0 || ownSide === 1 ? ownSide : null,
            canPlace: canPlay,
            mine,
            selected,
            forbidden: [...forbidden],
            refused: game.preview?.refused === undefined ? refused : { at: game.preview.refused, times: 1 },
            numbers: numbers ? moveNumbers : undefined,
            lines,
            winner: lines.length ? game.winnerId === game.players[1] ? 1 : 0 : null,
            ending: gomokuEnding(game),
            undo: game.undoRequest ? undoneStones(game) : [],
            tactic: game.preview?.tactics && lastIndex >= 0 ? gomokuTactic(game.board, size, lastIndex) : null,
            rows,
            calm,
          },
          describe,
          desk,
          sound,
          onPick: choose,
        }} />
      </div>
    </div>
  );
});
