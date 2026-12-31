"use client";
import { useEffect, useRef } from "react";
import { graphics, type Quality } from "@/features/perabel/games/table/graphics";
import { createArcade, type Arcade } from "@/features/perabel/solo/blocks/arcade/arcade-scene";
import type { Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import type { Cover } from "@/features/perabel/solo/blocks/arcade/cover";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks, Call } from "@/features/perabel/solo/blocks/arcade/tiles";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

type Props = {
  slot: HTMLElement;
  quality: Quality;
  theme: Theme;
  words: Words;
  label: string;
  blocks: Blocks;
  readings: Reading[];
  cover: Cover | null;
  impact: Impact | null;
  /** The technique of the last landing. */
  call: Call | null;
  /** Hands over the cabinet while it stands, to press its buttons and to put the view back. */
  onCabinet: (cabinet: Pick<Arcade, "press" | "resetView"> | null) => void;
  onStart: () => void;
  onReady: () => void;
  onUnavailable: () => void;
};

/** The game on a machine in an arcade or by the sea. It lies behind the page; load it with `next/dynamic`. */
export function Arcade3D({ slot, quality, theme, words, label, blocks, readings, cover, impact, call, onCabinet, onStart, onReady, onUnavailable }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), arcade = useRef<Arcade | null>(null);
  const latest = useRef({ blocks, readings, cover, onStart, onReady, onUnavailable });
  useEffect(() => { latest.current = { blocks, readings, cover, onStart, onReady, onUnavailable }; });
  const { title, hold, next } = words;
  useEffect(() => {
    let made: Arcade;
    try {
      made = createArcade(canvas.current!, {
        slot, theme, graphics: graphics[quality], words: { title, hold, next },
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        onReady: () => latest.current.onReady(),
        onStart: () => latest.current.onStart(),
      });
    } catch {
      // Without WebGL the flat game goes on.
      latest.current.onUnavailable();
      return;
    }
    arcade.current = made;
    made.update(latest.current.blocks, latest.current.readings, latest.current.cover, null, null);
    onCabinet(made);
    return () => {
      arcade.current = null;
      onCabinet(null);
      made.dispose();
    };
  }, [slot, quality, theme, title, hold, next, onCabinet]);
  useEffect(() => { arcade.current?.update(blocks, readings, cover, impact, call); }, [blocks, readings, cover, impact, call]);
  return <canvas ref={canvas} role="img" aria-label={label} />;
}
