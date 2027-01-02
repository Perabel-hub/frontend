import { useTranslation } from "@/features/i18n/language-provider";
import { useState, type ReactNode } from "react";
import { createDesk } from "@/features/perabel/games/table/desk";
import { GoMatchOverview } from "@/features/perabel/games/go/go-match-overview";
import { gomokuElapsedMs } from "@/features/perabel/games/gomoku/gomoku-clock";
import { BottomBar } from "@/features/perabel/shared/bottom-bar";
import type { BoardMatchState } from "@/features/perabel/games/board/use-board-match";
import { Calculator, Undo2, Handshake } from "lucide-react";

import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import { BoardView as BoardPlace } from "@/features/perabel/games/board/board-view";
import type { MatchAction } from "@/features/perabel/shared/match-actions";
import { MatchRoomShell } from "@/features/perabel/shared/match-room-shell";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { BoardCallShow, BoardNotice } from "@/features/perabel/games/board/board-show";
import { useBoardCall } from "@/features/perabel/games/board/use-board-call";
import type { Board3DProps } from "@/features/perabel/games/board/board-3d";
import type { BoardView as MatchView } from "@/features/perabel/shared/types";
import { GameResultDialog, type Ending } from "@/features/perabel/shared/game-result-dialog";

/** A game that brings a table and an end of its own. Without it the board is the one that all board games share. */
export type OwnTable = {
  table: (scene: Board3DProps, view3d: ReturnType<typeof useView3D>) => ReactNode;
  /** What lies over the table while something is told. */
  shows?: ReactNode;
  /** The end is still being shown, so the result waits. */
  waiting: boolean;
  ending?: Ending;
  /** What the result adds about the end. */
  note?: ReactNode;
  /** The match as the players beside the board tell it. */
  overview?: MatchView;
  /** Stands for a moment at the place of the turn, above whose turn it is. */
  turnNote?: string;
  menuOptions?: ReactNode;
  /** The table itself tells of an attacked king, so nothing is called out over it. */
  calls?: boolean;
  /** Passing keeps its place among the buttons, also when it is not allowed. */
  passes?: boolean;
};

const columns = "ABCDEFGHJKLMNOPQRST";

type Props = {
  match: BoardMatchState;
  labels: [string, string];
  /** What the kinds of pieces are called; without them the board is played with stones. */
  pieceNames?: Record<string, string>;
  selected?: number | null;
  flipped?: boolean;
  destinations: Set<number | undefined>;
  click: (i: number) => void;
  actions?: ReactNode;
  info?: ReactNode;

  dialog?: ReactNode;
  /** How the points in the result were counted. */
  scoreNote?: string;
  passLabel?: string;
  /** Confirms the place that was chosen by touch, with a button on the table. */
  place?: MatchAction;
  own?: OwnTable;
};

export function BoardMatch({
  match,
  labels,
  pieceNames,
  selected = null,
  flipped = false,
  destinations,
  click,
  actions,
  info,

  dialog,
  scoreNote,
  passLabel = "한 수 쉼",
  place,
  own,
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
    move,
  } = match;
  const follow = useBoardCall(g), called = own?.calls ? { ...follow, call: null } : follow;
  const [notice, setNotice] = useState(0);
  const { threat } = called;
  const detail = gameDetails(g.type);
  const go = g.type === 'go';
  const undo = g.undoRequest;
  const draw = g.drawRequest;
  const agreement = undo ?? draw;
  const canAct = player && !pending && !paused && status === 'connected' && g.phase === 'playing';
  const coordinate = (i: number) =>
    `${columns[i % g.width]}${g.height - Math.floor(i / g.width)}`;
  const isChecked = (i: number) =>
    g.type === "janggi" && g.phase === "playing" && !!g.check && g.board[i] === (g.turnId === g.players[0] ? "K" : "k");
  function pieceAt(i: number) {
    const p = g.board[i];
    if (!p) return t("빈 칸");
    if (!pieceNames) return p === "b" ? t("흑돌") : t("백돌");
    return `${t(labels[p === p.toUpperCase() ? 0 : 1])} ${t(pieceNames[p.toLowerCase()] ?? "")}`;
  }
  function hintAt(i: number) {
    if (isChecked(i)) return t("장군");
    if (canMove && !go && destinations.has(i)) return g.board[i] ? t("잡을 수 있는 기물") : t("이동 가능");
    return g.board[i] && g.moves.at(-1)?.to === i ? t("마지막 착수") : "";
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
    ...(g.legalMoves.some(m => m.pass) || go || (own?.passes && g.phase === "playing") ? [{ kind: "pass" as const, label: t(passLabel),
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
  const scene: Board3DProps = {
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
    },
    describe: (i) => [`${coordinate(i)} ${pieceAt(i)}`, hintAt(i)].filter(Boolean).join(", "),
    onPick: click,
    desk,
  };
  return (
    <MatchRoomShell
      room={room}
      game={g}
      overview={<GoMatchOverview game={own?.overview ?? g} room={room} viewerId={viewerId} connected={status === "connected"} labels={labels} flipped={flipped} desk={desk} turnNote={own?.turnNote} />}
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
      menuOptions={own?.menuOptions}
    >
      <section
        className="board-match"
        data-game={g.type}
        data-phase={g.phase}
        data-turn={turnState}
      >
        {g.phase === "playing" && agreement && player && agreement.playerId !== viewerId && <GameDialog ask icon={request.icon} title={t(request.title)} onClose={() => answer(request.no)}>
          <p>{t(request.text)}</p>
          <div className="dialog-actions">
            <button className="secondary-button" disabled={!canAct} onClick={() => answer(request.no)}>{t("거절")}</button>
            <button className="primary-button" disabled={!canAct} onClick={() => answer(request.yes)}>{t("수락")}</button>
          </div>
        </GameDialog>}
        {dialog}
        {!own?.calls && <BoardCallShow game={g} state={called} names={pieceNames ?? {}} />}
        {own?.shows}
        {notice > 0 && <BoardNotice key={notice} onDone={() => setNotice(0)}>{t(g.turnId === viewerId ? "지금은 패스할 수 없어요." : "내 차례에 패스할 수 있어요.")}</BoardNotice>}
        <div className="board-match-main">
          {own ? own.table(scene, view3d) : <BoardPlace view3d={view3d} scene={scene} />}
          {(actions || info) && g.phase !== "finished" && <BottomBar>{info}{actions}</BottomBar>}
        </div>
        <GameResultDialog
          gameId={g.id}
          finished={g.phase === "finished" && !called.call && !own?.waiting && status === "connected"}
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
          ending={own?.ending}
          notes={labels.map((label) => t(label))}
        >
          {own?.note}
          {g.score && scoreNote && <small className="game-result-note">{t(scoreNote)}</small>}
        </GameResultDialog>
      </section>
    </MatchRoomShell>
  );
}
