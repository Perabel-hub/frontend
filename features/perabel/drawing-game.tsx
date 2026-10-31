"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Send, Trash2, Trophy } from "lucide-react";
import { DrawingBoard } from "./drawing-board";
import { useGameClient } from "./room-provider";
import type { DrawingGame as Game, GameRoom } from "./types";

const COLORS = [
  { value: "#243248", name: "검정" },
  { value: "#e34b55", name: "빨강" },
  { value: "#f5a623", name: "주황" },
  { value: "#38a675", name: "초록" },
  { value: "#397be8", name: "파랑" },
  { value: "#9456ce", name: "보라" },
];

export function DrawingGame({ room, game }: { room: GameRoom; game: Game }) {
  const { viewerId, status, pending, client } = useGameClient();
  const [color, setColor] = useState(COLORS[0].value);
  const [tool, setTool] = useState<"pen" | "brush" | "eraser" | "fill">("pen");
  const [width, setWidth] = useState(6);
  const [guess, setGuess] = useState("");
  const [now, setNow] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const connected = status === "connected";
  const drawer = game.drawerId === viewerId;
  const drawing = game.phase === "drawing";
  const finished = game.phase === "finished";
  const guessed = game.guessed.includes(viewerId);
  const canDraw = connected && drawing && drawer && !pending;
  const canGuess = connected && drawing && !drawer && !guessed;
  const label = (id: string) =>
    id === viewerId ? "나" : `플레이어 ${game.order.indexOf(id) + 1}`;
  const seconds = now
    ? Math.min(
        drawing ? 60 : 5,
        Math.max(0, Math.ceil((game.endsAt - now) / 1000)),
      )
    : drawing
      ? 60
      : 5;
  const ranking = [...game.order].sort(
    (a, b) => game.scores[b] - game.scores[a],
  );
  const bestScore = game.scores[ranking[0]];
  const winners = ranking
    .filter((id) => game.scores[id] === bestScore)
    .map(label)
    .join(", ");
  const title = finished
    ? "게임이 끝났어요!"
    : game.phase === "reveal"
      ? game.result
      : drawer
        ? "내가 그릴 차례예요"
        : `${label(game.drawerId)}의 그림을 맞혀보세요`;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [game.messages]);

  return (
    <section className="pb-drawing-game" aria-label="그림 맞히기 게임">
      <header className="pb-turn-heading">
        <div aria-live="polite">
          <p className="pb-eyebrow">
            {finished
              ? "FINAL RESULT"
              : `TURN ${game.turn + 1} / ${game.order.length}`}
          </p>
          <h2>{title}</h2>
          <p className="pb-turn-description">
            {finished
              ? game.result
              : drawing
                ? drawer
                  ? "제시어를 글자 없이 그림으로 설명해 주세요."
                  : "출제자만 그림을 그릴 수 있어요. 정답 입력란에 답을 적어 주세요."
                : "잠시 후 다음 플레이어의 차례가 시작돼요."}
          </p>
        </div>
        {!finished && (
          <div
            className={`pb-timer ${drawing && seconds <= 10 ? "pb-timer-urgent" : ""}`}
            role="timer"
            aria-label="남은 시간"
          >
            <strong>{seconds}</strong>
            <span>초 남음</span>
          </div>
        )}
      </header>
      <ol className="pb-turn-order" aria-label="그리는 순서">
        {game.order.map((id, i) => (
          <li
            key={id}
            className={
              id === game.drawerId && !finished ? "pb-turn-current" : ""
            }
          >
            <span>{i + 1}</span>
            {label(id)}
            {!room.players.includes(id) ? (
              " · 퇴장"
            ) : i < game.turn || finished ? (
              <Check size={13} aria-label="차례 완료" />
            ) : id === game.drawerId ? (
              <Pencil size={13} aria-label="현재 차례" />
            ) : null}
          </li>
        ))}
      </ol>
      <div className="pb-play-layout">
        <div className="pb-board-panel">
          <div className="pb-word-card" aria-live="polite">
            <span>
              {game.word
                ? drawing
                  ? "나만 보는 제시어"
                  : "이번 정답"
                : "그림 속 정답은?"}
            </span>
            <strong>{game.word ?? "? ? ?"}</strong>
            <span>
              {drawing
                ? `${game.guessed.length}명 정답`
                : finished
                  ? "모든 차례 완료"
                  : "정답 공개"}
            </span>
          </div>
          <div className="pb-draw-tools">
            {drawer && drawing ? (
              <>
                <div className="pb-colors" aria-label="펜 색상">
                  {COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      aria-label={`${c.name} 펜`}
                      aria-pressed={color === c.value}
                      disabled={!canDraw}
                      style={{ background: c.value }}
                      onClick={() => {
                        setColor(c.value);
                      }}
                    />
                  ))}
                </div>
                <label className="pb-custom-color">
                  색상 팔레트
                  <input
                    type="color"
                    aria-label="자유 색상 팔레트"
                    value={color}
                    disabled={!canDraw}
                    onChange={(e) => setColor(e.target.value)}
                  />
                </label>
                <div className="pb-tool-options" aria-label="그리기 도구">
                  {(
                    [
                      ["pen", "펜"],
                      ["brush", "붓"],
                      ["eraser", "지우개"],
                      ["fill", "채우기"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      className={`pb-tool ${tool === value ? "pb-tool-selected" : ""}`}
                      type="button"
                      aria-pressed={tool === value}
                      disabled={!canDraw}
                      onClick={() => setTool(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="pb-pen-width">
                  굵기
                  <input
                    type="range"
                    aria-label="펜 굵기"
                    min={1}
                    max={40}
                    step={1}
                    value={width}
                    disabled={!canDraw}
                    onChange={(e) => setWidth(Number(e.target.value))}
                  />
                  <output>{width}px</output>
                </label>
                <button
                  className="pb-tool"
                  type="button"
                  disabled={!canDraw}
                  onClick={() =>
                    void client.clearCanvas(game.turnId).catch(() => {})
                  }
                >
                  <Trash2 size={15} />
                  전체 지우기
                </button>
              </>
            ) : (
              <p>
                <Pencil size={15} />
                {drawing
                  ? `${label(game.drawerId)}님이 그림을 그리고 있어요`
                  : "이번 차례의 그림"}
              </p>
            )}
          </div>
          <DrawingBoard
            key={game.turnId}
            game={game}
            enabled={canDraw}
            color={color}
            tool={tool}
            width={width}
            client={client}
          />
          <p className="pb-draw-hint" role="status">
            {!connected
              ? "서버 연결이 끊어져 입력이 중지됐어요."
              : finished
                ? `최고 점수 ${bestScore}점 · ${winners}`
                : !drawing
                  ? `정답은 ${game.word}!`
                  : drawer
                    ? "마우스·터치로 그리면 모두의 그림판에 실시간으로 보여요."
                    : guessed
                      ? "정답이에요! 다른 플레이어를 기다려 주세요."
                      : "정답 100점 · 출제자는 정답자 한 명당 50점"}
          </p>
        </div>
        <aside className="pb-game-sidebar">
          <section
            className="pb-scoreboard"
            aria-label={finished ? "최종 순위" : "실시간 점수"}
          >
            <h3>
              <Trophy size={16} />
              {finished ? "최종 순위" : "실시간 점수"}
            </h3>
            <ol>
              {ranking.map((id) => (
                <li
                  key={id}
                  className={
                    game.guessed.includes(id) ? "pb-score-correct" : ""
                  }
                >
                  <span className="pb-rank">
                    {ranking.findIndex(
                      (playerId) => game.scores[playerId] === game.scores[id],
                    ) + 1}
                  </span>
                  <span className="pb-score-name">
                    {label(id)}
                    <small>
                      {!room.players.includes(id)
                        ? "퇴장"
                        : id === game.drawerId && drawing
                          ? "그리는 중"
                          : game.guessed.includes(id)
                            ? "정답 완료"
                            : finished
                              ? "게임 완료"
                              : "맞히는 중"}
                    </small>
                  </span>
                  <strong>
                    {game.scores[id]}
                    <small>점</small>
                  </strong>
                </li>
              ))}
            </ol>
          </section>
          <section className="pb-guess-panel" aria-label="정답 맞히기">
            <h3>정답 맞히기</h3>
            <div
              ref={log}
              className="pb-guesses"
              role="log"
              aria-label="정답 제출 기록"
              aria-live="polite"
            >
              {game.messages.length === 0 && (
                <p className="pb-chat-empty">
                  {drawer
                    ? "친구들이 제출한 정답이 여기에 보여요."
                    : "떠오르는 정답을 입력해 보세요."}
                </p>
              )}
              {game.messages.map((m, i) => (
                <p key={i} className={m.correct ? "pb-correct" : ""}>
                  <strong>{label(m.playerId)}</strong>
                  <span>
                    {m.correct && <Check size={13} />}
                    {m.text}
                  </span>
                </p>
              ))}
            </div>
            <form
              className="pb-guess-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!canGuess || pending || !guess.trim()) return;
                try {
                  await client.guess(game.turnId, guess);
                  setGuess("");
                  input.current?.focus();
                } catch {
                  /* Shared error banner. */
                }
              }}
            >
              <label htmlFor="pb-guess">
                {!drawing
                  ? "이번 차례가 끝났어요"
                  : drawer
                    ? "출제자는 정답을 제출할 수 없어요"
                    : guessed
                      ? "정답을 맞혔어요!"
                      : "내가 생각한 정답"}
              </label>
              <div>
                <input
                  ref={input}
                  id="pb-guess"
                  value={guess}
                  maxLength={80}
                  disabled={!canGuess}
                  autoComplete="off"
                  placeholder="정답 입력"
                  onChange={(e) => setGuess(e.target.value)}
                />
                <button
                  className="primary-button"
                  aria-label="정답 제출"
                  disabled={!canGuess || pending || !guess.trim()}
                >
                  <Send size={17} />
                </button>
              </div>
            </form>
          </section>
          {finished &&
            (viewerId === room.hostId ? (
              <button
                className="primary-button"
                disabled={!connected || pending}
                onClick={() => void client.resetGame().catch(() => {})}
              >
                대기방으로 · 다시 하기
              </button>
            ) : (
              <p className="pb-draw-hint">
                방장이 다시 하기를 누르면 대기방으로 돌아가요.
              </p>
            ))}
        </aside>
      </div>
    </section>
  );
}
