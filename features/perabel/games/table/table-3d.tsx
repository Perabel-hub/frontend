"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { graphics } from "@/features/perabel/games/table/graphics";
import { createStage, type LiveStage, type Stage, type TableScene } from "@/features/perabel/games/table/stage/stage";
import type { Live3D } from "@/features/perabel/games/table/table-view";
import type { Desk } from "@/features/perabel/games/table/desk";
import { click, tap } from "@/features/perabel/games/table/tap";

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
  /** What lies on the table beside the game. The panels of the page then make room for it. */
  desk?: Desk;
  onPick: (at: number) => void;
  /** Played when `onLand` of the stage is called. */
  sound?: (audio: AudioContext, light: boolean) => void;
};

/** Lies over the flat table in the page and draws the 3D one behind the whole room. Load it with `next/dynamic`. */
export function Table3D<State>({ build, state, active, label, hint, describe, keyboard = true, desk, place, quality, open, raised, sound = tap, onReady, onRise, onSettled, onPick, onUnavailable }: Props<State>) {
  const t = useTranslation();
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [room, setRoom] = useState<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const risen = useRef(raised ? 1 : 0);
  const around = useRef(place);
  const spoken = useRef<HTMLSpanElement>(null);
  const stage = useRef<LiveStage<State> | null>(null);
  const handlers = useRef({ onPick, onUnavailable, describe, onReady, onRise, onSettled, sound });
  useEffect(() => { handlers.current = { onPick, onUnavailable, describe, onReady, onRise, onSettled, sound }; });
  const page = slot?.closest("main");

  useEffect(() => {
    if (!slot || !canvas.current || (desk && !room)) return;
    let audio: AudioContext | undefined;
    const unlock = () => {
      audio = new AudioContext();
      void audio.resume().catch(() => {});
    };
    try {
      stage.current = createStage(canvas.current, {
        slot, keyboard, room: desk && room ? room : undefined,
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
          if (desk && page) {
            // The panels fade while the same things appear on the table.
            page.style.setProperty("--panels", String(1 - Math.min(1, Math.max(0, (progress - 0.3) / 0.3))));
            page.toggleAttribute("data-desk", progress > 0.45);
          }
          handlers.current.onRise(progress);
        },
        onReady: () => handlers.current.onReady(),
        onSettled: (standing) => handlers.current.onSettled(standing),
        onPick: (at) => handlers.current.onPick(at),
        onPress: (id) => { if (audio) click(audio); desk?.press(id); },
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
      page?.style.removeProperty("--panels");
      page?.removeAttribute("data-desk");
    };
  }, [slot, room, page, desk, build, keyboard, quality]);
  useEffect(() => {
    if (!desk || !room) return;
    const furnish = () => stage.current?.furnish(desk.get());
    furnish();
    desk.seat(() => stage.current?.resetView());
    const stop = desk.subscribe(furnish);
    return () => { stop(); desk.seat(null); };
  }, [desk, slot, room, page, build, keyboard, quality]);
  useEffect(() => {
    if (!desk || !open) return;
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
  }, [desk, open]);

  // The room renders often; the table only hears about real changes.
  const snapshot = JSON.stringify(state);
  useEffect(() => {
    stage.current?.update(JSON.parse(snapshot) as State);
  }, [snapshot, slot, room, page, desk, build, keyboard, quality]);
  useEffect(() => {
    stage.current?.show(open);
  }, [open, slot, room, page, desk, build, keyboard, quality]);

  useEffect(() => {
    if (around.current === place) return;
    around.current = place;
    stage.current?.move(place);
  }, [place]);

  return (
    <div ref={setSlot} className="table-slot">
      {!desk && <button type="button" className="table-reset" title={t("시점 초기화")} aria-label={t("시점 초기화")}
        onClick={() => stage.current?.resetView()}>
        <RotateCcw size={18} aria-hidden="true" />
      </button>}
      {page && createPortal(
        <div ref={layer} className="table-scene">
          {/* Another level needs a canvas that was set up for it. */}
          <canvas key={quality} ref={canvas} tabIndex={keyboard ? 0 : -1} role="application" data-can-place={active}
            aria-label={keyboard ? `${label}. ${hint}` : label} />
          {desk && <div ref={setRoom} className="table-room" />}
          <span ref={spoken} className="sr-only" role="status" />
        </div>, page)}
    </div>
  );
}
