"use client";

import { useGameClient } from "./room-provider";
import type { GameRoom, GomokuState } from "./types";

export function GomokuGame({
  room,
  game,
}: {
  room: GameRoom;
  game: GomokuState;
}) {
  const { viewerId, client, status, pending } = useGameClient();
  const finished = game.phase === "finished";
  const canMove =
    status === "connected" &&
    !pending &&
    !finished &&
    game.players[game.turn] === viewerId;
  const label = (id: string) =>
    id === viewerId ? "나" : `플레이어 ${room.players.indexOf(id) + 1}`;
  return (
    <section className="pb-gomoku" aria-label="오목 게임">
      <div className="pb-gomoku-main">
        <header className="pb-turn-heading">
          <div>
            <p className="pb-eyebrow">FIVE IN A ROW</p>
            <h2>
              {finished
                ? game.winnerId
                  ? `${label(game.winnerId)} 승리!`
                  : "무승부"
                : canMove
                  ? "내 차례예요"
                  : `${label(game.players[game.turn])}의 차례`}
            </h2>
          </div>
          <span className="pb-badge">
            {game.board.filter(Boolean).length}수
          </span>
        </header>
        <div
          className="pb-gomoku-board"
          role="group"
          aria-label="15 곱하기 15 오목판"
        >
          {game.board.map((stone, index) => (
            <button
              key={index}
              type="button"
              className={`pb-intersection ${stone ? `pb-stone-${stone}` : ""} ${game.lastMove === index ? "pb-last-move" : ""}`}
              aria-label={`${Math.floor(index / 15) + 1}행 ${(index % 15) + 1}열 ${stone === 1 ? "흑돌" : stone === 2 ? "백돌" : "빈자리"}${game.lastMove === index ? " 마지막 수" : ""}`}
              disabled={!canMove || stone !== 0}
              onClick={() =>
                void client
                  .move(game.matchId, index % 15, Math.floor(index / 15))
                  .catch(() => {})
              }
            />
          ))}
        </div>
      </div>
      <aside className="pb-panel pb-gomoku-info">
        <p className="pb-eyebrow">YOUR MATCH</p>
        <h3>오목</h3>
        <div className="pb-gomoku-players">
          {game.players.map((id, i) => (
            <div
              key={id}
              className={!finished && game.turn === i ? "pb-active-player" : ""}
            >
              <span className={`pb-stone-icon pb-stone-${i + 1}`} />
              {label(id)} · {i === 0 ? "흑" : "백"}
              {!finished && game.turn === i ? " · 차례" : ""}
            </div>
          ))}
        </div>
        <p>
          가로, 세로, 대각선으로 다섯 돌 이상을 먼저 연결하면 승리해요. 흑이
          먼저 시작하며 금수는 없는 자유룰입니다.
        </p>
        <p>
          입장 순서대로 두 명이 대국해요. 관전{" "}
          {Math.max(0, room.players.length - 2)}명
        </p>
        {!game.players.includes(viewerId) && (
          <p role="status">관전 중이에요.</p>
        )}
        {finished && <p role="status">{game.result}</p>}
        {finished &&
          (room.hostId === viewerId ? (
            <button
              className="primary-button"
              disabled={pending || status !== "connected"}
              onClick={() => void client.resetGame().catch(() => {})}
            >
              게임 선택으로 돌아가기
            </button>
          ) : (
            <p>방장이 대기방으로 돌아가면 다음 게임을 선택할 수 있어요.</p>
          ))}
      </aside>
    </section>
  );
}
