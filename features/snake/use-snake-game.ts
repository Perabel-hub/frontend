"use client";

import { useEffect, useReducer, useRef, type KeyboardEvent } from "react";
import { createGame, gameReducer, type Direction } from "./snake-engine";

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
export function useSnakeGame() {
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

  function restart() {
    dispatch({ type: "start" });
    board.current?.focus({ preventScroll: true });
  }

  function togglePause() {
    if (running) dispatch({ type: "pause" });
    else startOrResume();
  }

  return { game, board, running, level, startOrResume, turn, onKeyDown, restart, togglePause };
}
