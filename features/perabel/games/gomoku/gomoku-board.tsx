import { useTranslation } from "@/features/i18n/language-provider";
import { memo, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";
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
  /** Where the confirm button lies while the board is in 3D. */
  desk: Desk;
  onReview: (() => void) | null;
  canReview: boolean;
  ownSide: number;
  celebrating?: boolean;
  confirmPlacement: boolean;
  showPlacement: boolean;
  reviewAction?: React.ReactNode;
  onMove: (index: number) => Promise<unknown>;
};

// Clock ticks and menu changes do not need to render every intersection again.
export const GomokuBoard = memo(function GomokuBoard({
  game,
  canPlay,
  numbers,
  view3d,
  desk,
  onReview,
  canReview,
  ownSide,
  celebrating = false,
  confirmPlacement,
  showPlacement,
  reviewAction,
  onMove,
}: GomokuBoardProps) {
  const t = useTranslation();
  const size = game.size ?? 15;
  const reduced = useReducedMotion();
  const coordinate = (x: number, y: number) => gomokuCoordinate(x, y, size);
  const [candidate, setCandidate] = useState<{
    index: number;
    gameId: string;
    moveNumber: number;
  } | null>(null);
  const activePointer = useRef<number | null>(null);
  const handledPointer = useRef(false);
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
    const ordered = [...winningCells].sort((a, b) => a - b);
    return { first: ordered[0], last: ordered.at(-1)!, ordered };
  }, [game.phase, game.winnerId, winningCells]);
  const last = game.moves.at(-1);
  const lastIndex = last ? last.y * size + last.x : -1;
  const starInset = size === 9 ? 2 : 3;
  const starPoints = [starInset, Math.floor(size / 2), size - starInset - 1];
  function describe(index: number) {
    const stone = game.board[index];
    return `${coordinate(index % size, Math.floor(index / size))}${stone ? ` ${stone === 1 ? t("흑") : t("백")}, ${moveNumbers[index]}수${lastIndex === index ? ", 마지막 착수" : ""}` : forbidden.has(index) ? " 3·3 금수, 착수 불가" : " 빈 자리"}`;
  }
  function choose(index: number) {
    if (!canPlay || game.board[index] || forbidden.has(index)) return;
    if (confirmPlacement)
      setCandidate({ index, gameId: game.id, moveNumber: game.moves.length });
    else void onMove(index).catch(() => {});
  }
  function pointAt(event: PointerEvent<HTMLDivElement>) {
    if (!canPlay) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(
        size - 1,
        Math.floor(((event.clientX - rect.left) / rect.width) * size),
      ),
    );
    const y = Math.max(
      0,
      Math.min(
        size - 1,
        Math.floor(((event.clientY - rect.top) / rect.height) * size),
      ),
    );
    const index = y * size + x;
    setCandidate(
      game.board[index] || forbidden.has(index)
        ? null
        : { index, gameId: game.id, moveNumber: game.moves.length },
    );
  }
  const placeLabel = selected === null ? t("착수") : `${coordinate(selected % size, Math.floor(selected / size))} ${t("착수")}`;
  function place() {
    if (selected === null) return;
    void onMove(selected).then(() => setCandidate(null)).catch(() => {});
  }
  useEffect(() => {
    desk.put({
      main: onReview ? { id: "review", label: t("대기실로 돌아가기"), icon: "leave", tone: "main", disabled: !canReview, press: onReview }
        : confirmPlacement && showPlacement ? { id: "place", label: placeLabel, icon: "place", tone: "main", disabled: selected === null, press: place } : null,
    });
  });
  return (
    <div className="gm-main">
      <div className="gm-board-scroll">
        <BoardView view3d={view3d} scene={{
          game: "gomoku",
          width: size,
          height: size,
          columns: GOMOKU_COLUMNS,
          label: `${size}×${size} 오목판. ${confirmPlacement ? "터치로 자리를 선택한 뒤 착수 버튼으로 확인" : "마우스로 클릭하여 착수"}`,
          state: {
            board: game.board.map((stone) => ["", "b", "w"][stone]),
            moves: game.moves.length,
            last: last && lastIndex,
            own: ownSide === 0 || ownSide === 1 ? ownSide : null,
            canPlace: canPlay,
            selected,
            forbidden: [...forbidden],
            numbers: numbers ? moveNumbers : undefined,
            winning: winLine?.ordered,
          },
          describe,
          // Gomoku stones are placed only by pointer, as on the flat board.
          keyboard: false,
          desk,
          onPick: choose,
        }}>
            <div className="board-table">
              <div
                className="board-coordinate-ranks"
                style={{ gridTemplateRows: `repeat(${size},1fr)` }}
                aria-hidden="true"
              >
                {Array.from({ length: size }, (_, i) => (
                  <span key={i}>{size - i}</span>
                ))}
              </div>
              <div
                className="board-surface gm-board"
                style={{
                  gridTemplateColumns: `repeat(${size},minmax(0,1fr))`,
                }}
                role="group"
                aria-label={`${size}×${size} 오목판. ${confirmPlacement ? "터치로 자리를 선택한 뒤 착수 버튼으로 확인" : "마우스로 클릭하여 착수"}`}
                data-can-play={canPlay}
                data-celebrating={celebrating}
                data-touch={confirmPlacement}
                onPointerDown={(event) => {
                  if (
                    !confirmPlacement ||
                    !canPlay ||
                    event.button !== 0 ||
                    activePointer.current !== null
                  )
                    return;
                  event.preventDefault();
                  activePointer.current = event.pointerId;
                  handledPointer.current = true;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  pointAt(event);
                }}
                onPointerMove={(event) => {
                  if (activePointer.current === event.pointerId) pointAt(event);
                }}
                onPointerUp={(event) => {
                  if (activePointer.current !== event.pointerId) return;
                  pointAt(event);
                  activePointer.current = null;
                  if (event.currentTarget.hasPointerCapture(event.pointerId))
                    event.currentTarget.releasePointerCapture(event.pointerId);
                }}
                onPointerCancel={() => {
                  activePointer.current = null;
                  setCandidate(null);
                }}
                data-next-stone={nextStone}
              >
                <svg
                  className="gm-grid"
                  viewBox={`0 0 ${size} ${size}`}
                  aria-hidden="true"
                >
                  {Array.from({ length: size }, (_, i) => (
                    <g key={i}>
                      <line x1=".5" y1={i + 0.5} x2={size - 0.5} y2={i + 0.5} />
                      <line x1={i + 0.5} y1=".5" x2={i + 0.5} y2={size - 0.5} />
                    </g>
                  ))}
                  {starPoints.flatMap((y) =>
                    starPoints.map((x) => (
                      <circle
                        key={`${x}-${y}`}
                        cx={x + 0.5}
                        cy={y + 0.5}
                        r=".065"
                      />
                    )),
                  )}
                </svg>
                {game.board.map((stone, index) => {
                  const move = moveNumbers[index];
                  return (
                    <button
                      type="button"
                      className="gm-cell"
                      key={index}
                      tabIndex={-1}
                      data-selected={selected === index}
                      data-winner-cell={winningCells.has(index)}
                      aria-pressed={selected === index}
                      aria-disabled={!canPlay || !!stone || forbidden.has(index)}
                      data-forbidden={forbidden.has(index)}
                      title={forbidden.has(index) ? t("3·3 금수 · 착수 불가") : undefined}
                      aria-label={describe(index)}
                      onClick={(event) => {
                        if (event?.detail === 0) return;
                        if (
                          confirmPlacement &&
                          handledPointer.current &&
                          event?.detail !== 0
                        )
                          return;
                        choose(index);
                      }}
                    >
                      {stone ? (
                        <motion.span
                          className="gm-stone"
                          data-stone={stone}
                          data-winning={winningCells.has(index)}
                          initial={
                            reduced ? false : { scale: 0.4, opacity: 0, y: -10 }
                          }
                          animate={{ scale: 1, opacity: 1, y: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 480,
                            damping: 23,
                          }}
                        >
                          {winLine && winningCells.has(index) && <span className="gm-winning-halo" style={{ animationDelay: `${winLine.ordered.indexOf(index) * 75}ms` }} aria-hidden="true" />}
                          {numbers ? (
                            <span className="gm-move-number">{move}</span>
                          ) : lastIndex === index ? (
                            <span className="gm-last-dot" />
                          ) : null}
                        </motion.span>
                      ) : forbidden.has(index) ? (
                        <span className="gm-forbidden-mark" aria-hidden="true"><X strokeWidth={2.8} /></span>
                      ) : selected === index ? (
                        <span
                          className="gm-selected-stone"
                          data-stone={nextStone}
                        >
                          <span />
                        </span>
                      ) : !confirmPlacement ? (
                        <span className="gm-preview" />
                      ) : null}
                    </button>
                  );
                })}
                {winLine && (
                  <svg className="gm-winning-line" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
                    <line x1={winLine.first % size + .5} y1={Math.floor(winLine.first / size) + .5}
                      x2={winLine.last % size + .5} y2={Math.floor(winLine.last / size) + .5} pathLength={1} />
                  </svg>
                )}
              </div>
              <div
                className="board-coordinate-files"
                style={{ gridTemplateColumns: `repeat(${size},1fr)` }}
                aria-hidden="true"
              >
                {[...GOMOKU_COLUMNS.slice(0, size)].map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </div>
        </BoardView>
      </div>
      {reviewAction && <div className="gm-placement">{reviewAction}</div>}
      {confirmPlacement && showPlacement && (
        <div className="gm-placement" aria-label={t("착수 확인")}>
          <button
            type="button"
            className="gm-place-button"
            disabled={selected === null}
            onClick={(event) => {
              if (event?.detail === 0) return;
              place();
            }}
          >
            <Check size={18} />
            {placeLabel}
          </button>
        </div>
      )}
    </div>
  );
});
