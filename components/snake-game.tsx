"use client";

import { useEffect, useReducer, useRef, type KeyboardEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw, Trophy } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { BOARD_SIZE, createGame, gameReducer, type Direction } from "@/lib/snake";
import "./snake-game.css";

const keys: Record<string, Direction> = {
  ArrowUp: "up",
  w: "up",
  ArrowRight: "right",
  d: "right",
  ArrowDown: "down",
  s: "down",
  ArrowLeft: "left",
  a: "left",
};
const directions = [
  { direction: "up", label: "위로", Icon: ArrowUp },
  { direction: "left", label: "왼쪽으로", Icon: ArrowLeft },
  { direction: "down", label: "아래로", Icon: ArrowDown },
  { direction: "right", label: "오른쪽으로", Icon: ArrowRight },
] as const;
const messages = {
  ready: ["한 칸씩, 더 멀리.", "먹이를 모으고 나만의 기록을 만들어 보세요."],
  paused: ["잠깐 쉬어가요.", "준비되면 이어서 플레이하세요."],
  over: ["다시 도전해 볼까요?", "벽이나 몸에 부딪혔어요. 다음 기록에 도전하세요."],
  won: ["완벽한 플레이!", "모든 칸을 채웠어요. 정말 멋진 기록이에요."],
};

export function SnakeGame() {
  const [game, dispatch] = useReducer(gameReducer, undefined, () => createGame());
  const board = useRef<HTMLDivElement>(null);
  const running = game.status === "running";
  const interval = Math.max(85, 180 - Math.floor(game.score / 30) * 10);
  const level = Math.floor((180 - interval) / 10) + 1;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => dispatch({ type: "tick", random: Math.random() }), interval);
    return () => window.clearInterval(timer);
  }, [running, interval]);

  useEffect(() => {
    const pause = () => dispatch({ type: "pause" });
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  function startOrResume() {
    dispatch({ type: game.status === "paused" ? "resume" : "start" });
    board.current?.focus({ preventScroll: true });
  }

  function turn(direction: Direction) {
    dispatch({ type: "turn", direction });
    board.current?.focus({ preventScroll: true });
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = keys[event.key] ?? keys[event.key.toLowerCase()];
    if (direction) {
      event.preventDefault();
      if (!event.repeat) dispatch({ type: "turn", direction });
    } else if (event.key === " " && event.target === board.current) {
      event.preventDefault();
      if (event.repeat) return;
      if (running) dispatch({ type: "pause" });
      else startOrResume();
    }
  }

  const head = game.snake[0];
  const angle = { right: 0, down: 90, left: 180, up: 270 }[game.direction];

  return (
    <div className="snake-page">
      <SiteHeader />
      <main className="snake-main" onKeyDown={onKeyDown}>
        <div className="snake-heading">
          <span className="eyebrow">PERABEL PLAY / 01</span>
          <h1>
            Snake<span>.</span>
          </h1>
          <p>생각은 잠시 내려놓고, 한 칸씩 앞으로.</p>
        </div>
        <div className="snake-layout">
          <section className="snake-gameCard" aria-label="스네이크 게임">
            <div className="snake-scoreboard">
              <div>
                <span>현재 점수</span>
                <strong>{String(game.score).padStart(3, "0")}</strong>
              </div>
              <div>
                <span>
                  <Trophy size={13} aria-hidden="true" /> 이번 방문 최고
                </span>
                <strong>{String(game.best).padStart(3, "0")}</strong>
              </div>
              <span className="snake-level">LEVEL {level}</span>
            </div>
            <div ref={board} tabIndex={0} className="snake-board" role="group" aria-label="스네이크 게임판" aria-describedby="snake-controls">
              <svg viewBox={`0 0 ${BOARD_SIZE * 20} ${BOARD_SIZE * 20}`} role="img" aria-label={`뱀 길이 ${game.snake.length}, 점수 ${game.score}`}>
                <defs>
                  <pattern id="snake-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#d5dfe4" strokeWidth="0.7" />
                  </pattern>
                </defs>
                <rect width="400" height="400" fill="url(#snake-grid)" />
                {game.food && (
                  <g transform={`translate(${game.food.x * 20 + 10} ${game.food.y * 20 + 10})`}>
                    <circle r="6.5" fill="#ec8861" />
                    <path d="M 0 -6 Q 0 -12 5 -10" fill="none" stroke="#5f8f79" strokeWidth="2" strokeLinecap="round" />
                  </g>
                )}
                {game.snake.map((point, index) => (
                  <rect
                    key={`${point.x}-${point.y}`}
                    x={point.x * 20 + 1}
                    y={point.y * 20 + 1}
                    width="18"
                    height="18"
                    rx="5"
                    fill={index === 0 ? "#3659c6" : "#4b70e2"}
                    opacity={index === 0 ? 1 : Math.max(0.5, 1 - index * 0.008)}
                  />
                ))}
                <g transform={`translate(${head.x * 20 + 10} ${head.y * 20 + 10}) rotate(${angle})`} fill="white">
                  <circle cx="4" cy="-4" r="2" />
                  <circle cx="4" cy="4" r="2" />
                </g>
              </svg>
              {game.status !== "running" && (
                <div className="snake-overlay">
                  <span className="snake-overlayIcon" aria-hidden="true">
                    {game.status === "paused" ? <Pause size={25} /> : game.status === "won" ? <Trophy size={25} /> : <Play size={25} />}
                  </span>
                  <h2>{messages[game.status][0]}</h2>
                  <p>{messages[game.status][1]}</p>
                  {(game.status === "over" || game.status === "won") && <strong className="snake-finalScore">{game.score}점</strong>}
                  <button className="primary-button" onClick={startOrResume}>
                    {game.status === "paused" ? "계속하기" : game.status === "ready" ? "게임 시작" : "다시 도전"}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
            <div className="snake-toolbar">
              <span className="snake-status" role="status">
                {running
                  ? "먹이를 향해 가보세요"
                  : game.status === "paused"
                    ? "일시정지 중"
                    : game.status === "ready"
                      ? "준비되셨나요?"
                      : game.status === "won"
                        ? "모든 칸을 채웠어요!"
                        : `게임 종료 · ${game.score}점`}
              </span>
              <button
                className="snake-iconButton"
                disabled={game.status !== "running" && game.status !== "paused"}
                onClick={() => (running ? dispatch({ type: "pause" }) : startOrResume())}
                aria-label={game.status === "paused" ? "게임 계속하기" : "게임 일시정지"}
              >
                {game.status === "paused" ? <Play size={18} /> : <Pause size={18} />}
              </button>
              <button
                className="snake-iconButton"
                aria-label="처음부터 다시 시작"
                onClick={() => {
                  dispatch({ type: "start" });
                  board.current?.focus({ preventScroll: true });
                }}
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </section>
          <aside className="snake-side">
            <div className="snake-instructions">
              <span className="eyebrow">HOW TO PLAY</span>
              <h2>
                작은 움직임,
                <br />더 긴 도전.
              </h2>
              <ol>
                <li>
                  <span>01</span>
                  <p>
                    주황색 먹이를 먹으면
                    <br />
                    <strong>10점</strong>과 몸 한 칸을 얻어요.
                  </p>
                </li>
                <li>
                  <span>02</span>
                  <p>
                    벽과 내 몸을 피해 움직이세요.
                    <br />
                    반대 방향으로 바로 갈 수 없어요.
                  </p>
                </li>
                <li>
                  <span>03</span>
                  <p>
                    점수가 높아질수록 빨라져요.
                    <br />
                    잠깐 쉬고 싶다면 일시정지!
                  </p>
                </li>
              </ol>
              <p id="snake-controls" className="snake-keyHint">
                방향키 또는 <kbd>W A S D</kbd>로 이동
                <br />
                <kbd>Space</kbd>로 시작 · 일시정지
              </p>
            </div>
            <div className="snake-controller">
              <span>터치로도 가볍게</span>
              <div className="snake-dpad">
                {directions.map(({ direction, label, Icon }) => (
                  <button key={direction} className={`snake-direction snake-${direction}`} aria-label={label} disabled={!running} onClick={() => turn(direction)}>
                    <Icon size={22} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
            <p className="snake-note">
              다른 창으로 이동하면 자동으로 멈춰요.
              <br />
              로그인 없이 바로 플레이할 수 있어요.
            </p>
          </aside>
        </div>
      </main>
      <footer className="snake-footer">A LITTLE BREAK. A NEW POSSIBILITY.</footer>
    </div>
  );
}
