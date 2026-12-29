"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { BoardMatch, BoardLines } from "@/features/perabel/games/board/board-match";
import {
  useBoardMatch,
  type BoardGameProps,
  stoneMoves,
} from "@/features/perabel/games/board/use-board-match";

import dynamic from "next/dynamic";
import { useState, type PointerEvent } from "react";
import { useTouchDevice } from "@/features/perabel/shared/use-touch-device";
import { Check } from "lucide-react";
import { useGo3D } from "@/features/perabel/games/go/use-go-3d";
import "@/features/perabel/games/go/go.css";

// The 3D engine is downloaded only by players who turn it on.
const GoBoard3D = dynamic(
  () => import("@/features/perabel/games/go/go-board-3d").then((module) => module.GoBoard3D),
  { ssr: false, loading: () => <div className="go-stage-loading" role="status" /> },
);

export function GoGame(props: BoardGameProps) {
  const t = useTranslation();
  const match = useBoardMatch(props);
  const { game: g, scoring, viewerId, move } = match;
  const moves = stoneMoves(match);
  const view3d = useGo3D();
  const touch = useTouchDevice();
  const [candidate, setCandidate] = useState<{ id: string; ply: number; to: number } | null>(null);
  const confirm = touch && g.phase === "playing" && match.player;
  const selected = confirm && match.canMove && candidate?.id === g.id && candidate.ply === g.moves.length &&
    moves.destinations.has(candidate.to) ? candidate.to : null;
  function preview(to: number) {
    if (selected === to) return;
    setCandidate(moves.destinations.has(to) ? { id: g.id, ply: g.moves.length, to } : null);
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!match.canMove || event.pointerType === "mouse" || !event.isPrimary) return;
    const surface = event.currentTarget;
    if (event.type === "pointerdown") surface.setPointerCapture(event.pointerId);
    if (!surface.hasPointerCapture(event.pointerId)) return;
    const rect = surface.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * g.width / rect.width);
    const y = Math.floor((event.clientY - rect.top) * g.height / rect.height);
    if (x < 0 || x >= g.width || y < 0 || y >= g.height) setCandidate(null);
    else preview(y * g.width + x);
  }
  const starInset = g.width === 9 ? 2 : 3;
  const starPoints = [starInset, Math.floor(g.width / 2), g.width - starInset - 1];
  function click(i: number) {
    if (scoring && g.board[i]) {
      void move({ action: "dead", to: i });
      return;
    }
    if (confirm && match.canMove) preview(i);
    else moves.click(i);
  }
  return (
    <BoardMatch
      match={match}
      labels={["흑", "백"]}
      destinations={moves.destinations}
      click={click}
      selected={selected}
      placement={confirm ? { drag, cancel: () => setCandidate(null) } : undefined}
      overhead
      view3d={view3d}
      scene={view3d.enabled ? <GoBoard3D match={match} selected={selected} onPick={click} onUnavailable={view3d.markUnavailable} /> : undefined}
      passLabel={t("패스")}
      scoreSuffix=" (덤 포함)"
      actions={
        confirm ? (
          <button type="button" className="gm-place-button" disabled={selected === null}
            onClick={async () => {
              if (selected !== null && await move({ to: selected })) setCandidate(null);
            }}>
            <Check size={18} />
            {selected === null ? t("착수") : `${"ABCDEFGHJKLMNOPQRST"[selected % g.width]}${g.height - Math.floor(selected / g.width)} 착수`}
          </button>
        ) : g.phase === "scoring" && match.player && (
          <>
            <button
              className="primary-button"
              disabled={!scoring || g.scoringApproved?.includes(viewerId)}
              onClick={() => void move({ action: "approve" })}
            >
              <Check size={16} />
              {g.scoringApproved?.includes(viewerId)
                ? "상대 동의 대기"
                : t("계가 동의")}
            </button>
            <button
              className="secondary-button"
              disabled={!scoring}
              onClick={() => void move({ action: "resume" })}
            >{t("대국 계속")}
            </button>
          </>
        )
      }
      info={
        <>
          {g.score && g.phase === "scoring" && (
            <p className="board-score">
              면적 · 흑 {g.score[0]} / 백 {g.score[1]} · 백 덤 {g.komi ?? 0}집
              포함
            </p>
          )}
          {g.phase === "scoring" && (
            <p className="board-rule-note">{t("사석을 눌러 표시하고 양쪽이 동의하면 종료됩니다.")}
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
    </BoardMatch>
  );
}
