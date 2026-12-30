"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { BoardMatch, BoardLines } from "@/features/perabel/games/board/board-match";
import {
  useBoardMatch,
  type BoardGameProps,
  stoneMoves,
} from "@/features/perabel/games/board/use-board-match";

import { useState, type PointerEvent } from "react";
import { useTouchDevice } from "@/features/perabel/shared/use-touch-device";
import { Check } from "lucide-react";
import "@/features/perabel/games/go/go.css";

export function GoGame(props: BoardGameProps) {
  const t = useTranslation();
  const match = useBoardMatch(props);
  const { game: g, scoring, viewerId, move } = match;
  const moves = stoneMoves(match);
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
  const place = {
    kind: "place" as const, disabled: selected === null,
    label: selected === null ? t("착수") : `${"ABCDEFGHJKLMNOPQRST"[selected % g.width]}${g.height - Math.floor(selected / g.width)} ${t("착수")}`,
    onPress: () => { if (selected !== null) void move({ to: selected }).then((done) => { if (done) setCandidate(null); }); },
  };
  return (
    <BoardMatch
      match={match}
      place={touch && match.player ? place : undefined}
      labels={["흑", "백"]}
      destinations={moves.destinations}
      click={click}
      selected={selected}
      placement={confirm ? { drag, cancel: () => setCandidate(null) } : undefined}
      overhead
      passLabel={t("패스")}
      scoreNote="집계에 덤이 포함되었어요."
      actions={
        confirm ? (
          <button type="button" className="gm-place-button" disabled={place.disabled} onClick={place.onPress}>
            <Check size={18} />
            {place.label}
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
      info={g.phase === "scoring" && <p>
        {g.score && <>면적 · 흑 {g.score[0]} / 백 {g.score[1]} · 백 덤 {g.komi ?? 0}집 포함<br /></>}
        {t("사석을 눌러 표시하고 양쪽이 동의하면 종료됩니다.")}
      </p>}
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
