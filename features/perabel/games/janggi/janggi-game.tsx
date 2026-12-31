"use client";
import { BoardMatch } from "@/features/perabel/games/board/board-match";
import { useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { usePieceMoves } from "@/features/perabel/games/board/use-piece-moves";
import { JanggiSetup } from "@/features/perabel/games/janggi/janggi-setup";

const janggiNames: Record<string, string> = {
  k: "왕",
  a: "사",
  e: "상",
  n: "마",
  r: "차",
  c: "포",
  p: "졸",
};
export function JanggiGame(props: BoardGameProps) {
  const match = useBoardMatch(props);
  const { game: g } = match;

  const { flipped, selected, destinations, click } = usePieceMoves(match);
  return (
    <BoardMatch
      match={match}
      labels={["초", "한"]}
      pieceNames={janggiNames}
      flipped={flipped}
      selected={selected}
      destinations={destinations}
      click={click}
      dialog={g.phase === "setup" && <JanggiSetup key={g.id} match={match} />}
    />
  );
}
