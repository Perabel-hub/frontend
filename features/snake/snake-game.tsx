"use client";

import { useState } from "react";
import { SnakeSettings } from "./snake-settings";
import { ArrowRight, Play, RotateCcw, Trophy } from "lucide-react";
import { SnakeBoard } from "./snake-board";
import { useSnakeGame } from "./use-snake-game";
import "./snake-game.css";

const messages = {
  ready: ["한 칸씩, 더 멀리.", "먹이를 모으고 나만의 기록을 만들어 보세요."],
  over: ["다시 도전해 볼까요?", "벽이나 몸에 부딪혔어요. 다음 기록에 도전하세요."],
  won: ["완벽한 플레이!", "모든 칸을 채웠어요. 정말 멋진 기록이에요."],
};

export function SnakeGame() {
  const { game, board, running, configure, start, onKeyDown } = useSnakeGame();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const seconds = Math.floor(game.elapsedMs / 1000);
  const playTime = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <main className={`snake-main${settingsOpen ? " snake-main--settings" : ""}`} onKeyDown={onKeyDown}>
      <div className="snake-heading">
        <span className="eyebrow">PERABEL PLAY / 01</span>
        <h1>
          Snake<span>.</span>
        </h1>
        <p>생각은 잠시 내려놓고, 한 칸씩 앞으로.</p>
      </div>
      <div className="snake-layout">
        <div className="snake-playArea">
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
              <div className="snake-time">
                <span>플레이 시간</span>
                <strong>{playTime}</strong>
              </div>
            </div>
            <div ref={board} tabIndex={0} className="snake-board" role="group" aria-label="스네이크 게임판" aria-describedby="snake-controls">
              <SnakeBoard game={game} />
              {game.status !== "running" && (
                <div className="snake-overlay">
                  <span className="snake-overlayIcon" aria-hidden="true">
                    {game.status === "won" ? <Trophy size={25} /> : <Play size={25} />}
                  </span>
                  <h2>{messages[game.status][0]}</h2>
                  <p>{messages[game.status][1]}</p>
                  {(game.status === "over" || game.status === "won") && <strong className="snake-finalScore">{game.score}점</strong>}
                  <button className="primary-button" onClick={start}>
                    {game.status === "ready" ? "게임 시작" : "다시 도전"}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
            <div className="snake-toolbar">
              <span className="snake-status" role="status">
                {running
                  ? "먹이를 향해 가보세요"
                  : game.status === "ready"
                    ? "준비되셨나요?"
                    : game.status === "won"
                      ? "모든 칸을 채웠어요!"
                      : `게임 종료 · ${game.score}점`}
              </span>
              <button
                className="snake-iconButton"
                aria-label="처음부터 다시 시작"
                onClick={start}
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </section>
          <p id="snake-controls" className="snake-controls">
            방향키 또는 <kbd>W A S D</kbd>로 이동 · <kbd>Space</kbd>로 시작<br />
            <kbd>R</kbd> 또는 ↻ 버튼으로 처음부터 다시 시작
          </p>
          <button className="snake-settingsToggle" aria-expanded={settingsOpen} aria-controls="snake-settings" onClick={() => setSettingsOpen(!settingsOpen)}>
            {settingsOpen ? "고급설정 닫기" : "고급설정"}
          </button>
        </div>
        {settingsOpen && <SnakeSettings game={game} onApply={configure} />}
      </div>
    </main>
  );
}
