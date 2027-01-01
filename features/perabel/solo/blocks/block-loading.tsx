import type { Blocks } from "@/features/perabel/solo/blocks/arcade/tiles";
import { BLOCK_COLORS, COLUMNS, LETTERS, landing, pieceCells } from "@/features/perabel/solo/blocks/block-engine";

/** The live board during shader compilation and on devices without WebGL. */
export function QuickBoard({ blocks, hold, next }: { blocks: Blocks; hold: string; next: string }) {
  const { board, above, piece, held, queue } = blocks;
  const cells = [...board];
  if (piece) {
    for (const [x, y] of pieceCells(landing({ board, above, piece }))) cells[y * COLUMNS + x] = -piece.kind;
    for (const [x, y] of pieceCells(piece)) cells[y * COLUMNS + x] = piece.kind;
  }
  return <div className="block-quick" aria-hidden="true">
    <span>{hold} <b>{held ? LETTERS[held - 1] : "–"}</b></span>
    <div>{cells.map((kind, at) => <i key={at} style={{ background: BLOCK_COLORS[Math.abs(kind) - 1], opacity: kind < 0 ? .32 : 1 }} />)}</div>
    <span>{next} <b>{queue.slice(0, 3).map(kind => LETTERS[kind - 1]).join(" ")}</b></span>
  </div>;
}
