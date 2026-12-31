import { useTranslation } from "@/features/i18n/language-provider";
import { useState, type PointerEvent, type ReactNode } from "react";
import { createDesk } from "@/features/perabel/games/table/desk";
import { GoMatchOverview } from "@/features/perabel/games/go/go-match-overview";
import { gomokuElapsedMs } from "@/features/perabel/games/gomoku/gomoku-clock";
import { BottomBar } from "@/features/perabel/shared/bottom-bar";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { Calculator, Undo2, Handshake } from "lucide-react";
import type { BoardView } from "@/features/perabel/shared/types";

import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import { BoardView as BoardPlace } from "@/features/perabel/games/board/board-view";
import type { MatchAction } from "@/features/perabel/shared/match-actions";
import { MatchRoomShell } from "@/features/perabel/shared/match-room-shell";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { BoardCallShow, BoardNotice, GoCountShow } from "@/features/perabel/games/board/board-show";
import { useBoardCall } from "@/features/perabel/games/board/use-board-call";
import { useGoCount } from "@/features/perabel/games/go/use-go-count";
import { GameResultDialog } from "@/features/perabel/shared/game-result-dialog";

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
  pieces?: { names: Record<string, string>; symbol: (code: string) => ReactNode };
  selected?: number | null;
  flipped?: boolean;
  destinations: Set<number | undefined>;
  click: (i: number) => void;
  children: ReactNode;
  overhead?: boolean;
  placement?: { drag: (event: PointerEvent<HTMLDivElement>) => void; cancel: () => void };
  actions?: ReactNode;
  info?: ReactNode;

  dialog?: ReactNode;
  /** How the points in the result were counted. */
  scoreNote?: string;
  passLabel?: string;
  /** Confirms the place that was chosen by touch. */
  place?: MatchAction;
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
  placement,
  actions,
  info,

  dialog,
  scoreNote,
  passLabel = "한 수 쉼",
  place,
}: Props) {
  const t = useTranslation();
  const view3d = useView3D();
  const [desk] = useState(createDesk);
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
  const called = useBoardCall(g), count = useGoCount(g);
  const [notice, setNotice] = useState(0);
  const { threat } = called;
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
  const isChecked = (i: number) =>
    g.type === "janggi" && g.phase === "playing" && !!g.check && g.board[i] === (g.turnId === g.players[0] ? "K" : "k");
  function pieceAt(i: number) {
    const p = g.board[i];
    if (!p) return t("빈 칸");
    if (!pieces) return p === "b" ? t("흑돌") : t("백돌");
    return `${t(labels[p === p.toUpperCase() ? 0 : 1])} ${t(pieces.names[p.toLowerCase()] ?? "")}`;
  }
  const counting = draw?.kind === "score", waited = g.drawLocked?.includes(viewerId);
  const request = undo ? { icon: <Undo2 />, title: "무르기 요청", text: "상대방이 마지막 착수의 무르기를 요청했어요.", no: "undoReject", yes: "undoAccept" }
    : counting ? { icon: <Calculator />, title: "계가 요청", text: "상대방이 여기서 멈추고 집을 세자고 요청했어요. 수락하면 사석을 정리한 뒤 결과를 확인해요.", no: "drawReject", yes: "drawAccept" }
    : { icon: <Handshake />, title: "무승부 요청", text: "상대방이 무승부를 요청했어요.", no: "drawReject", yes: "drawAccept" };
  const answer = (action: string) => { if (canAct) void move({ action, requestId: agreement?.requestId }); };
  const late = waited ? t("한 수를 더 둔 뒤 다시 요청할 수 있어요.") : undefined;
  const offers: MatchAction[] = [
    ...(place ? [place] : []),
    { kind: "undo", label: t("무르기 요청"), asked: undo?.playerId === viewerId, disabled: !canAct || !g.canUndo || !!agreement, onPress: () => void move({ action: "undoRequest" }) },
    ...(g.legalMoves.some(m => m.pass) || go ? [{ kind: "pass" as const, label: t(passLabel), 
      // In Go the button does not flicker with every turn: out of turn it says when it can be used.
      disabled: go ? !player || g.phase !== "playing" : !canMove || !!agreement || !g.legalMoves.some(m => m.pass),
      onPress: () => { if (canMove) void move({ pass: true }); else setNotice(notice + 1); } }] : []),
    // Reversi always counts to a result, so it has no draw to agree on.
    ...(g.type === "othello" ? [] : [{ kind: "draw" as const, label: t("무승부 요청"), asked: !counting && draw?.playerId === viewerId, title: late, disabled: !canAct || !!agreement || !!waited, onPress: () => void move({ action: "drawRequest" }) }]),
    ...(go ? [{ kind: "score" as const, label: t("계가 요청"), asked: counting && draw?.playerId === viewerId, title: late, disabled: !canAct || !!agreement || !!waited || !g.moves.length, onPress: () => void move({ action: "scoreRequest" }) }] : []),
  ];
  const last = g.moves.at(-1);
  const turnState =
    g.phase === "finished"
      ? "finished"
      : g.phase === "setup" ? "setup" : g.phase === "scoring"
        ? "scoring"
        : paused || status !== "connected"
          ? "paused"
          : !player
            ? "spectating"
            : agreement ? "waiting" : g.turnId === viewerId
              ? "mine"
              : "opponent";
  return (
    <MatchRoomShell
      room={room}
      game={g}
      overview={<GoMatchOverview game={g} room={room} viewerId={viewerId} connected={status === "connected"} labels={labels} flipped={flipped} desk={desk} />}
      canResign={
        player &&
        g.phase !== "finished" &&
        !pending &&
        status === "connected" &&
        !paused
      }
      onResign={player ? () => client.boardResign(g.id) : undefined}
      view3d={view3d}
      desk={desk}
      actions={player ? offers : []}
    >
      <section
        className="board-match"
        data-game={g.type}
        data-phase={g.phase}
        data-overhead={overhead}
        data-turn={turnState}
      >
        {g.phase === "playing" && agreement && player && agreement.playerId !== viewerId && <GameDialog icon={request.icon} title={t(request.title)} onClose={() => answer(request.no)}>
          <p>{t(request.text)}</p>
          <div className="dialog-actions">
            <button className="secondary-button" disabled={!canAct} onClick={() => answer(request.no)}>{t("거절")}</button>
            <button className="primary-button" disabled={!canAct} onClick={() => answer(request.yes)}>{t("수락")}</button>
          </div>
        </GameDialog>}
        {dialog}
        <BoardCallShow game={g} state={called} names={pieces?.names ?? {}} />
        <GoCountShow game={g} room={room} count={count} />
        {notice > 0 && <BoardNotice key={notice} onDone={() => setNotice(0)}>{t(g.turnId === viewerId ? "지금은 패스할 수 없어요." : "내 차례에 패스할 수 있어요.")}</BoardNotice>}
        <div className="board-match-main">
          <BoardPlace view3d={view3d} scene={{
            game: g.type,
            width: g.width,
            height: g.height,
            flipped,
            columns,
            label: `${t(detail.label)} ${t("게임판")}`,
            state: {
              board: g.board,
              moves: g.moves.length,
              last: last?.to,
              from: last?.from,
              own: match.ownSide === 0 || match.ownSide === 1 ? match.ownSide : null,
              canPlace: canMove,
              selected,
              hints: !go && canMove ? [...destinations].filter((i) => i !== undefined) : [],
              check: threat?.king,
              // A mate that ended the match stays explained on the board.
              threat: threat && (called.call || g.phase === "finished") ? { king: threat.king, attackers: threat.attackers, escapes: called.call && called.step < 2 ? [] : threat.escapes } : undefined,
              captures: g.captures,
              dead: g.deadStones,
              ...count.scene,
            },
            describe: (i) => `${coordinate(i)} ${pieceAt(i)}`,
            onPick: click,
            desk,
          }}><div className="board-table">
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
              data-placement={!!placement}
              onPointerDown={placement?.drag}
              onPointerMove={placement?.drag}
              onPointerUp={placement?.drag}
              onPointerCancel={placement?.cancel}
              data-white={!pieces && match.ownSide === 1}
              className={`board-surface ${pieces ? "piece-board" : "stone-board"} ${g.type}`}
              style={{ gridTemplateColumns: `repeat(${g.width},minmax(0,1fr))` }}
              role="group"
              aria-label={`${t(detail.label)} ${t("게임판")}`}
            >
              {children}
              {cells.map((i) => {
                const p = g.board[i],
                  x = i % g.width,
                  y = Math.floor(i / g.width),
                  last = !!p && g.moves.at(-1)?.to === i,
                  dead = g.deadStones?.includes(i);
                const label = p && pieces?.symbol(p);
                const checked = isChecked(i);
                const hint = checked ? t("장군")
                  : canMove && !go && destinations.has(i) ? (p ? t("잡을 수 있는 기물") : t("이동 가능"))
                  : last ? t("마지막 착수") : "";
                return (
                  <button
                    key={i}
                    type="button"
                    className={`board-cell ${(x + y) % 2 ? "dark" : "light"}`}
                    data-selected={selected === i}
                    data-legal={!go && canMove && destinations.has(i)}
                    data-last={last}
                    data-check={checked}
                    data-capture={!!p && canMove && destinations.has(i)}
                    disabled={!(canMove || scoring)}
                    onClick={(event) => {
                      // A short drag may synthesize a click at the initial contact point.
                      // Pointer capture already resolved the final touch or pen location.
                      if (placement && event?.detail && (event.nativeEvent as globalThis.PointerEvent).pointerType !== "mouse") return;
                      click(i);
                    }}
                    aria-label={`${coordinate(i)} ${pieceAt(i)}${hint ? `, ${hint}` : ""}`}
                    aria-pressed={selected === i}
                  >
                    {go && selected === i && <span className={`board-piece board-preview ${match.ownSide === 1 ? "white" : "black"}`} aria-hidden="true" />}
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
                  </button>
                );
              })}
            </div>
          </div></BoardPlace>
          {(actions || info) && g.phase !== "finished" && <BottomBar onDesk={!!place && g.phase === "playing"}>{info}{actions}</BottomBar>}
        </div>
        <GameResultDialog
          gameId={g.id}
          finished={g.phase === "finished" && !called.call && !count.showing && status === "connected"}
          players={g.players}
          winnerIds={g.winnerId ? [g.winnerId] : []}
          result={g.result}
          room={room}
          viewerId={viewerId}
          canReturn={!pending && status === "connected"}
          onReturn={client.returnToRoom}
          playedMs={gomokuElapsedMs(g, g.finishedAt ?? 0)}
          moves={g.moves.length}
          scores={g.score}
          notes={labels.map((label) => t(label))}
        >
          {g.score && scoreNote && <small className="game-result-note">{t(scoreNote)}</small>}
        </GameResultDialog>
      </section>
    </MatchRoomShell>
  );
}
