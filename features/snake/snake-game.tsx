"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw, Trophy } from "lucide-react";
import { SnakeBoard } from "./snake-board";
import { useSnakeGame } from "./use-snake-game";
import "./snake-game.css";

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
  const { game, board, running, level, startOrResume, turn, onKeyDown, restart, togglePause } = useSnakeGame();

  return (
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
            <SnakeBoard game={game} />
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
              onClick={togglePause}
              aria-label={game.status === "paused" ? "게임 계속하기" : "게임 일시정지"}
            >
              {game.status === "paused" ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <button
              className="snake-iconButton"
              aria-label="처음부터 다시 시작"
              onClick={restart}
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
  );
}
