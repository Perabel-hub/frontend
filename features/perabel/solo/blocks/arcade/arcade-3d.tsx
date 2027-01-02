"use client";
import { useEffect, useRef, type RefObject } from "react";
import { graphics, type Quality } from "@/features/perabel/games/table/graphics";
import type { Turned } from "@/features/perabel/solo/blocks/arcade/arcade-scene";
import { createArcades, type Arcades } from "@/features/perabel/solo/blocks/arcade/arcades";
import type { Words } from "@/features/perabel/solo/blocks/arcade/cabinet";
import type { Tell } from "@/features/perabel/solo/blocks/arcade/heard";
import type { Liveliness } from "@/features/perabel/solo/blocks/arcade/life/life";
import type { Menu } from "@/features/perabel/solo/blocks/arcade/menu";
import type { Reading } from "@/features/perabel/solo/blocks/arcade/pictures";
import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import type { Call } from "@/features/perabel/solo/blocks/block-calls";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/block-impact";

type Props = {
  slot: HTMLElement;
  quality: Quality;
  theme: Theme;
  /** Keeps visited places ready instead of one at a time. */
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
  /** Modes and settings on its screen. */
  menu: Menu | null;
  onPoint: (at: number) => void;
  onPick: (at: number) => void;
  /** How the player has turned the view, the same for every place. */
  turned: RefObject<Turned>;
  /** Hands over the cabinet while it stands, to press its buttons. */
  onCabinet: (cabinet: Pick<Arcades, "press"> | null) => void;
  /** How strongly the place answers to the game. */
  lively: Liveliness;
  onSlide: (at: number, share: number, done: boolean) => void;
  onHeard: Tell;
  /** How much of the chosen place is there, up to 1. */
  onProgress: (share: number) => void;
  onLost: () => void;
};

/** Every level shows what things are made of; the lowest leaves out what is laid over the finished picture. */
const levels = { ...graphics, low: { ...graphics.low, textures: true } };

/** The game on a machine in the place the player chose. It lies behind the page; load it with `next/dynamic`. */
export function Arcade3D({ slot, quality, theme, all, words, label, blocks, readings, count, impact, call, menu, turned, lively, onPoint, onPick, onSlide, onHeard, onCabinet, onProgress, onLost }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), veil = useRef<HTMLCanvasElement>(null), arcades = useRef<Arcades | null>(null);
  const latest = useRef({ theme, blocks, readings, count, menu, lively, onPoint, onPick, onSlide, onHeard, onProgress, onLost });
  useEffect(() => { latest.current = { theme, blocks, readings, count, menu, lively, onPoint, onPick, onSlide, onHeard, onProgress, onLost }; });
  const { hold, next, menu: key } = words;
  useEffect(() => {
    let made: Arcades;
    const { theme, blocks, readings, count, menu } = latest.current;
    try {
      made = createArcades(canvas.current!, veil.current!, {
        slot, theme, all, turned: turned.current, lively: latest.current.lively, graphics: levels[quality], words: { hold, next, menu: key },
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, shown: { blocks, readings, count, menu },
        onProgress: share => latest.current.onProgress(share),
        onLost: () => latest.current.onLost(),
        onPoint: at => latest.current.onPoint(at),
        onPick: at => latest.current.onPick(at),
        onSlide: (at, share, done) => latest.current.onSlide(at, share, done),
        onHeard: (what, side) => latest.current.onHeard(what, side),
      });
    } catch {
      // Without WebGL there is no picture at all.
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
  }, [slot, quality, all, hold, next, key, turned, onCabinet]);
  useEffect(() => { arcades.current?.update({ blocks, readings, count, menu }, impact, call); }, [blocks, readings, count, impact, call, menu]);
  useEffect(() => { arcades.current?.tune(lively); }, [lively]);
  useEffect(() => { arcades.current?.show(theme); }, [theme]);
  return <>
    <canvas ref={canvas} role="img" aria-label={label} />
    <canvas ref={veil} className="block-veil" width={0} height={0} aria-hidden="true" />
  </>;
}
