"use client";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { usePieceMoves } from "@/features/perabel/games/board/use-piece-moves";
import { PieceScene } from "@/features/perabel/games/board/piece-scene";
import { useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import "@/features/perabel/games/chess/chess.css";
const chessPieces: Record<string, string> = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};
const chessNames: Record<string, string> = {
  k: "킹",
  q: "퀸",
  r: "룩",
  b: "비숍",
  n: "나이트",
  p: "폰",
};
export function ChessGame(props: BoardGameProps) {
  const match = useBoardMatch(props);
  const { game: g } = match;

  const { ownSide, pending, canMove } = match;
  const [promotion, setPromotion] = useState<{
    from: number;
    to: number;
    move: number;
  } | null>(null);
  const { flipped, selected, destinations, click, play } = usePieceMoves(
    match,
    (from, to) => setPromotion({ from, to, move: g.moves.length }),
  );
  async function promote(kind: string) {
    if (
      promotion &&
      promotion.move === g.moves.length &&
      canMove &&
      (await play(promotion.from, promotion.to, kind))
    )
      setPromotion(null);
  }
  return (
    <BoardMatch
      match={match}
      labels={["백", "흑"]}
      pieces={{
        names: chessNames,
        symbol: (p) => chessPieces[p.toLowerCase()],
      }}
      flipped={flipped}
      selected={selected}
      destinations={destinations}
      click={click}
      dialog={
        promotion &&
        promotion.move === g.moves.length &&
        canMove && (
          <GameDialog
            title="승격할 기물 선택"
            onClose={() => setPromotion(null)}
          >
            <div className="board-promotion">
              {["q", "r", "b", "n"].map((p) => (
                <button
                  className="secondary-button"
                  key={p}
                  disabled={pending}
                  onClick={() => void promote(p)}
                >
                  {chessPieces[ownSide === 0 ? p.toUpperCase() : p]}
                </button>
              ))}
            </div>
          </GameDialog>
        )
      }
    >
      <PieceScene key={g.id} game={g} flipped={flipped} />
    </BoardMatch>
  );
}
