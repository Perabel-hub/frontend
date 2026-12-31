import { useEffect, useRef } from "react";
import { createSparkCanvas } from "@/features/perabel/shared/effects/spark-canvas";
import type { Emit, Spark } from "@/features/perabel/shared/effects/sparks";
import { BLOCK_COLORS, ROWS, pieceCells } from "@/features/perabel/solo/blocks/block-engine";
import { play, waitOf } from "@/features/perabel/solo/blocks/block-shows";
import type { Theme } from "@/features/perabel/solo/blocks/block-theme";
import type { Impact } from "@/features/perabel/solo/blocks/use-block-game";

/** What the blocks of a full row break into on the flat page, where no solid pieces fly. Rows that melt or are cut have pictures of their own. */
const PIECES: { [theme in Theme]?: Pick<Spark, "look" | "size" | "fall"> } = { arcade: { look: "shard", size: .2, fall: 30 }, space: { look: "shard", size: .19, fall: 0 }, retro: { look: "pixel", size: .15, fall: 36 }, deep: { look: "dot", size: .3, fall: -8 } };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The particles of the flat page. They follow the same recipes as those of the 3D machine, over one canvas that reaches a little beyond the board. */
export function BlockSparks({ impact, landed, theme, playing, won }: { impact: Impact | null; landed: number; theme: Theme; playing: boolean; won: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), emit = useRef<Emit | null>(null), shown = useRef(landed), ran = useRef(playing);
  // The canvas reaches as far beyond the board as the style sheet says.
  useEffect(() => {
    const sparks = createSparkCanvas(canvas.current!, { height: ROWS + 5, left: 3, below: 2 });
    emit.current = sparks.add;
    return () => { emit.current = null; sparks.dispose(); };
  }, []);
  useEffect(() => {
    if (shown.current === landed) return;
    shown.current = landed;
    if (!impact || !emit.current || calm()) return;
    const { end, hard, distance, rows, combo, perfect } = impact, share = matchMedia("(max-width: 760px)").matches ? .5 : .8, add = emit.current;
    if (hard) play(theme, { kind: "drop", cells: pieceCells(end), color: BLOCK_COLORS[end.kind - 1], distance }, share, add);
    if (rows.length) play(theme, { kind: "clear", rows }, share, add);
    const piece = PIECES[theme], each = rows.length > 2 ? 2 : 3;
    if (piece) rows.forEach(({ row, cells }, cut) => cells.forEach((kind, column) => {
      for (let i = 0; kind && i < each; i++) add({
        ...piece, x: column + Math.random(), y: ROWS - row - Math.random(), z: 0, vx: (column - 4.5) * 1.1 + (Math.random() - .5) * 9, vy: 2 + Math.random() * (6 + rows.length * 2), vz: 0,
        spin: (Math.random() - .5) * 16, life: .55 + Math.random() * .35, color: BLOCK_COLORS[kind - 1], wait: waitOf(theme, cut) + Math.abs(column - 4.5) * .015,
      });
    }));
    if (combo > 1) play(theme, { kind: "combo", combo }, share, add);
    if (perfect) play(theme, { kind: "grand" }, share, add);
  }, [impact, landed, theme]);
  useEffect(() => {
    const starts = playing && !ran.current;
    ran.current = playing;
    if (starts && emit.current && !calm()) play(theme, { kind: "start" }, .7, emit.current);
  }, [playing, theme]);
  useEffect(() => { if (won && emit.current && !calm()) play(theme, { kind: "grand" }, .8, emit.current); }, [won, theme]);
  return <canvas ref={canvas} className="block-sparks" aria-hidden="true" />;
}

/** A number that counts up to its new value and jumps a little. Anything else, such as a time, is shown as it is. */
export function Rolling({ value }: { value: string }) {
  const box = useRef<HTMLElement>(null), before = useRef(value);
  useEffect(() => {
    const from = Number(before.current.replace(/,/g, "")), to = Number(value.replace(/,/g, "")), shown = box.current!;
    before.current = value;
    // The count before may have been stopped on its way.
    shown.textContent = value;
    if (!(to > from) || calm()) return;
    shown.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)", offset: .25 }, { transform: "scale(.96)", offset: .6 }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    if (to - from < 5) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function count(now) {
      const part = Math.min(1, Math.max(0, (now - start) / 420));
      shown.textContent = part < 1 ? Math.round(from + (to - from) * (1 - (1 - part) ** 3)).toLocaleString() : value;
      if (part < 1) frame = requestAnimationFrame(count);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <dd ref={box}>{value}</dd>;
}
