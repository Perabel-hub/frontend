"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Send, Trash2, Trophy } from "lucide-react";
import { DrawingSettingsDialog } from "./drawing-settings";
import { defaultDrawingSettings } from "../../shared/types";
import { DrawingBoard } from "./drawing-board";
import { useGameClient } from "../../shared/room-provider";
import type { DrawingGame as Game, GameRoom } from "../../shared/types";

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
  const [word, setWord] = useState("");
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
  const canGuess =
    connected &&
    room.players.includes(viewerId) &&
    drawing &&
    !drawer &&
    !guessed;
  const label = (id: string) =>
    id === viewerId ? "나" : `플레이어 ${game.order.indexOf(id) + 1}`;
  const settings = room.drawingSettings ?? defaultDrawingSettings;
  const choosing = game.phase === "choosing";
  const players = [...new Set(game.order)];
  const round = Math.floor(game.turn / players.length) + 1;
  const duration = choosing
    ? settings.wordSeconds
    : drawing
      ? settings.drawSeconds
      : 5;
  const seconds = now
    ? Math.min(duration, Math.max(0, Math.ceil((game.endsAt - now) / 1000)))
    : duration;
  const ranking = [...players].sort((a, b) => game.scores[b] - game.scores[a]);
  const bestScore = game.scores[ranking[0]];
  const winners = ranking
    .filter((id) => game.scores[id] === bestScore)
    .map(label)
    .join(", ");
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [game.messages]);

  return (
    <section className="pb-drawing-game" aria-label="그림 맞히기 게임">
      <div className="pb-play-layout">
        <div className="pb-board-panel">
          <div className="pb-canvas-toolbar">
            <span className="pb-round-badge">
              {Math.min(round, settings.rounds)} / {settings.rounds} 라운드
            </span>
            <strong className="pb-compact-word">
              {finished
                ? "게임 종료"
                : choosing
                  ? "제시어 입력"
                  : game.word || "???"}
            </strong>
            {!finished && (
              <div
                className={`pb-compact-timer ${seconds <= 10 ? "pb-timer-urgent" : ""}`}
                role="timer"
                aria-label="남은 시간"
              >
                {seconds}
                <small>초</small>
              </div>
            )}
            <DrawingSettingsDialog room={room} />
          </div>
          <div
            className={`pb-draw-tools ${drawer && drawing ? "" : "pb-tools-hidden"}`}
          >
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
            ) : null}
          </div>
          <div className="pb-canvas-stage">
            <DrawingBoard
              key={game.turnId}
              game={game}
              enabled={canDraw}
              color={color}
              tool={tool}
              width={width}
              client={client}
            />
            {choosing && (
              <div className="pb-word-overlay">
                {drawer ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!connected || pending || !word.trim()) return;
                      try {
                        await client.chooseWord(game.turnId, word);
                      } catch {
                        /* Shared error banner. */
                      }
                    }}
                  >
                    <label htmlFor="pb-word-input">무엇을 그릴까요?</label>
                    <div>
                      <input
                        id="pb-word-input"
                        value={word}
                        onChange={(e) => setWord(e.target.value)}
                        maxLength={30}
                        required
                        autoComplete="off"
                        disabled={!connected || pending}
                        placeholder="제시어 직접 입력"
                      />
                      <button
                        className="primary-button"
                        disabled={!connected || pending || !word.trim()}
                      >
                        그리기 시작
                      </button>
                    </div>
                  </form>
                ) : (
                  <p role="status">출제자가 제시어를 입력 중입니다.</p>
                )}
              </div>
            )}
          </div>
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
                  className={`${game.guessed.includes(id) ? "pb-score-correct" : ""} ${id === game.drawerId && !finished ? "pb-score-drawer" : ""}`}
                  style={
                    {
                      "--player-color": `hsl(${(players.indexOf(id) * 137.508) % 360} 60% 45%)`,
                    } as import("react").CSSProperties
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
                        : id === game.drawerId && !finished
                          ? choosing
                            ? "제시어 입력 중"
                            : "그리는 중"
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
              <label className="pb-sr-only" htmlFor="pb-guess">
                정답 입력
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
          {finished && (
            <p className="pb-final-result" role="status">
              최고 점수 {bestScore}점 · {winners}
              <br />
              {game.result}
            </p>
          )}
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
