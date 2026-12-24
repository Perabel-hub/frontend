"use client";
import { BoardMatch, BoardLines } from "@/features/perabel/games/board/board-match";
import { useBoardMatch, type BoardGameProps } from "@/features/perabel/games/board/use-board-match";
import { usePieceMoves } from "@/features/perabel/games/board/use-piece-moves";
import { JanggiSetup } from "@/features/perabel/games/janggi/janggi-setup";
import { PieceScene } from "@/features/perabel/games/board/piece-scene";

import "@/features/perabel/games/janggi/janggi.css";
const janggiPieces: Record<string, string> = {
  K: "楚",
  A: "士",
  E: "象",
  N: "馬",
  R: "車",
  C: "包",
  P: "卒",
  k: "漢",
  a: "士",
  e: "象",
  n: "馬",
  r: "車",
  c: "砲",
  p: "兵",
};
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
      pieces={{ names: janggiNames, symbol: (p) => janggiPieces[p] }}
      flipped={flipped}
      selected={selected}
      destinations={destinations}
      click={click}
      dialog={g.phase === "setup" && <JanggiSetup key={g.id} match={match} />}
    >
      <BoardLines game={g} />
      <svg
        className="board-palaces"
        viewBox="0 0 9 10"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M3.5 .5L5.5 2.5M5.5 .5L3.5 2.5M3.5 7.5L5.5 9.5M5.5 7.5L3.5 9.5" />
      </svg>
      <PieceScene key={g.id} game={g} flipped={flipped} />
    </BoardMatch>
  );
}
