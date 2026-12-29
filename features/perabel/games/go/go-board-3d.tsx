"use client";
import { useEffect, useRef } from "react";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { tap } from "@/features/perabel/games/board/tap";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { createGoScene, type GoScene } from "@/features/perabel/games/go/scene/go-scene";
import "@/features/perabel/games/go/go-board-3d.css";

type Props = {
  match: BoardMatchState;
  selected: number | null;
  onPick: (i: number) => void;
  onUnavailable: () => void;
};

export function GoBoard3D({ match, selected, onPick, onUnavailable }: Props) {
  const t = useTranslation();
  const { game: g, canMove, ownSide } = match;
  const canvas = useRef<HTMLCanvasElement>(null);
  const spoken = useRef<HTMLSpanElement>(null);
  const scene = useRef<GoScene | null>(null);
  const handlers = useRef({ onPick, onUnavailable, t });
  useEffect(() => { handlers.current = { onPick, onUnavailable, t }; });

  useEffect(() => {
    let audio: AudioContext | undefined;
    const unlock = () => {
      audio = new AudioContext();
      void audio.resume().catch(() => {});
    };
    try {
      scene.current = createGoScene(canvas.current!, {
        size: g.width,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        coordinate: (i) => `${"ABCDEFGHJKLMNOPQRST"[i % g.width]}${g.width - Math.floor(i / g.width)}`,
        onPick: (i) => handlers.current.onPick(i),
        onCursor: (point) => {
          const [place, code] = point.split(" ");
          if (spoken.current) spoken.current.textContent = code ? `${place} ${handlers.current.t(code === "w" ? "백돌" : "흑돌")}` : place;
        },
        onLand: (white) => { if (audio) tap(audio, white); },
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
  }, [g.id, g.width]);

  useEffect(() => {
    scene.current?.update({
      board: g.board,
      moves: g.moves.length,
      last: g.moves.at(-1)?.to,
      captures: g.captures,
      dead: g.deadStones ?? [],
      own: ownSide === 0 || ownSide === 1 ? ownSide : null,
      canPlace: canMove,
      selected,
    });
  }, [g, ownSide, canMove, selected]);

  return (
    <div className="go-stage-3d">
      <canvas ref={canvas} tabIndex={0} role="application" data-can-place={canMove}
        aria-label={`${t("3D 바둑판")}. ${t("방향키로 위치를 고르고 Enter로 착수합니다.")}`} />
      <span ref={spoken} className="sr-only" role="status" />
      <button type="button" className="go-view-reset" title={t("시점 초기화")} aria-label={t("시점 초기화")}
        onClick={() => scene.current?.resetView()}>
        <RotateCcw size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
