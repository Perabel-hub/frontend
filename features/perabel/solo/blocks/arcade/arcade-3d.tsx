"use client";
import { useEffect, useRef, type RefObject } from "react";
import { graphics, type Quality } from "@/features/perabel/games/table/graphics";
import type { Turned } from "@/features/perabel/solo/blocks/arcade/arcade-scene";
import { createArcades, type Arcades } from "@/features/perabel/solo/blocks/arcade/arcades";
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
  /** Keeps every place ready instead of one at a time. */
  all: boolean;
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
  /** How the player has turned the view, the same for every place. */
  turned: RefObject<Turned>;
  /** Hands over the cabinet while it stands, to press its buttons and to put the view back. */
  onCabinet: (cabinet: Pick<Arcades, "press" | "resetView"> | null) => void;
  /** Lies exactly over the flat page, and says so when it has got there. */
  flat: boolean;
  onFlat: () => void;
  /** So many places are made. All of them are there when both numbers are the same. */
  onProgress: (made: number, of: number) => void;
  onLost: () => void;
};

/** Every level shows what things are made of; the lowest leaves out what is laid over the finished picture. */
const levels = { ...graphics, low: { ...graphics.low, textures: true } };

/** The game on a machine in the place the player chose. It lies behind the page; load it with `next/dynamic`. */
export function Arcade3D({ slot, quality, theme, all, words, label, blocks, readings, count, impact, call, menu, flat, turned, onPoint, onPick, onCabinet, onFlat, onProgress, onLost }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLCanvasElement>(null), arcades = useRef<Arcades | null>(null);
  const latest = useRef({ theme, blocks, readings, count, menu, flat, onPoint, onPick, onFlat, onProgress, onLost });
  useEffect(() => { latest.current = { theme, blocks, readings, count, menu, flat, onPoint, onPick, onFlat, onProgress, onLost }; });
  const { hold, next } = words;
  useEffect(() => {
    let made: Arcades;
    const { theme, flat, blocks, readings, count, menu } = latest.current;
    try {
      made = createArcades(canvas.current!, veil.current!, {
        slot, theme, all, flat, turned: turned.current, graphics: levels[quality], words: { hold, next },
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, shown: { blocks, readings, count, menu },
        onProgress: (made, of) => latest.current.onProgress(made, of),
        onLost: () => latest.current.onLost(),
        onFlat: () => latest.current.onFlat(),
        onPoint: at => latest.current.onPoint(at),
        onPick: at => latest.current.onPick(at),
      });
    } catch {
      // Without WebGL the flat game goes on.
      latest.current.onLost();
      return;
    }
    arcades.current = made;
    onCabinet(made);
    return () => {
      arcades.current = null;
      onCabinet(null);
      made.dispose();
    };
  }, [slot, quality, all, hold, next, turned, onCabinet]);
  useEffect(() => { arcades.current?.update({ blocks, readings, count, menu }, impact, call); }, [blocks, readings, count, impact, call, menu]);
  useEffect(() => { arcades.current?.show(theme); }, [theme]);
  useEffect(() => { arcades.current?.lay(flat); }, [flat]);
  return <>
    <canvas ref={canvas} role="img" aria-label={label} />
    <canvas ref={veil} className="block-veil" width={0} height={0} aria-hidden="true" />
  </>;
}
