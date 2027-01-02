"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { graphics } from "@/features/perabel/games/table/graphics";
import { createStage, type LiveStage, type Stage, type TableScene } from "@/features/perabel/games/table/stage/stage";
import type { Live3D } from "@/features/perabel/games/table/table-view";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { About } from "@/features/perabel/games/table/stage/input";
import { tap } from "@/features/perabel/games/table/tap";

type Props<State> = Live3D & {
  /** Puts the game on the table. The table is built again whenever this function changes, so keep it with `useCallback`. */
  build: (stage: Stage) => TableScene<State>;
  /** Plain data; the scene only hears about real changes. */
  state: State;
  /** Whether the player may act now. */
  active: boolean;
  label: string;
  /** Tells a keyboard player how to play. */
  hint: string;
  /** Names a place and what stands on it for a screen reader. */
  describe: (at: number) => string;
  keyboard?: boolean;
  /** What lies on the table beside the game, instead of the panels of the page. */
  desk: Desk;
  onPick: (at: number) => void;
  /** Hears what the viewer wants to be told about; null once they have left it. */
  onAbout?: (about: About | null) => void;
  /** Played when `onLand` of the stage is called. */
  sound?: (audio: AudioContext, light: boolean) => void;
};

/** Holds the place of the table in the page and draws it behind the whole room. Load it with `next/dynamic`. */
export function Table3D<State>({ build, state, active, label, hint, describe, keyboard = true, desk, place, quality, arriving, sound = tap, onReady, onPick, onAbout, onUnavailable }: Props<State>) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [room, setRoom] = useState<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const around = useRef(place);
  const spoken = useRef<HTMLSpanElement>(null);
  const stage = useRef<LiveStage<State> | null>(null);
  const handlers = useRef({ onPick, onAbout, onUnavailable, describe, onReady, sound });
  useEffect(() => { handlers.current = { onPick, onAbout, onUnavailable, describe, onReady, sound }; });
  const page = slot?.closest("main");

  useEffect(() => {
    if (!slot || !canvas.current || !room) return;
    let audio: AudioContext | undefined;
    const unlock = () => {
      audio = new AudioContext();
      void audio.resume().catch(() => {});
    };
    try {
      stage.current = createStage(canvas.current, {
        slot, keyboard, room,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        place: around.current,
        graphics: graphics[quality],
        onReady: () => handlers.current.onReady(),
        onSpread: desk.spread,
        onPick: (at) => handlers.current.onPick(at),
        onAbout: (about) => handlers.current.onAbout?.(about),
        onPress: (button) => desk.press(button),
        onCursor: (at) => { if (spoken.current) spoken.current.textContent = handlers.current.describe(at); },
        onLand: (light) => { if (audio) handlers.current.sound(audio, light); },
      }, build);
    } catch {
      // Without WebGL the page says why there is no table.
      handlers.current.onUnavailable();
      return;
    }
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      stage.current?.dispose();
      stage.current = null;
      if (audio) void audio.close();
    };
  }, [slot, room, desk, build, keyboard, quality]);
  useEffect(() => {
    if (!room) return;
    const furnish = () => stage.current?.furnish(desk.get());
    furnish();
    desk.seat(() => stage.current?.resetView());
    desk.light((seat) => stage.current?.shine(seat));
    const stop = desk.subscribe(furnish);
    return () => { stop(); desk.seat(null); desk.light(null); };
  }, [desk, slot, room, page, build, keyboard, quality]);
  useEffect(() => {
    const home = (event: KeyboardEvent) => {
      if (event.key !== " " || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      const target = event.target as HTMLElement;
      // Typing keeps its spaces, and a button reached with the keyboard is still pressed with one.
      if (target.isContentEditable || target.closest("input, textarea, select, dialog") || (target.closest("button, a, summary, [role=button]") && target.matches(":focus-visible"))) return;
      event.preventDefault();
      if (target.closest("button, canvas")) target.blur();
      desk.resetView();
    };
    addEventListener("keydown", home);
    return () => removeEventListener("keydown", home);
  }, [desk]);

  // The room renders often; the table only hears about real changes.
  const snapshot = JSON.stringify(state);
  useEffect(() => {
    stage.current?.update(JSON.parse(snapshot) as State);
  }, [snapshot, slot, room, page, desk, build, keyboard, quality]);

  useEffect(() => {
    if (arriving) stage.current?.arrive();
  }, [arriving]);
  useEffect(() => {
    if (around.current === place) return;
    around.current = place;
    stage.current?.move(place);
  }, [place]);

  return (
    <div ref={setSlot} className="table-slot">
      {page && createPortal(
        <div className="table-scene">
          {/* Another level needs a canvas that was set up for it. */}
          <canvas key={quality} ref={canvas} tabIndex={keyboard ? 0 : -1} role="application" data-can-place={active}
            aria-label={keyboard ? `${label}. ${hint}` : label} />
          <div ref={setRoom} className="table-room" />
          <span ref={spoken} className="sr-only" role="status" />
        </div>, page)}
    </div>
  );
}
