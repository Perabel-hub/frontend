"use client";
import { Crown } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { usePieceMoves } from "@/features/perabel/games/board/use-piece-moves";
import { useState } from "react";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import "@/features/perabel/games/chess/chess.css";
import { ChessPiece } from "@/features/perabel/games/chess/chess-piece";

const chessNames: Record<string, string> = {
  k: "킹",
  q: "퀸",
  r: "룩",
  b: "비숍",
  n: "나이트",
  p: "폰",
};
export function ChessGame(props: BoardGameProps) {
  const t = useTranslation();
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
        symbol: (p) => <ChessPiece kind={p.toLowerCase()} dark={p === p.toLowerCase()} />,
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
            icon={<Crown />}
            title={t("승격할 기물 선택")}
            onClose={() => setPromotion(null)}
          >
            <div className="board-promotion">
              {["q", "r", "b", "n"].map((p) => (
                <button
                  className="secondary-button"
                  key={p}
                  aria-label={t(chessNames[p]) + t("으로 승격")}
                  title={t(chessNames[p])}
                  disabled={pending}
                  onClick={() => void promote(p)}
                >
                  <ChessPiece kind={p} dark={ownSide === 1} />
                  <span>{t(chessNames[p])}</span>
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
