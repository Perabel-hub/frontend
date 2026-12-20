"use client";
import { BoardMatch, BoardLines } from "@/features/perabel/games/board/board-match";
import {
  useBoardMatch,
  type BoardGameProps,
  stoneMoves,
} from "@/features/perabel/games/board/use-board-match";

import { StoneScene } from "@/features/perabel/games/stones/stone-scene";
import { useState } from "react";
import { Check } from "lucide-react";
import "@/features/perabel/games/go/go.css";

export function GoGame(props: BoardGameProps) {
  const match = useBoardMatch(props);
  const { game: g, scoring, viewerId, move } = match;
  const moves = stoneMoves(match);
  const [overhead, setOverhead] = useState(false);
  const starInset = g.width === 9 ? 2 : 3;
  const starPoints = [
    starInset,
    Math.floor(g.width / 2),
    g.width - starInset - 1,
  ];
  function click(i: number) {
    if (scoring && g.board[i]) {
      void move({ action: "dead", to: i });
      return;
    }
    moves.click(i);
  }
  return (
    <BoardMatch
      match={match}
      labels={["흑", "백"]}
      destinations={moves.destinations}
      click={click}
      overhead={overhead}
      passLabel="패스"
      scoreSuffix=" (덤 포함)"
      camera={
        <button
          type="button"
          className="gm-camera"
          aria-pressed={!overhead}
          onClick={() => setOverhead(!overhead)}
        >
          <span aria-hidden="true" /> 3D 시점
        </button>
      }
      actions={
        scoring && (
          <>
            <button
              className="primary-button"
              disabled={g.scoringApproved?.includes(viewerId)}
              onClick={() => void move({ action: "approve" })}
            >
              <Check size={16} />
              {g.scoringApproved?.includes(viewerId)
                ? "상대 동의 대기"
                : "계가 동의"}
            </button>
            <button
              className="secondary-button"
              onClick={() => void move({ action: "resume" })}
            >
              대국 계속
            </button>
          </>
        )
      }
      info={
        <>
          {g.score && (
            <p className="board-score">
              면적 · 흑 {g.score[0]} / 백 {g.score[1]} · 백 덤 {g.komi ?? 6.5}집
              포함
            </p>
          )}
          {g.phase === "scoring" && (
            <p className="board-rule-note">
              사석인 돌 무리를 누르면 표시가 바뀝니다. 양쪽 모두 동의하면
              종료됩니다. 의견이 다르면 대국을 계속하세요.
            </p>
          )}
        </>
      }
    >
      <BoardLines game={g}>
        {starPoints.flatMap((y) =>
          starPoints.map((x) => (
            <circle key={x + "-" + y} cx={x + 0.5} cy={y + 0.5} r=".075" />
          )),
        )}
      </BoardLines>
      <StoneScene
        overhead={overhead}
        key={g.id}
        size={g.width}
        board={g.board}
        moves={g.moves.length}
        last={g.moves.at(-1)?.to}
        dead={g.deadStones}
      />
    </BoardMatch>
  );
}
