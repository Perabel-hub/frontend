import { StoneScene } from "@/features/perabel/games/stones/stone-scene";
import { memo, useMemo, useRef, useState, type PointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import type { GomokuView } from "@/features/perabel/shared/types";
import {
  GOMOKU_COLUMNS,
  gomokuCoordinate,
} from "@/features/perabel/games/gomoku/gomoku-format";

type GomokuBoardProps = {
  game: GomokuView;
  canPlay: boolean;
  numbers: boolean;
  confirmPlacement: boolean;
  showPlacement: boolean;
  onMove: (index: number) => Promise<unknown>;
};

// Clock ticks and menu changes do not need to render every intersection again.
export const GomokuBoard = memo(function GomokuBoard({
  game,
  canPlay,
  numbers,
  confirmPlacement,
  showPlacement,
  onMove,
}: GomokuBoardProps) {
  const size = game.size ?? 15;
  const [overhead, setOverhead] = useState(false);
  const reduced = useReducedMotion();
  const coordinate = (x: number, y: number) => gomokuCoordinate(x, y, size);
  const [candidate, setCandidate] = useState<{
    index: number;
    gameId: string;
    moveNumber: number;
  } | null>(null);
  const activePointer = useRef<number | null>(null);
  const handledPointer = useRef(false);
  const selected =
    confirmPlacement &&
    candidate &&
    candidate.gameId === game.id &&
    candidate.moveNumber === game.moves.length &&
    canPlay &&
    !game.board[candidate.index]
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
  const last = game.moves.at(-1);
  const lastIndex = last ? last.y * size + last.x : -1;
  const starInset = size === 9 ? 2 : 3;
  const starPoints = [starInset, Math.floor(size / 2), size - starInset - 1];
  function choose(index: number) {
    if (!canPlay || game.board[index]) return;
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
      game.board[index]
        ? null
        : { index, gameId: game.id, moveNumber: game.moves.length },
    );
  }
  return (
    <div className="gm-main">
      <div className="gm-board-scroll">
        <div className="gm-board-surface" data-overhead={overhead || confirmPlacement}>
          {!confirmPlacement && (
            <button type="button" className="gm-camera" aria-pressed={!overhead} onClick={() => setOverhead(!overhead)}>
              <span aria-hidden="true" /> 3D 시점
            </button>
          )}
          <div className="gm-slab">
            <div className="gm-board-frame">
              <div
                className="gm-rows"
                style={{ gridTemplateRows: `repeat(${size},1fr)` }}
                aria-hidden="true"
              >
                {Array.from({ length: size }, (_, i) => (
                  <span key={i}>{size - i}</span>
                ))}
              </div>
              <div
                className="gm-board"
                style={{
                  gridTemplateColumns: `repeat(${size},minmax(0,1fr))`,
                }}
                role="group"
                aria-label={`${size}×${size} 오목판. ${confirmPlacement ? "터치로 자리를 선택한 뒤 착수 버튼으로 확인" : "마우스로 클릭하여 착수"}`}
                data-can-play={canPlay}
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
                data-next-stone={(game.moves.length % 2) + 1}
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
                <StoneScene tabletop overhead={overhead || confirmPlacement} key={game.id} size={size} board={game.board} moves={game.moves.length} last={lastIndex} />
                {game.board.map((stone, index) => {
                  const x = index % size;
                  const y = Math.floor(index / size);
                  const move = moveNumbers[index];
                  return (
                    <button
                      type="button"
                      className="gm-cell"
                      key={index}
                      tabIndex={-1}
                      data-selected={selected === index}
                      aria-pressed={selected === index}
                      aria-disabled={!canPlay || !!stone}
                      aria-label={`${coordinate(x, y)}${stone ? ` ${stone === 1 ? "흑" : "백"}, ${move}수${lastIndex === index ? ", 마지막 착수" : ""}` : " 빈 자리"}`}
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
                          {numbers ? (
                            <span className="gm-move-number">{move}</span>
                          ) : lastIndex === index ? (
                            <span className="gm-last-dot" />
                          ) : null}
                          {lastIndex === index && (
                            <span className="gm-last-ring" />
                          )}
                        </motion.span>
                      ) : selected === index ? (
                        <span
                          className="gm-selected-stone"
                          data-stone={(game.moves.length % 2) + 1}
                        >
                          <span />
                        </span>
                      ) : !confirmPlacement ? (
                        <span className="gm-preview" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <div
                className="gm-columns"
                style={{ gridTemplateColumns: `repeat(${size},1fr)` }}
                aria-hidden="true"
              >
                {[...GOMOKU_COLUMNS.slice(0, size)].map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </div>
            <div className="gm-endgrain" aria-hidden="true" />
          </div>
        </div>
      </div>
      {confirmPlacement && showPlacement && (
        <div className="gm-placement" aria-label="착수 확인">
          <button
            type="button"
            className="gm-place-button"
            disabled={selected === null}
            onClick={(event) => {
              if (event?.detail === 0) return;
              if (selected === null) return;
              void onMove(selected)
                .then(() => setCandidate(null))
                .catch(() => {});
            }}
          >
            <Check size={18} />
            {selected === null
              ? "착수"
              : `${coordinate(selected % size, Math.floor(selected / size))} 착수`}
          </button>
        </div>
      )}
    </div>
  );
});
