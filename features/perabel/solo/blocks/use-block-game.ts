import { useCallback, useEffect, useRef, useState } from "react";
import { actions, createRepeater } from "@/features/perabel/solo/blocks/block-controls";
import { useControls } from "@/features/perabel/solo/blocks/use-controls";
import { beginRanked, finishRanked, type Placed } from "@/features/perabel/solo/blocks/block-ranks";
import { createRecord } from "@/features/perabel/solo/blocks/block-record";
import { createSound } from "@/features/perabel/solo/blocks/block-sound";
import { createMusic } from "@/features/perabel/solo/blocks/block-music";
import { advanceClock, modes, type Mode, fall, fallDelay, isGrounded, isWon, landing, pieceCells, COLUMNS, levelOf, MOST_TURNS, newGame, play, spinOf, type BlockAction, type BlockState, type Piece, type Spin } from "@/features/perabel/solo/blocks/block-engine";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";

const deal = (mode: Mode = "marathon") => newGame(crypto.getRandomValues(new Uint32Array(1))[0], mode);
const ending = (state: BlockState) => (isWon(state) ? "won" : "over");
/** The last seconds of a game against the clock are heard. */
const LAST = 5;
const secondsLeft = ({ mode, elapsed }: BlockState) => Math.ceil(modes[mode].limit - elapsed);
const busyElsewhere = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest("dialog, input, textarea, select, [contenteditable]");
export type Impact = {
  end: Piece; distance: number; cleared: number[]; hard: boolean; spin: Spin | null; chained: boolean; combo: number; perfect: boolean;
  /** Nothing in a race, where points do not count. */
  points: number;
  /** What lay in every full row, from the left. */
  rows: { row: number; cells: number[] }[];
};

/** Hears which keys go down and up, for the stick and the buttons of the 3D cabinet. */
export type Watcher = (action: BlockAction, down: boolean) => void;

export function useBlockGame(/** Whoever is signed in plays for a rank. */ member: boolean) {
  const settings = useControls();
  const { controls } = settings;
  const [state, setState] = useState(() => newGame(1));
  // A frame can contain several moves before React paints the next board.
  const game = useRef(state);
  const [round, setRound] = useState(0);
  const started = useRef(0);
  const [impact, setImpact] = useState<Impact | null>(null);
  const watcher = useRef<Watcher | null>(null);
  const watch = useCallback((next: Watcher | null) => { watcher.current = next; }, []);
  /** Every place has sounds of its own. */
  const place = useRef<Theme>("arcade");
  const [around, setAround] = useState<Theme>("arcade");
  const setPlace = useCallback((next: Theme) => { place.current = next; setAround(next); }, []);
  const watched = useRef(new Map<string, BlockAction>());
  const [music] = useState(createMusic);
  const [sound] = useState(createSound);
  const [input] = useState(createRepeater);
  const [countdown, setCountdown] = useState(0);
  const [paused, setPaused] = useState(false);
  /** The server is asked for the blocks of this game, and what the last one was worth there. */
  const [dealing, setDealing] = useState(false), [placed, setPlaced] = useState<Placed | null>(null);
  const [record] = useState(createRecord), ranked = useRef<{ game: string | null }>({ game: null });
  const running = round > 0 && !countdown && !paused && !state.over;

  useEffect(() => {
    if (!countdown) return;
    const timer = setTimeout(() => {
      // After a rest the clock goes on from where it stood.
      if (countdown === 1) started.current = performance.now() - game.current.elapsed * 1000;
      setCountdown(countdown - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, round]);
  useEffect(() => { if (round && !paused && !game.current.over) sound.play(countdown ? "count" : "go", controls.volume, { theme: place.current }); }, [countdown, round, paused, sound, controls.volume]);
  // The place itself is only heard while the game runs and the page is seen.
  useEffect(() => {
    const hear = () => sound.surround(running && !document.hidden ? around : null, controls.ambience);
    hear();
    document.addEventListener("visibilitychange", hear);
    return () => { document.removeEventListener("visibilitychange", hear); sound.surround(null, 0); };
  }, [running, around, sound, controls.ambience]);
  useEffect(() => {
    if (!round || paused || state.over) { music.pause(); return; }
    const change = () => { if (document.hidden) music.pause(); else music.play(around, controls.music); };
    change();
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, [music, controls.music, paused, round, state.over, around]);
  useEffect(() => () => music.dispose(), [music]);
  const level = levelOf(state), grounded = isGrounded(state);

  useEffect(() => {
    if (round) return;
    const frame = requestAnimationFrame(() => { setState(game.current = deal()); });
    return () => cancelAnimationFrame(frame);
  }, [round]);
  useEffect(() => () => sound.dispose(), [sound]);

  const start = useCallback((mode: Mode) => {
    sound.unlock(controls.volume || controls.ambience);
    music.play(place.current, controls.music, true);
    input.reset();
    setPaused(false);
    setCountdown(3);
    setState(game.current = deal(mode));
    setImpact(null);
    setRound(value => value + 1);
    setPlaced(null);
    setDealing(member);
    record.clear();
    const own = ranked.current = { game: null as string | null };
    if (member) void beginRanked(mode).then(given => {
      if (ranked.current !== own) return;
      setDealing(false);
      if (!given || !record.empty || game.current.elapsed) return;
      own.game = given.game;
      setState(game.current = newGame(given.seed, mode));
    });
  }, [controls.volume, controls.music, controls.ambience, input, sound, music, member, record]);
  // What counts is what the server makes of the moves.
  useEffect(() => {
    const own = ranked.current, { game: id } = own;
    if (!state.over || !id) return;
    own.game = null;
    void finishRanked(id, record.end(state.elapsed)).then(result => { if (ranked.current === own && result?.rank) setPlaced(result); });
  }, [state.over, state.elapsed, record]);

  /** Gives the game up and goes back to the beginning, as if nothing had been played yet. */
  const leave = useCallback(() => {
    input.reset();
    setCountdown(0);
    setPaused(false);
    setImpact(null);
    setPlaced(null);
    setDealing(false);
    ranked.current = { game: null };
    setState(game.current = deal());
    setRound(0);
  }, [input]);

  const syncClock = useCallback(() => {
    const before = game.current;
    const next = advanceClock(before, Math.floor((performance.now() - started.current) / 10) / 100);
    if (next !== before) {
      setState(game.current = next);
      if (next.over) sound.play(ending(next), controls.volume, { theme: place.current });
      else if (modes[next.mode].limit && secondsLeft(next) <= LAST && secondsLeft(next) < secondsLeft(before)) sound.play("count", controls.volume, { theme: place.current });
    }
    return next;
  }, [sound, controls.volume]);
  /** Lets the game rest, and goes on with it after a countdown. */
  const pause = useCallback(() => {
    if (!round || paused || game.current.over) return;
    if (running) syncClock();
    setCountdown(0);
    setPaused(true);
  }, [round, paused, running, syncClock]);
  const resume = useCallback(() => {
    sound.unlock(controls.volume || controls.ambience);
    music.play(place.current, controls.music);
    setPaused(false);
    setCountdown(3);
  }, [sound, controls.volume, controls.music, controls.ambience, music]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || event.defaultPrevented || busyElsewhere(event.target) || document.querySelector(".round-panel")) return;
      // The menu that is open then hears the key itself.
      pause();
    };
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [pause]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(syncClock, 100);
    return () => clearInterval(timer);
  }, [running, syncClock]);

  const move = useCallback((action: BlockAction | "gravity", count = 1) => {
    const before = syncClock();
    let next = before, done = 0;
    for (; done < count; done++) {
      const moved = action === "gravity" ? fall(next) : play(next, action);
      if (moved === next) break;
      next = moved;
    }
    if (next === before) return;
    record.add(action, done, before.elapsed);
    game.current = next;
    setState(next);
    if (next.landed !== before.landed) {
      const end = landing(before);
      const cells = pieceCells(end), rows = next.cleared.map(row => ({ row, cells: before.board.slice(row * COLUMNS, (row + 1) * COLUMNS).map((cell, column) => (cells.some(([x, y]) => x === column && y === row) ? end.kind : cell)) }));
      const column = cells.reduce((sum, [x]) => sum + x / cells.length, 0), at = { cleared: next.cleared.length, theme: place.current, column, distance: end.y - before.piece.y };
      setImpact({ end, rows, distance: end.y - before.piece.y, cleared: next.cleared, points: modes[next.mode].target ? 0 : next.score - before.score, hard: action === "drop", spin: next.spin, chained: next.chained, combo: next.combo, perfect: next.perfect });
      sound.play(action === "drop" ? "drop" : "land", controls.volume, { ...at, combo: next.combo });
      if (next.perfect) sound.play("perfect", controls.volume, at);
      else if (next.combo > 1) sound.play("combo", controls.volume, { ...at, combo: next.combo });
      if (next.spin) sound.play("spin", controls.volume, at);
      if (!next.over) {
        if (levelOf(next) > levelOf(before)) sound.play("level", controls.volume, at);
        if (next.risen) sound.play("rise", controls.volume, at);
        else if (!next.cleared.length && next.board.slice(0, 5 * COLUMNS).some(Boolean)) sound.play("danger", controls.volume, at);
      }
    } else if (next.twist && next.piece.turn !== before.piece.turn && spinOf(next)) sound.play("twist", controls.volume, { theme: place.current, column: next.piece.x + 1 });
    else if (action !== "gravity") sound.play(action, controls.volume, { theme: place.current, column: next.piece.x + 1 });
    if (next.over) sound.play(ending(next), controls.volume, { theme: place.current });
  }, [controls, sound, syncClock, record]);

  // A turn gives a block on the ground more time, so that it can be spun into a gap. Moves to the side do not.
  const turns = Math.min(state.turns, MOST_TURNS);
  useEffect(() => {
    if (!running) return;
    const delay = fallDelay(level);
    const timer = setTimeout(() => {
      move(!grounded && input.dropping ? "down" : "gravity");
    }, grounded ? Math.max(450, delay) : delay);
    return () => clearTimeout(timer);
  }, [round, running, level, grounded, state.piece.y, turns, state.landed, state.held, move, input]);

  const press = useCallback((id: string, action: BlockAction) => {
    if (!running) return;
    sound.unlock(controls.volume);
    input.press(id, action, performance.now(), controls, move);
    watched.current.set(id, action);
    watcher.current?.(action, true);
  }, [running, controls, input, sound, move]);
  const release = useCallback((id: string) => {
    input.release(id, performance.now(), controls, move);
    const action = watched.current.get(id);
    if (!action) return;
    watched.current.delete(id);
    watcher.current?.(action, false);
  }, [controls, input, move]);

  useEffect(() => {
    if (!round || countdown) return;
    function keyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || busyElsewhere(event.target)) return;
      if (event.code === controls.keys.restart) {
        event.preventDefault();
        if (!event.repeat) start(game.current.mode);
        return;
      }
      const action = actions.find(name => controls.keys[name] === event.code);
      if (!running || !action || action === "restart") return;
      event.preventDefault();
      if (!event.repeat) press(event.code, action);
    }
    const keyUp = (event: KeyboardEvent) => release(event.code);
    const reset = () => {
      input.reset();
      // The key may come up while the page cannot hear it.
      watched.current.forEach(action => watcher.current?.(action, false));
      watched.current.clear();
    };
    const focus = (event: FocusEvent) => { if (busyElsewhere(event.target)) reset(); };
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
    window.addEventListener("blur", reset);
    document.addEventListener("visibilitychange", reset);
    return () => {
      cancelAnimationFrame(frame);
      input.reset();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      document.removeEventListener("focusin", focus);
      window.removeEventListener("blur", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [round, countdown, start, running, move, input, controls, press, release]);

  return { state, round, ready: !round, dealing, placed, countdown, running, paused, impact, settings, start, pause, resume, leave, press, release, sound, watch, setPlace };
}
