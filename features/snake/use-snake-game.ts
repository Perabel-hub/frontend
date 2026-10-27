"use client";

import { useEffect, useLayoutEffect, useReducer, useRef, type KeyboardEvent } from "react";
import { createGame, gameReducer, getGameSnapshot, serializeGameState, type GameState, type GameSettings, type Direction } from "./snake-engine";

declare global {
  interface Window {
    snakeEngine?: {
      getState: () => GameState & { schemaVersion: number };
      getStateJSON: () => string;
    };
  }
}

const keys: Record<string, Direction> = {
  ArrowUp: "up",
  w: "up",
  ㅈ: "up",
  ArrowRight: "right",
  d: "right",
  ㅇ: "right",
  ArrowDown: "down",
  s: "down",
  ㄴ: "down",
  ArrowLeft: "left",
  a: "left",
  ㅁ: "left",
};
export function useSnakeGame() {
  const [game, dispatch] = useReducer(gameReducer, undefined, () => createGame());
  const board = useRef<HTMLDivElement>(null);
  const running = game.status === "running";
  useLayoutEffect(() => {
    const api = {
      getState: () => getGameSnapshot(game),
      getStateJSON: () => serializeGameState(game),
    };
    window.snakeEngine = api;
    return () => {
      if (window.snakeEngine === api) delete window.snakeEngine;
    };
  }, [game]);

  useEffect(() => {
    if (!running) return;
    const startedAt = performance.now();
    const timer = window.setInterval(
      () =>
        dispatch({
          type: "tick",
          random: Math.random(),
          elapsedMs: performance.now() - startedAt,
        }),
      game.settings.tickMs,
    );
    return () => window.clearInterval(timer);
  }, [running, game.settings]);

  function configure(settings: GameSettings) {
    dispatch({ type: "configure", settings, random: Math.random() });
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.target instanceof HTMLElement && event.target.closest("input, select, textarea, [contenteditable]")) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key.toLowerCase() === "r") {
      event.preventDefault();
      if (!event.repeat) start();
      return;
    }
    if (event.target instanceof HTMLElement && event.target.closest("button")) return;
    const direction = keys[event.key] ?? keys[event.key.toLowerCase()];
    if (direction) {
      event.preventDefault();
      if (!event.repeat) dispatch({ type: "turn", direction });
    } else if (event.key === " " && event.target === board.current) {
      event.preventDefault();
      if (event.repeat) return;
      if (!running) start();
    }
  }

  function start() {
    dispatch({ type: "start", random: Math.random() });
    board.current?.focus({ preventScroll: true });
  }

  return { game, board, running, configure, start, onKeyDown };
}
