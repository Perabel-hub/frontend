"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Eye, Grid3X3, History, RotateCcw, Target } from "lucide-react";
import { useGameClient } from "../../shared/room-provider";
import type { GameRoom, GomokuView } from "../../shared/types";
import "./gomoku.css";

const columns = "ABCDEFGHIJKLMNO";
const coordinate = (x: number, y: number) => `${columns[x]}${15 - y}`;
export function GomokuGame({
  room,
  game,
}: {
  room: GameRoom;
  game: GomokuView;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const reduced = useReducedMotion();
  const [numbers, setNumbers] = useState(false);
  const [focus, setFocus] = useState(112);
  const board = useRef<HTMLDivElement>(null);
  const spectator = !game.players.includes(viewerId);
  const finished = game.phase === "finished";
  const myTurn = !finished && game.turnId === viewerId;
  const canPlay = myTurn && !pending && status === "connected";
  const last = game.moves.at(-1);
  const lastIndex = last ? last.y * 15 + last.x : -1;
  const name = (id: string) =>
    id === viewerId ? "나" : `플레이어 ${game.players.indexOf(id) + 1}`;
  const title = finished
    ? game.winnerId
      ? `${name(game.winnerId)} 승리`
      : "무승부"
    : spectator
      ? `${game.turnId === game.players[0] ? "흑" : "백"} 차례`
      : myTurn
        ? "내 차례입니다"
        : "상대가 생각하고 있어요";
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const x = index % 15,
      y = Math.floor(index / 15);
    let next = index;
    if (event.key === "ArrowLeft") next = y * 15 + Math.max(0, x - 1);
    else if (event.key === "ArrowRight") next = y * 15 + Math.min(14, x + 1);
    else if (event.key === "ArrowUp") next = Math.max(0, y - 1) * 15 + x;
    else if (event.key === "ArrowDown") next = Math.min(14, y + 1) * 15 + x;
    else if (event.key === "Home") next = y * 15;
    else if (event.key === "End") next = y * 15 + 14;
    else return;
    event.preventDefault();
    setFocus(next);
    board.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  }
  return (
    <motion.section
      className="gm-game"
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <header className="gm-header">
        <div>
          <span className="gm-eyebrow">
            <Grid3X3 size={14} /> GOMOKU / 15 × 15
          </span>
          <h1>{room.name}</h1>
        </div>
        <span className="gm-spectators">
          <Eye size={16} />
          {spectator ? "관전 중 · " : ""}관전 {room.spectatorIds?.length ?? 0}명
        </span>
      </header>
      <div className="gm-layout">
        <div className="gm-main">
          <div className="gm-players">
            {game.players.map((id, i) => (
              <motion.div
                key={id}
                className="gm-player"
                data-active={!finished && game.turnId === id}
                animate={{ opacity: finished || game.turnId === id ? 1 : 0.55 }}
              >
                <span className="gm-player-stone" data-stone={i + 1} />
                <div>
                  <strong>{name(id)}</strong>
                  <small>{i === 0 ? "흑 · 선공" : "백 · 후공"}</small>
                </div>
                {!finished && game.turnId === id && (
                  <span className="gm-turn-badge">차례</span>
                )}
                {finished && game.winnerId === id && (
                  <span className="gm-turn-badge">승리</span>
                )}
              </motion.div>
            ))}
          </div>
          <div className="gm-board-frame">
            <div className="gm-rows" aria-hidden="true">
              {Array.from({ length: 15 }, (_, i) => (
                <span key={i}>{15 - i}</span>
              ))}
            </div>
            <div
              className="gm-board"
              ref={board}
              role="group"
              aria-label="15×15 오목판. 방향키로 이동하고 Enter 또는 Space로 착수"
              data-can-play={canPlay}
              data-next-stone={(game.moves.length % 2) + 1}
            >
              <svg className="gm-grid" viewBox="0 0 15 15" aria-hidden="true">
                {Array.from({ length: 15 }, (_, i) => (
                  <g key={i}>
                    <line x1=".5" y1={i + 0.5} x2="14.5" y2={i + 0.5} />
                    <line x1={i + 0.5} y1=".5" x2={i + 0.5} y2="14.5" />
                  </g>
                ))}
                {[3, 7, 11].flatMap((y) =>
                  [3, 7, 11].map((x) => (
                    <circle
                      key={`${x}-${y}`}
                      cx={x + 0.5}
                      cy={y + 0.5}
                      r=".075"
                    />
                  )),
                )}
              </svg>
              {game.board.map((stone, index) => {
                const x = index % 15,
                  y = Math.floor(index / 15);
                const move = stone
                  ? game.moves.findIndex((m) => m.x === x && m.y === y) + 1
                  : 0;
                return (
                  <button
                    key={index}
                    type="button"
                    className="gm-cell"
                    tabIndex={focus === index ? 0 : -1}
                    aria-disabled={!canPlay || !!stone}
                    aria-label={`${coordinate(x, y)}${stone ? ` ${stone === 1 ? "흑" : "백"}, ${move}수${lastIndex === index ? ", 마지막 착수" : ""}` : " 빈 자리"}`}
                    onFocus={() => setFocus(index)}
                    onKeyDown={(e) => navigate(e, index)}
                    onClick={() => {
                      if (canPlay && !stone)
                        void client
                          .gomokuMove(game.id, x, y, game.moves.length)
                          .catch(() => {});
                    }}
                  >
                    {stone ? (
                      <motion.span
                        className="gm-stone"
                        data-stone={stone}
                        data-winning={game.winningCells.includes(index)}
                        initial={
                          reduced ? false : { scale: 0.35, opacity: 0, y: -8 }
                        }
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 24,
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
                    ) : (
                      <span className="gm-preview" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="gm-columns" aria-hidden="true">
              {[...columns].map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
          </div>
          <p className="gm-board-hint">
            흑 선공 · 가로, 세로, 대각선 5개 이상 연결 · 금수 없음
          </p>
        </div>
        <aside className="gm-sidebar">
          <section className="gm-status" aria-live="polite">
            <span className="gm-eyebrow">
              {finished ? "GAME OVER" : "LIVE MATCH"}
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.h2
                key={title}
                initial={reduced ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {title}
              </motion.h2>
            </AnimatePresence>
            <p>
              {status !== "connected"
                ? "연결을 기다리고 있어요. 착수는 잠시 멈춥니다."
                : finished
                  ? game.result
                  : spectator
                    ? "대국을 실시간으로 관전하고 있어요."
                    : myTurn
                      ? "빈 교차점을 선택해 돌을 놓아 주세요."
                      : "마지막 돌의 금색 표시를 확인해 보세요."}
            </p>
            <div className="gm-last-move">
              <Target size={18} />
              <div>
                <small>마지막 착수</small>
                <strong>
                  {last
                    ? `${last.stone === 1 ? "흑" : "백"} ${coordinate(last.x, last.y)}`
                    : "첫 수를 기다려요"}
                </strong>
              </div>
              <span>{game.moves.length}수</span>
            </div>
            {finished && room.hostId === viewerId && (
              <button
                className="primary-button"
                disabled={pending || status !== "connected"}
                onClick={() => void client.resetGame().catch(() => {})}
              >
                <RotateCcw size={15} />
                대기방으로 · 다시 두기
              </button>
            )}
            {finished && room.hostId !== viewerId && (
              <small>방장이 대기방으로 돌아가면 다시 시작할 수 있어요.</small>
            )}
          </section>
          <section className="gm-history">
            <div className="gm-history-heading">
              <h2>
                <History size={16} />
                착수 기록
              </h2>
              <label>
                <input
                  type="checkbox"
                  checked={numbers}
                  onChange={(e) => setNumbers(e.target.checked)}
                />
                수순 표시
              </label>
            </div>
            {game.moves.length ? (
              <ol reversed className="gm-moves">
                {game.moves
                  .map((m, i) => ({ ...m, number: i + 1 }))
                  .reverse()
                  .map((m) => (
                    <li key={m.number}>
                      <span>{String(m.number).padStart(2, "0")}</span>
                      <i data-stone={m.stone} />
                      <strong>{coordinate(m.x, m.y)}</strong>
                      {m.number === game.moves.length && <small>마지막</small>}
                    </li>
                  ))}
              </ol>
            ) : (
              <div className="gm-history-empty">
                <Grid3X3 size={28} />
                <p>한 수씩, 기록이 쌓입니다.</p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </motion.section>
  );
}
