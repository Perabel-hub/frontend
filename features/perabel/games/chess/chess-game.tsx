"use client";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { usePieceMoves } from "@/features/perabel/games/board/use-piece-moves";
import { useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import "@/features/perabel/games/chess/chess.css";
// A single silhouette per piece keeps the two sides equally legible on every OS.
const outlines: Record<string, string> = {
  p: "M14 35 Q20 31 20 23 C10 18 14 6 24 6 C34 6 38 18 28 23 Q28 31 34 35Z",
  r: "M13 35 L16 19 L10 15 V6 H16 V11 H21 V6 H27 V11 H32 V6 H38 V15 L32 19 L35 35Z M16 19 H32",
  b: "M13 35 Q19 32 19 28 C9 22 16 12 24 7 L27 10 L21 19 L24 22 L30 13 Q39 23 29 28 Q29 32 35 35Z M19 28 H29",
  n: "M11 35 Q14 29 23 24 L24 19 L13 25 L6 22 L8 17 L17 9 L17 4 L24 7 C36 7 40 20 36 35Z M19 14 L21 13 M27 11 Q35 16 32 29",
  q: "M13 35 L8 14 L17 23 L16 10 L21 22 L24 6 L27 22 L32 10 L31 23 L40 14 L35 35Z M14 30 Q24 27 34 30",
  k: "M14 35 C13 29 4 23 8 16 Q12 10 21 17 L24 12 L27 17 Q36 10 40 16 C44 23 35 29 34 35Z M21 17 L24 26 L27 17 M14 30 Q24 26 34 30",
};
function ChessPiece({ kind }: { kind: string }) {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="chess-piece">
    {kind === "k" && <path d="M24 4V13M20 8H28" strokeWidth="3" />}
    {kind === "b" && <circle cx="24" cy="6" r="2.6" />}
    <path d={outlines[kind]} />
    {kind === "q" && [[8,14],[16,10],[24,6],[32,10],[40,14]].map(([x,y]) =>
      <circle key={x} cx={x} cy={y} r="2.5" />)}
    <path d="M13 34 H35 L36 38 H12Z M12 38 H36 Q40 39 40 43 H8 Q8 39 12 38Z" />
  </svg>;
}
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
        symbol: (p) => <ChessPiece kind={p.toLowerCase()} />,
      }}
      overhead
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
                  aria-label={chessNames[p] + "으로 승격"}
                  title={chessNames[p]}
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
      {null}
    </BoardMatch>
  );
}
