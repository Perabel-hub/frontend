import type { ReactNode } from "react";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { SkipForward, Undo2, Handshake } from "lucide-react";
import type { BoardView } from "@/features/perabel/shared/types";

import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { MatchRoomShell } from "@/features/perabel/shared/match-room-shell";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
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
  overhead?: boolean;
  camera?: ReactNode;
  actions?: ReactNode;
  info?: ReactNode;

  dialog?: ReactNode;
  scoreSuffix?: string;
  passLabel?: string;
};

export function BoardMatch({
  match,
  labels,
  pieces,
  selected = null,
  flipped = false,
  destinations,
  click,
  children,
  overhead = false,
  camera,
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
  const go = g.type === 'go';
  const undo = g.undoRequest;
  const draw = g.drawRequest;
  const agreement = undo ?? draw;
  const canAct = player && !pending && !paused && status === 'connected' && g.phase === 'playing';
  const cells = Array.from({ length: g.board.length }, (_, i) =>
    flipped ? g.board.length - 1 - i : i,
  );
  const coordinate = (i: number) =>
    `${columns[i % g.width]}${g.height - Math.floor(i / g.width)}`;
  const turnState =
    g.phase === "finished"
      ? "finished"
      : g.phase === "setup" ? "setup" : g.phase === "scoring"
        ? "scoring"
        : paused || status !== "connected"
          ? "paused"
          : !player
            ? "spectating"
            : g.turnId === viewerId
              ? "mine"
              : "opponent";
  return (
    <MatchRoomShell
      room={room}
      players={g.players}
      playerLabels={labels}
      turnId={g.turnId}
      finished={g.phase === "finished"}
      summary={
        <>
          <strong>{g.moves.length}수</strong>
          <span>
            {g.check
              ? "체크 / 장군"
              : g.phase === "scoring"
                ? "사석 확인 · 계가"
                : g.phase === "finished"
                  ? "대국 종료"
                  : "대국 진행 중"}
          </span>
        </>
      }
      canResign={
        player &&
        g.phase !== "finished" &&
        !pending &&
        status === "connected" &&
        !paused
      }
      onResign={() => client.boardResign(g.id)}
      goGame={g}
      goMenu={<>
        {g.legalMoves.some(m => m.pass) && <button type="button" disabled={!canMove} onClick={() => void move({pass:true})}><SkipForward size={21} /><span>{passLabel}</span></button>}
        <button type="button" disabled={!canAct || !g.canUndo || !!agreement} onClick={() => void move({action:'undoRequest'})}><Undo2 size={21} /><span>{undo?.playerId === viewerId ? "응답 대기" : "무르기"}</span></button>
        {!go && <button type="button" disabled={!canAct || !!agreement} onClick={() => void move({action:"drawRequest"})}><Handshake size={21} /><span>{draw?.playerId === viewerId ? "응답 대기" : "무승부 요청"}</span></button>}
      </>}
      history={go ? undefined :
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
        data-overhead={overhead}
        data-turn={turnState}
      >
        {agreement && player && agreement.playerId !== viewerId && <GameDialog title={undo ? "무르기 요청" : "무승부 요청"} onClose={() => { if (canAct) void move({action:undo ? "undoReject" : "drawReject", requestId:agreement.requestId}); }}><p>{undo ? "상대방이 마지막 착수의 무르기를 요청했어요." : "상대방이 무승부를 요청했어요."}</p><div className="dialog-actions"><button className="secondary-button" disabled={!canAct} onClick={() => void move({action:undo ? "undoReject" : "drawReject", requestId:agreement.requestId})}>거절</button><button className="primary-button" disabled={!canAct} onClick={() => void move({action:undo ? "undoAccept" : "drawAccept", requestId:agreement.requestId})}>수락</button></div></GameDialog>}
        <div className="board-match-main">
          {g.phase === "setup" && <div className="board-setup" role="status">
            {player && !g.setupReady?.includes(viewerId) ? <>
              <strong>장기 포진 선택</strong>
              <div className="board-formations">{["상마 마상", "마상 마상", "상마 상마", "마상 상마"].map((label, formation) => <button key={formation} type="button" className="secondary-button" disabled={pending || paused || status !== "connected"} onClick={() => void move({action:"setup", formation})}>{label}</button>)}</div>
            </> : <strong>{player ? "상대방의 포진 선택을 기다리는 중" : "참가자의 포진 선택을 기다리는 중"}</strong>}
            <span>{g.setupReady?.length ?? 0}/2 준비 완료</span>
          </div>}
          {camera}
          <div className="board-table">
            <div
              className="board-coordinate-files"
              aria-hidden="true"
              style={{ gridTemplateColumns: `repeat(${g.width},1fr)` }}
            >
              {cells.slice(0, g.width).map((i) => (
                <span key={i}>{columns[i % g.width]}</span>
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
                  last = !!p && g.moves.at(-1)?.to === i,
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
                    data-legal={!go && canMove && destinations.has(i)}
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
                    {!go && !p && canMove && destinations.has(i) && (
                      <span className="board-legal-dot" />
                    )}
                    {(flipped ? y === 0 : y === g.height - 1) && (
                      <small className="board-file">
                        {columns[x]}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
            {!go && <div
              className="board-turn-caption"
              role="status"
              aria-live="polite"
            >
              <i aria-hidden="true" />
              {g.phase === "finished"
                ? "대국 종료"
                : g.phase === "setup" ? "포진 선택 중" : g.phase === "scoring"
                  ? "사석 확인 · 계가 중"
                  : paused || status !== "connected"
                    ? "연결 복구 대기"
                    : !player
                      ? "관전 중"
                      : g.turnId === viewerId
                        ? "내 차례 · 착수해 주세요"
                        : "상대 차례 · 판을 살펴보세요"}
            </div>}
          </div>
          <div className="board-match-actions">
            {g.phase !== "finished" && (
              <>
                {actions}
              </>
            )}
            {!player && <span className="board-spectator-label">관전 중</span>}
          </div>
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
