"use client";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Board3D } from "@/features/perabel/games/board/lazy-board-3d";
import type { Board3DProps } from "@/features/perabel/games/board/board-3d";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/board/board-game.css";

type Props = {
  view3d: View3D;
  scene: Omit<Board3DProps, "place" | "open" | "raised" | "onRise" | "onSettled" | "onUnavailable">;
  /** The flat board. It fills the same box as the top of the 3D board. */
  children: ReactNode;
};

/** Holds the place of the board and turns the flat one into the 3D one and back. */
export function BoardView({ view3d, scene, children }: Props) {
  const { enabled, place } = view3d;
  const box = useRef<HTMLDivElement>(null);
  // Null while the board is on its way; only then are both boards on the page.
  const [arrived, setArrived] = useState<boolean | null>(enabled);
  if (arrived !== null && arrived !== enabled) setArrived(null);

  // The whole room page takes on the colours of the place while the board is in 3D.
  useLayoutEffect(() => {
    const page = box.current?.closest("main");
    if (!page || !enabled) return;
    page.dataset.place = place;
    return () => { delete page.dataset.place; };
  }, [enabled, place]);

  function rise(progress: number) {
    const flat = 1 - Math.min(1, Math.max(0, (progress - 0.16) / 0.2));
    box.current?.style.setProperty("--flat", String(flat));
    box.current?.toggleAttribute("data-raised", !flat);
  }
  return (
    <div ref={box} className="board-view" data-game={scene.game}
      style={{ "--across": scene.width + 1, "--down": scene.height + 1 } as CSSProperties}>
      {arrived !== true && <div className="board-flat">{children}</div>}
      {arrived !== false && <Board3D {...scene} place={place} open={enabled} raised={arrived === true} onRise={rise} onSettled={setArrived}
        onUnavailable={() => { rise(0); setArrived(false); view3d.markUnavailable(); }} />}
    </div>
  );
}
