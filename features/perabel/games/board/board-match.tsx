import { useEffect, useState, type ReactNode } from "react";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { SkipForward, Target } from "lucide-react";
import type { BoardView } from "@/features/perabel/shared/types";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { MatchRoomShell } from "@/features/perabel/shared/match-room-shell";
import { GameResultDialog } from "@/features/perabel/shared/game-result-dialog";
import "@/features/perabel/games/board/board-game.css";

const columns = "ABCDEFGHJKLMNOPQRST";

export function BoardLines({
  game: g,
  children,
}: {
  game: BoardView;
  children?: ReactNode;
}) {
  return (
    <svg
      className="board-lines"
      viewBox={`0 0 ${g.width} ${g.height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: g.height }, (_, i) => (
        <line
          key={`h${i}`}
          x1=".5"
          y1={i + 0.5}
          x2={g.width - 0.5}
          y2={i + 0.5}
        />
      ))}
      {Array.from({ length: g.width }, (_, i) => (
        <line
          key={`v${i}`}
          x1={i + 0.5}
          y1=".5"
          x2={i + 0.5}
          y2={g.height - 0.5}
        />
      ))}
      {children}
    </svg>
  );
}

type Props = {
  match: BoardMatchState;
  labels: [string, string];
  pieces?: { names: Record<string, string>; symbol: (code: string) => string };
  selected?: number | null;
  flipped?: boolean;
  destinations: Set<number | undefined>;
  click: (i: number) => void;
  children: ReactNode;
  actions?: ReactNode;
  info?: ReactNode;
  dialog?: ReactNode;
  scoreSuffix?: string;
  passLabel?: string;
};

// These engines currently have no server-enforced turn limit. Display elapsed
// wall-clock time from the authoritative start/end rather than a fake countdown.
function BoardElapsed({ startedAt, finishedAt }: Pick<BoardView, "startedAt" | "finishedAt">) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (finishedAt !== null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [finishedAt]);
  const seconds = Math.max(0, Math.floor(((finishedAt ?? now) - startedAt) / 1000));
  const minutes = Math.floor(seconds / 60);
  const tail = String(seconds % 60).padStart(2, "0");
  const time = minutes < 60 ? `${String(minutes).padStart(2, "0")}:${tail}` : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${tail}`;
  return <div className="match-elapsed"><span>대국 경과 시간</span><time role="timer" dateTime={`PT${seconds}S`}>{time}</time></div>;
}

export function BoardMatch({
  match,
  labels,
  pieces,
  selected = null,
  flipped = false,
  destinations,
  click,
  children,
  actions,
  info,
  dialog,
  scoreSuffix,
  passLabel = "한 수 쉼",
}: Props) {
  const {
    room,
    game: g,
    client,
    viewerId,
    pending,
    status,
    player,
    paused,
    canMove,
    scoring,
    move,
  } = match;
  const detail = gameDetails(g.type);
  const files = g.type === "go" ? columns : "ABCDEFGHI";
  const cells = Array.from({ length: g.board.length }, (_, i) =>
    flipped ? g.board.length - 1 - i : i,
  );
  const coordinate = (i: number) =>
    `${files[i % g.width]}${g.height - Math.floor(i / g.width)}`;
  const turnState =
    g.phase === "finished"
      ? "finished"
      : paused || status !== "connected"
          ? "paused"
          : g.phase === "scoring" ? "scoring"
          : !player
            ? "spectating"
            : g.turnId === viewerId
              ? "mine"
              : "opponent";
  const last = g.moves.at(-1);
  const lastMove = !last ? "아직 없음" : last.pass ? "패스" : coordinate(last.to!);
  const pass = g.phase === "playing" && (g.type === "go" || g.legalMoves.some(m => m.pass)) && (
    <button type="button" disabled={!canMove || !g.legalMoves.some(m => m.pass)} onClick={() => { if (canMove && g.legalMoves.some(m => m.pass)) void move({ pass: true }); }}>
      <SkipForward size={21} aria-hidden="true" /><span>{passLabel}</span>
    </button>
  );
  const scoringActions = g.phase !== "finished" && actions;
  return (
    <MatchRoomShell
      room={room}
      players={g.players}
      playerLabels={labels}
      turnId={g.turnId}
      finished={g.phase === "finished"}
      summary={
        <>
          <div className="match-move-count"><span>진행 수</span><strong aria-live="polite">{g.moves.length}<small>수</small></strong></div>
          <div className="match-last-move"><span><Target size={13} aria-hidden="true" /> 마지막 착수</span><strong>{lastMove}</strong></div>
          <BoardElapsed key={g.id} startedAt={g.startedAt} finishedAt={g.finishedAt} />
        </>
      }
      menuActions={pass}
      boardActions={scoringActions}
      canResign={
        player &&
        g.phase !== "finished" &&
        !pending &&
        status === "connected" &&
        !paused
      }
      onResign={() => client.boardResign(g.id)}
      history={
        <div className="board-move-history">
          <ol>
            {g.moves.map((m, i) => (
              <li key={i}>
                {i + 1}.{" "}
                {m.pass
                  ? "패스"
                  : `${m.from === undefined ? "" : `${coordinate(m.from)} → `}${coordinate(m.to!)}${m.promotion ? ` (${m.promotion.toUpperCase()})` : ""}`}
              </li>
            ))}
          </ol>
          {!g.moves.length && <p>아직 둔 수가 없어요.</p>}
        </div>
      }
    >
      <section
        className="board-match"
        data-game={g.type}
        data-turn={turnState}
      >
        <div className="board-match-main">
          <div className="board-table">
            <div
              className="board-coordinate-files"
              aria-hidden="true"
              style={{ gridTemplateColumns: `repeat(${g.width},1fr)` }}
            >
              {cells.slice(0, g.width).map((i) => (
                <span key={i}>{files[i % g.width]}</span>
              ))}
            </div>
            <div
              className="board-coordinate-ranks"
              aria-hidden="true"
              style={{ gridTemplateRows: `repeat(${g.height},1fr)` }}
            >
              {Array.from({ length: g.height }, (_, y) => (
                <span key={y}>{flipped ? y + 1 : g.height - y}</span>
              ))}
            </div>
            <div
              data-white={!pieces && match.ownSide === 1}
              className={`board-surface ${pieces ? "piece-board" : "stone-board"} ${g.type}`}
              style={{
                gridTemplateColumns: `repeat(${g.width},minmax(0,1fr))`,
                aspectRatio: `${g.width}/${g.height}`,
              }}
              role="group"
              aria-label={`${detail.label} 게임판`}
            >
              {children}
              {cells.map((i) => {
                const p = g.board[i],
                  x = i % g.width,
                  y = Math.floor(i / g.width),
                  last = g.moves.at(-1)?.to === i,
                  dead = g.deadStones?.includes(i);
                const label = pieces?.symbol(p);
                const pieceName = pieces
                  ? pieces.names[p.toLowerCase()]
                  : p === "b"
                    ? "흑돌"
                    : "백돌";
                const sideName = labels[p === p.toUpperCase() ? 0 : 1];
                return (
                  <button
                    key={i}
                    type="button"
                    className={`board-cell ${(x + y) % 2 ? "dark" : "light"}`}
                    data-selected={selected === i}
                    data-legal={canMove && destinations.has(i)}
                    data-last={last}
                    disabled={!(canMove || scoring)}
                    onClick={() => click(i)}
                    aria-label={`${coordinate(i)} ${p ? (pieces ? `${sideName} ${pieceName}` : pieceName) : "빈 칸"}`}
                    aria-pressed={selected === i}
                  >
                    {!pieces && (
                      <span className="board-intersection" aria-hidden="true" />
                    )}
                    {p && (
                      <span
                        className={`board-piece ${pieces ? (p === p.toUpperCase() ? "first" : "second") : p === "b" ? "black" : "white"}`}
                        data-kind={p.toLowerCase()}
                        data-dead={dead}
                        aria-hidden="true"
                      >
                        {label}
                      </span>
                    )}
                    {!p && canMove && destinations.has(i) && (
                      <span className="board-legal-dot" />
                    )}
                    {(flipped ? y === 0 : y === g.height - 1) && (
                      <small className="board-file">
                        {files[x]}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
            <div
              className="board-turn-caption"
              role="status"
              aria-live="polite"
            >
              <i aria-hidden="true" />
              {g.phase === "finished"
                ? "대국 종료"
                : g.phase === "scoring"
                  ? "사석 확인 · 계가 중"
                  : paused || status !== "connected"
                    ? "연결 복구 대기"
                    : !player
                      ? "관전 중"
                      : g.turnId === viewerId
                        ? "내 차례 · 착수해 주세요"
                        : "상대 차례"}
              {g.check && g.phase === "playing" && <b className="board-check">{g.type === "janggi" ? "장군" : "체크"}</b>}
            </div>
          </div>
          {(pass || scoringActions) && <div className="board-mobile-actions">{pass}{scoringActions}</div>}
          {info}
        </div>
        {dialog}
        <GameResultDialog
          gameId={g.id}
          finished={g.phase === "finished" && status === "connected"}
          players={g.players}
          winnerIds={g.winnerId ? [g.winnerId] : []}
          result={g.result}
          room={room}
          viewerId={viewerId}
          canReturn={!pending && status === "connected"}
          onReturn={client.returnToRoom}
        >
          {g.score && (
            <div className="game-result-summary">
              흑 {g.score[0]} · 백 {g.score[1]}
              {scoreSuffix}
              <br />총 {g.moves.length}수
            </div>
          )}
        </GameResultDialog>
      </section>
    </MatchRoomShell>
  );
}

