"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { graphics } from "@/features/perabel/games/table/graphics";
import { createStage, type LiveStage, type Stage, type TableScene } from "@/features/perabel/games/table/stage/stage";
import type { Live3D } from "@/features/perabel/games/table/table-view";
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
  onPick: (at: number) => void;
  /** Played when `onLand` of the stage is called. */
  sound?: (audio: AudioContext, light: boolean) => void;
};

/** Lies over the flat table in the page and draws the 3D one behind the whole room. Load it with `next/dynamic`. */
export function Table3D<State>({ build, state, active, label, hint, describe, keyboard = true, place, quality, open, raised, sound = tap, onRise, onSettled, onPick, onUnavailable }: Props<State>) {
  const t = useTranslation();
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const risen = useRef(raised ? 1 : 0);
  const around = useRef(place);
  const spoken = useRef<HTMLSpanElement>(null);
  const stage = useRef<LiveStage<State> | null>(null);
  const handlers = useRef({ onPick, onUnavailable, describe, onRise, onSettled, sound });
  useEffect(() => { handlers.current = { onPick, onUnavailable, describe, onRise, onSettled, sound }; });
  const page = slot?.closest("main");

  useEffect(() => {
    if (!slot || !canvas.current) return;
    let audio: AudioContext | undefined;
    const unlock = () => {
      audio = new AudioContext();
      void audio.resume().catch(() => {});
    };
    try {
      stage.current = createStage(canvas.current, {
        slot, keyboard,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        place: around.current,
        graphics: graphics[quality],
        rise: risen.current,
        onRise: (progress) => {
          risen.current = progress;
          const shown = Math.min(1, progress / 0.18);
          if (layer.current) {
            layer.current.style.opacity = String(shown);
            layer.current.toggleAttribute("data-shown", shown > 0.6);
          }
          handlers.current.onRise(progress);
        },
        onSettled: (standing) => handlers.current.onSettled(standing),
        onPick: (at) => handlers.current.onPick(at),
        onCursor: (at) => { if (spoken.current) spoken.current.textContent = handlers.current.describe(at); },
        onLand: (light) => { if (audio) handlers.current.sound(audio, light); },
      }, build);
    } catch {
      // Without WebGL the flat table stays playable.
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
  }, [slot, build, keyboard, quality]);

  // The room renders often; the table only hears about real changes.
  const snapshot = JSON.stringify(state);
  useEffect(() => {
    stage.current?.update(JSON.parse(snapshot) as State);
  }, [snapshot, slot, build, keyboard, quality]);
  useEffect(() => {
    stage.current?.show(open);
  }, [open, slot, build, keyboard, quality]);

  useEffect(() => {
    if (around.current === place) return;
    around.current = place;
    stage.current?.move(place);
  }, [place]);

  return (
    <div ref={setSlot} className="table-slot">
      <button type="button" className="table-reset" title={t("시점 초기화")} aria-label={t("시점 초기화")}
        onClick={() => stage.current?.resetView()}>
        <RotateCcw size={18} aria-hidden="true" />
      </button>
      {page && createPortal(
        <div ref={layer} className="table-scene">
          {/* Another level needs a canvas that was set up for it. */}
          <canvas key={quality} ref={canvas} tabIndex={keyboard ? 0 : -1} role="application" data-can-place={active}
            aria-label={keyboard ? `${label}. ${hint}` : label} />
          <span ref={spoken} className="sr-only" role="status" />
        </div>, page)}
    </div>
  );
}
