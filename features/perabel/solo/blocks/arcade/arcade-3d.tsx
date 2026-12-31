"use client";
import { useEffect, useRef, type RefObject } from "react";
import { graphics, type Quality } from "@/features/perabel/games/table/graphics";
import { createArcade, type Arcade, type Turned } from "@/features/perabel/solo/blocks/arcade/arcade-scene";
import type { Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import type { Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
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
  /** Seconds until the game begins, or 0. */
  count: number;
  impact: Impact | null;
  /** What is called out for the last landing. */
  call: Call | null;
  /** The choice of modes on its screen. */
  menu: Menu | null;
  onPoint: (at: number) => void;
  onPick: (at: number) => void;
  /** It is the scene that is seen. Another one may be prepared behind it, or be leaving. */
  front: boolean;
  /** It is on its way out and draws nothing more. */
  still: boolean;
  /** How the player has turned the view, the same for every scene. */
  turned: RefObject<Turned>;
  /** Hands over the cabinet while it stands, to press its buttons and to put the view back. */
  onCabinet: (cabinet: Pick<Arcade, "press" | "resetView"> | null) => void;
  /** Lies exactly over the flat page, and says so when it has got there. */
  flat: boolean;
  onFlat: () => void;
  onReady: () => void;
  onUnavailable: () => void;
};

/** The game on a machine in an arcade, by the sea or in a dojo. It lies behind the page; load it with `next/dynamic`. */
export function Arcade3D({ slot, quality, theme, words, label, blocks, readings, count, impact, call, menu, flat, front, still, turned, onPoint, onPick, onCabinet, onFlat, onReady, onUnavailable }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), arcade = useRef<Arcade | null>(null);
  const latest = useRef({ blocks, readings, count, menu, flat, onPoint, onPick, onFlat, onReady, onUnavailable });
  useEffect(() => { latest.current = { blocks, readings, count, menu, flat, onPoint, onPick, onFlat, onReady, onUnavailable }; });
  const { hold, next } = words;
  useEffect(() => {
    let made: Arcade;
    try {
      made = createArcade(canvas.current!, {
        slot, theme, flat: latest.current.flat, turned: turned.current, graphics: graphics[quality], words: { hold, next },
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        onReady: () => latest.current.onReady(),
        onFlat: () => latest.current.onFlat(),
        onPoint: at => latest.current.onPoint(at),
        onPick: at => latest.current.onPick(at),
      });
    } catch {
      // Without WebGL the flat game goes on.
      latest.current.onUnavailable();
      return;
    }
    arcade.current = made;
    made.update(latest.current.blocks, latest.current.readings, latest.current.count, null, null, latest.current.menu);
    return () => {
      arcade.current = null;
      made.dispose();
    };
  }, [slot, quality, theme, hold, next, turned]);
  useEffect(() => {
    if (!front) return;
    onCabinet(arcade.current);
    return () => onCabinet(null);
  }, [front, slot, quality, theme, hold, next, onCabinet]);
  useEffect(() => { arcade.current?.rest(still); }, [still]);
  useEffect(() => { arcade.current?.update(blocks, readings, count, impact, call, menu); }, [blocks, readings, count, impact, call, menu]);
  useEffect(() => { arcade.current?.lay(flat); }, [flat, slot, quality, theme, hold, next]);
  return <canvas ref={canvas} role="img" aria-label={label} />;
}
