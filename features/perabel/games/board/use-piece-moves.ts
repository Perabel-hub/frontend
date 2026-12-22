import { useState } from "react";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
export function usePieceMoves(
  { game: g, canMove, move, ownSide }: BoardMatchState,
  onPromotion?: (from: number, to: number) => void,
) {
  const [selection, setSelection] = useState<{
    id: string;
    move: number;
    from: number;
  } | null>(null);
  const selected =
    selection?.id === g.id && selection.move === g.moves.length
      ? selection.from
      : null;
  const destinations = new Set(
    g.legalMoves.filter((m) => m.from === selected).map((m) => m.to),
  );
  async function play(from: number, to: number, promotion?: string) {
    if (await move({ from, to, ...(promotion && { promotion }) })) {
      setSelection(null);
      return true;
    }
    return false;
  }
  function click(i: number) {
    if (!canMove) return;
    if (selected !== null && destinations.has(i)) {
      if (
        onPromotion &&
        g.legalMoves.some(
          (m) => m.from === selected && m.to === i && m.promotion,
        )
      )
        onPromotion(selected, i);
      else void play(selected, i);
    } else if (i !== selected && g.legalMoves.some((m) => m.from === i))
      setSelection({ id: g.id, move: g.moves.length, from: i });
    else setSelection(null);
  }
  return { selected, destinations, click, play, flipped: ownSide === 1 };
}
