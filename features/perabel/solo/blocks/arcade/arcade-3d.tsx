"use client";
import { useEffect, useRef } from "react";
import { graphics, type Quality } from "@/features/perabel/games/table/graphics";
import { createArcade, type Arcade } from "@/features/perabel/solo/blocks/arcade/arcade-scene";
import type { Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

type Props = {
  slot: HTMLElement;
  quality: Quality;
  words: Words;
  label: string;
  blocks: Blocks;
  readings: Reading[];
  impact: Impact | null;
  /** Hands over the cabinet while it stands, to press its buttons and to put the view back. */
  onCabinet: (cabinet: Pick<Arcade, "press" | "resetView"> | null) => void;
  onReady: () => void;
  onUnavailable: () => void;
};

/** The game on a cabinet in an arcade. It lies behind the page; load it with `next/dynamic`. */
export function Arcade3D({ slot, quality, words, label, blocks, readings, impact, onCabinet, onReady, onUnavailable }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), arcade = useRef<Arcade | null>(null);
  const latest = useRef({ blocks, readings, onReady, onUnavailable });
  useEffect(() => { latest.current = { blocks, readings, onReady, onUnavailable }; });
  const { title, hold, next } = words;
  useEffect(() => {
    let made: Arcade;
    try {
      made = createArcade(canvas.current!, {
        slot, graphics: graphics[quality], words: { title, hold, next },
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        onReady: () => latest.current.onReady(),
        onBoard(left, top, width, height) {
          for (const [name, value] of Object.entries({ left, top, width, height })) slot.style.setProperty(`--seen-${name}`, `${value.toFixed(1)}px`);
        },
      });
    } catch {
      // Without WebGL the flat game goes on.
      latest.current.onUnavailable();
      return;
    }
    arcade.current = made;
    made.update(latest.current.blocks, latest.current.readings, null);
    onCabinet(made);
    return () => {
      arcade.current = null;
      onCabinet(null);
      made.dispose();
    };
  }, [slot, quality, title, hold, next, onCabinet]);
  useEffect(() => { arcade.current?.update(blocks, readings, impact); }, [blocks, readings, impact]);
  return <canvas ref={canvas} role="img" aria-label={label} />;
}
