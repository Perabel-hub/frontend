"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { tap } from "@/features/perabel/games/board/tap";
import { createBoardScene, type BoardScene } from "@/features/perabel/games/board/scene/board-scene";
import type { Place } from "@/features/perabel/games/board/places";
import type { SceneGame, SceneState } from "@/features/perabel/games/board/scene/scene-state";

export type Board3DProps = {
  game: SceneGame;
  width: number;
  height: number;
  flipped?: boolean;
  columns: string;
  label: string;
  state: SceneState;
  /** Names a place and what stands on it for a screen reader. */
  describe: (i: number) => string;
  keyboard?: boolean;
  place: Place;
  /** Whether the board should stand in 3D or lie flat again, and how it stands when it first appears. */
  open: boolean;
  raised: boolean;
  /** From 0, lying exactly over the flat board, to 1, the finished 3D view. */
  onRise: (progress: number) => void;
  onSettled: (open: boolean) => void;
  onPick: (i: number) => void;
  onUnavailable: () => void;
};

/** Lies over the flat board in the page and draws the table behind the whole room. */
export function Board3D({ game, width, height, flipped = false, columns, label, state, describe, keyboard = true, place, open, raised, onRise, onSettled, onPick, onUnavailable }: Board3DProps) {
  const t = useTranslation();
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const risen = useRef(raised ? 1 : 0);
  const around = useRef(place);
  const spoken = useRef<HTMLSpanElement>(null);
  const scene = useRef<BoardScene | null>(null);
  const handlers = useRef({ onPick, onUnavailable, describe, onRise, onSettled });
  useEffect(() => { handlers.current = { onPick, onUnavailable, describe, onRise, onSettled }; });
  const page = slot?.closest("main");

  useEffect(() => {
    if (!slot || !canvas.current) return;
    let audio: AudioContext | undefined;
    const unlock = () => {
      audio = new AudioContext();
      void audio.resume().catch(() => {});
    };
    try {
      scene.current = createBoardScene(canvas.current, {
        game, width, height, flipped, columns, slot, keyboard,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        place: around.current,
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
        onPick: (i) => handlers.current.onPick(i),
        onCursor: (i) => { if (spoken.current) spoken.current.textContent = handlers.current.describe(i); },
        onLand: (light) => { if (audio) tap(audio, light); },
      });
    } catch {
      // Without WebGL the flat board stays playable.
      handlers.current.onUnavailable();
      return;
    }
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      scene.current?.dispose();
      scene.current = null;
      if (audio) void audio.close();
    };
  }, [slot, game, width, height, flipped, columns, keyboard]);

  // The room renders often; the table only hears about real changes.
  const snapshot = JSON.stringify(state);
  useEffect(() => {
    scene.current?.update(JSON.parse(snapshot) as SceneState);
  }, [snapshot, slot, game, width, height, flipped, columns, keyboard]);
  useEffect(() => {
    scene.current?.show(open);
  }, [open, slot, game, width, height, flipped, columns, keyboard]);

  useEffect(() => {
    if (around.current === place) return;
    around.current = place;
    scene.current?.move(place);
  }, [place]);

  return (
    <div ref={setSlot} className="board-slot">
      <button type="button" className="board-view-reset" title={t("시점 초기화")} aria-label={t("시점 초기화")}
        onClick={() => scene.current?.resetView()}>
        <RotateCcw size={18} aria-hidden="true" />
      </button>
      {page && createPortal(
        <div ref={layer} className="board-scene-layer">
          <canvas ref={canvas} tabIndex={keyboard ? 0 : -1} role="application" data-can-place={state.canPlace}
            aria-label={keyboard ? `${label}. ${t("방향키로 위치를 고르고 Enter로 착수합니다.")}` : label} />
          <span ref={spoken} className="sr-only" role="status" />
        </div>, page)}
    </div>
  );
}
