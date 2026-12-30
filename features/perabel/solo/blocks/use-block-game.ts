import { useCallback, useEffect, useRef, useState } from "react";
import { actions, createRepeater } from "@/features/perabel/solo/blocks/block-controls";
import { useControls } from "@/features/perabel/solo/blocks/block-settings";
import { createSound } from "@/features/perabel/solo/blocks/block-sound";
import { fall, fallDelay, isGrounded, landing, levelOf, newGame, play, type BlockAction, type Piece } from "@/features/perabel/solo/blocks/block-engine";

const deal = () => newGame(crypto.getRandomValues(new Uint32Array(1))[0]);
const busyElsewhere = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("dialog, input, textarea, select, [contenteditable]");
export type Impact = { end: Piece; distance: number; cleared: number[]; points: number; hard: boolean };

export function useBlockGame() {
  const controls = useControls();
  const [state, setState] = useState(() => newGame(1));
  // A frame can contain several moves before React paints the next board.
  const game = useRef(state);
  const [phase, setPhase] = useState<"ready" | "playing" | "paused">("ready");
  const [impact, setImpact] = useState<Impact | null>(null);
  const [sound] = useState(createSound);
  const [input] = useState(createRepeater);
  const running = phase === "playing" && !state.over;
  const level = levelOf(state), grounded = isGrounded(state);

  useEffect(() => {
    if (phase !== "ready") return;
    const frame = requestAnimationFrame(() => { setState(game.current = deal()); });
    return () => cancelAnimationFrame(frame);
  }, [phase]);
  useEffect(() => () => sound.dispose(), [sound]);

  function start() {
    sound.unlock(controls.volume);
    input.reset();
    if (phase !== "ready") setState(game.current = deal());
    setImpact(null);
    setPhase("playing");
  }
  const move = useCallback((action: BlockAction | "gravity", count = 1) => {
    const before = game.current;
    let next = before;
    for (let i = 0; i < count; i++) {
      const moved = action === "gravity" ? fall(next) : play(next, action);
      if (moved === next) break;
      next = moved;
    }
    if (next === before) return;
    game.current = next;
    setState(next);
    if (next.landed !== before.landed) {
      const end = landing(before);
      setImpact({ end, distance: end.y - before.piece.y, cleared: next.cleared, points: next.score - before.score, hard: action === "drop" });
      sound.play(action === "drop" ? "drop" : "land", controls.volume, next.cleared.length);
    } else if (action !== "gravity") sound.play(action, controls.volume);
    if (next.over) sound.play("over", controls.volume);
  }, [controls, sound]);

  // Lateral moves do not extend the lock delay.
  useEffect(() => {
    if (!running) return;
    const delay = fallDelay(level);
    const timer = setTimeout(() => {
      move(!grounded && input.dropping ? "down" : "gravity");
    }, grounded ? Math.max(450, delay) : delay);
    return () => clearTimeout(timer);
  }, [running, level, grounded, state.piece.y, state.landed, state.held, move, input]);

  const press = useCallback((id: string, action: BlockAction) => {
    if (!running) return;
    sound.unlock(controls.volume);
    input.press(id, action, performance.now(), controls, move);
  }, [running, controls, input, sound, move]);
  const release = useCallback((id: string) => {
    input.release(id, performance.now(), controls, move);
  }, [controls, input, move]);

  useEffect(() => {
    if (phase === "ready" || state.over) return;
    function keyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || busyElsewhere(event.target)) return;
      if (event.code === "KeyP" || event.code === "Escape") {
        if (!event.repeat) setPhase(running ? "paused" : "playing");
        return;
      }
      const action = actions.find(name => controls.keys[name] === event.code);
      if (!running || !action) return;
      event.preventDefault();
      if (!event.repeat) press(event.code, action);
    }
    const keyUp = (event: KeyboardEvent) => release(event.code);
    const pause = () => { if (running) setPhase("paused"); };
    const hidden = () => { if (document.hidden) pause(); };
    const focus = (event: FocusEvent) => { if (busyElsewhere(event.target)) pause(); };
    let frame = 0;
    const tick = (now: number) => {
      // Faster natural gravity already advances and scores soft drops.
      input.tick(now, controls, move, fallDelay(levelOf(game.current)) > 1000 / controls.speed);
      frame = requestAnimationFrame(tick);
    };
    if (running) frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    document.addEventListener("focusin", focus);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      cancelAnimationFrame(frame);
      input.reset();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      document.removeEventListener("focusin", focus);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [phase, running, state.over, move, input, controls, press, release]);

  return { state, phase, setPhase, running, impact, controls, start, press, release, sound };
}
