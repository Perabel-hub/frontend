"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useGameActions, useGameSelector } from "@/features/perabel/shared/room-provider";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import { useTouchDevice } from "@/features/perabel/shared/use-touch-device";
import { RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { DeskActions, type MatchAction } from "@/features/perabel/shared/match-actions";
import { MatchTools } from "@/features/perabel/shared/match-tools";
import { ReconnectDialog } from "@/features/perabel/shared/reconnect-dialog";
import { isBot, matchPaused, memberName, type GameRoom, type GomokuView } from "@/features/perabel/shared/types";
import { createDesk } from "@/features/perabel/games/table/desk";
import { GomokuDesk } from "@/features/perabel/games/gomoku/gomoku-desk";
import { GomokuBoard } from "@/features/perabel/games/gomoku/gomoku-board";
import { GomokuPlayerPanel } from "@/features/perabel/games/gomoku/gomoku-player-panel";
import { GomokuSummary } from "@/features/perabel/games/gomoku/gomoku-summary";
import { GomokuActions } from "@/features/perabel/games/gomoku/gomoku-actions";
import { gomokuCoordinate } from "@/features/perabel/games/gomoku/gomoku-format";
import { gomokuElapsedMs } from "@/features/perabel/games/gomoku/gomoku-clock";
import { GameResultDialog } from "@/features/perabel/shared/game-result-dialog";
import { GomokuDialogs } from "@/features/perabel/games/gomoku/gomoku-dialogs";
import { gomokuPermissions, type GomokuPanel } from "@/features/perabel/games/gomoku/gomoku-permissions";
import { useGomokuTurnExpired } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import { gomokuEnding, resultAfter } from "@/features/perabel/games/gomoku/gomoku-timing";
import { useGomokuMotion } from "@/features/perabel/games/gomoku/use-gomoku-shows";
import { useGomokuPractice } from "@/features/perabel/games/gomoku/use-gomoku-practice";
import { useGomokuSound } from "@/features/perabel/games/gomoku/use-gomoku-sound";
import "@/features/perabel/games/gomoku/gomoku.css";

export const GomokuGame = memo(function GomokuGame({ room, game }: { room: GameRoom; game: GomokuView }) {
  const t = useTranslation();
  const client = useGameActions();
  const viewerId = useGameSelector((state) => state.viewerId);
  const pending = useGameSelector((state) => state.pending);
  const status = useGameSelector((state) => state.status);
  const { profile } = useRoomProfile();
  const reduced = useReducedMotion();
  const [sequence, setSequence] = useState<{ phase: GomokuView["phase"]; enabled: boolean } | null>(null);
  // Reopening an already finished game shows its result immediately; only a live finish animates.
  const [revealedResult, setRevealedResult] = useState<string | null>(() => game.phase === "finished" ? game.id : null);
  const moving = useGomokuMotion(), sound = useGomokuSound();
  // Marked rows are a hint, so people who play each other never see them.
  const practising = game.players.some(isBot), practice = useGomokuPractice() && practising;
  const ending = gomokuEnding(game), celebrating = moving && !!ending && revealedResult !== game.id;
  useEffect(() => {
    if (!celebrating || !ending) return;
    const timeout = setTimeout(() => setRevealedResult(game.id), resultAfter[ending]);
    return () => clearTimeout(timeout);
  }, [celebrating, ending, game.id]);
  const numbers = !celebrating && (sequence?.phase === game.phase ? sequence.enabled : game.phase === "finished");
  const setNumbers = (enabled: boolean) => setSequence({ phase: game.phase, enabled });
  const [panel, setPanel] = useState<GomokuPanel | null>(null);
  const confirmPlacement = useTouchDevice();
  const view3d = useView3D();
  const [desk] = useState(createDesk);
  const [chosen, setChosen] = useState<number | null>(null);
  const paused = matchPaused(room);
  const turnExpired = useGomokuTurnExpired(game, paused);
  const permissions = gomokuPermissions(room, game, viewerId, status, pending, turnExpired);
  const identity = useMemo(() => ({ viewerId, profile, profiles: room.memberProfiles }), [viewerId, profile, room.memberProfiles]);
  const name = (id: string) => memberName(room, id, viewerId, profile.name);
  // GameClient owns request errors; the room displays them in its shared alert.
  async function undo(action: "request" | "accept" | "reject") {
    if (action === "request" ? !permissions.canUndo : !permissions.canAnswerUndo) return;
    try { await client.gomokuUndo(game.id, game.moves.length, action); } catch { }
  }
  async function returnToRoom() {
    if (!permissions.canReturn) return;
    try {
      if (permissions.finished) await client.returnToRoom();
      else await client.stopGame();
      setPanel(null);
    } catch { }
  }
  async function draw(action: "request" | "accept" | "reject") {
    if (action === "request" ? !permissions.canDraw : !permissions.canAnswerDraw) return;
    try { await client.gomokuDraw(game.id, game.moves.length, action, game.drawRequest?.id); setPanel(null); } catch { }
  }
  const size = game.size ?? 15;
  const placeStone = useCallback((index: number) => client.gomokuMove(game.id, index % size, Math.floor(index / size), game.moves.length), [client, game.id, game.moves.length, size]);
  const actions: MatchAction[] = permissions.spectator ? [] : [
    // Touching the board only chooses a place, which this confirms.
    ...(confirmPlacement ? [{ kind: "place" as const, label: chosen === null ? t("착수") : `${gomokuCoordinate(chosen % size, Math.floor(chosen / size), size)} ${t("착수")}`,
      disabled: chosen === null || !permissions.canPlay, onPress: () => { if (chosen !== null) void placeStone(chosen).catch(() => {}); } }] : []),
    { kind: "undo", label: t("무르기 요청"), asked: game.undoRequest?.playerId === viewerId, disabled: !permissions.canUndo,
      title: !game.allowUndo ? t("이 방은 무르기를 허용하지 않습니다.") : t("상대에게 무르기를 요청합니다."), onPress: () => void undo("request") },
    { kind: "draw", label: t("무승부 요청"), asked: game.drawRequest?.playerId === viewerId, disabled: !permissions.canDraw,
      title: game.drawLocked?.includes(viewerId) ? t("한 수를 더 둔 뒤 다시 요청할 수 있어요.") : undefined, onPress: () => void draw("request") },
    { kind: "resign", label: t("기권"), disabled: !permissions.canResign, onPress: () => setPanel("resign") },
  ];
  const menu = <GomokuActions
    room={room}
    viewerId={viewerId}
    permissions={permissions}
    practising={practising}
    numbers={numbers}
    onNumbersChange={setNumbers}
    openPanel={setPanel}
    actions={actions}
    returnToRoom={returnToRoom}
  />;
  return (
    <RoomIdentity value={identity}>
      <motion.section
        className="gm-game"
        data-my-turn={permissions.myTurn && status === "connected"}
        data-turn={permissions.finished ? "finished" : permissions.connectionBlocked ? "paused" : permissions.spectator ? "spectating" : permissions.myTurn ? "mine" : "opponent"}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <MatchTools room={room} players={game.players} name={name} view3d={view3d} menu={menu} />
        <aside className="gm-controls" aria-label={t("대국 정보")}>
          <div className="gm-match-overview" role="group" aria-label={t("대국 현황")}>
            <h2>{room.name}</h2>
            <GomokuPlayerPanel room={room} game={game} viewerId={viewerId} ownName={profile.name} status={status} />
            <GomokuSummary game={game} />
          </div>
        </aside>
        <DeskActions desk={desk} actions={actions} />
        <GomokuBoard
          game={game}
          canPlay={permissions.canPlay}
          numbers={numbers}
          view3d={view3d}
          desk={desk}
          sound={sound}
          mine={permissions.myTurn}
          practice={practice}
          calm={!moving}
          ownSide={game.players.indexOf(viewerId)}
          confirmPlacement={confirmPlacement}
          onChoose={setChosen}
          onMove={placeStone}
        />
        <GomokuDesk desk={desk} room={room} game={game} viewerId={viewerId} profile={profile} sound={sound} connected={status === "connected"} />
        <GomokuDialogs
          game={game}
          viewerId={viewerId}
          client={client}
          pending={pending}
          status={status}
          permissions={permissions}
          panel={permissions.finished ? null : panel}
          setPanel={setPanel}
          returnToRoom={returnToRoom}
          undo={undo}
          draw={draw}
        />
        <GameResultDialog
          gameId={game.id}
          finished={permissions.finished && !celebrating && status === "connected"}
          players={game.players}
          winnerIds={game.winnerId ? [game.winnerId] : []}
          result={game.result}
          room={room}
          viewerId={viewerId}
          canReturn={permissions.canReturn}
          onReturn={returnToRoom}
          playedMs={gomokuElapsedMs(game, game.finishedAt ?? 0)}
          moves={game.moves.length}
          notes={[t("흑"), t("백")]}
          ending={ending ?? undefined}
        />
        {(permissions.connectionBlocked || status !== "connected") && <ReconnectDialog room={room} game={game} status={status} name={name} />}
      </motion.section>
    </RoomIdentity>
  );
});
