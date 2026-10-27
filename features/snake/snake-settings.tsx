"use client";

import { useState } from "react";
import { serializeGameState, type GameSettings, type GameState } from "./snake-engine";

export function SnakeSettings({ game, onApply }: { game: GameState; onApply: (settings: GameSettings) => void }) {
  const [draft, setDraft] = useState(game.settings);
  const snapshot = serializeGameState(game);

  return (
    <aside className="snake-settings" id="snake-settings" aria-label="고급설정">
      <h2>고급설정</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onApply(draft);
        }}
      >
        <label>
          보드 크기
          <output>
            {draft.boardSize} × {draft.boardSize}
          </output>
          <input type="range" min="8" max="40" value={draft.boardSize} onChange={(event) => setDraft({ ...draft, boardSize: Number(event.target.value) })} />
        </label>
        <label>
          이동 간격 <output>{draft.tickMs}ms</output>
          <input type="range" min="50" max="500" step="10" value={draft.tickMs} onChange={(event) => setDraft({ ...draft, tickMs: Number(event.target.value) })} />
          <small>값이 작을수록 빠르게 움직여요.</small>
        </label>
        <label>
          음식 개수 <output>{draft.foodCount}개</output>
          <input type="range" min="1" max="20" value={draft.foodCount} onChange={(event) => setDraft({ ...draft, foodCount: Number(event.target.value) })} />
        </label>
        <button className="primary-button" type="submit">
          설정 적용 · 초기화
        </button>
      </form>
      <div className="snake-export">
        <h3>Game State</h3>
        <textarea aria-label="game state JSON" value={snapshot} readOnly rows={8} />
      </div>
    </aside>
  );
}
