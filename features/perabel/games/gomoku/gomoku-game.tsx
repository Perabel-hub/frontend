"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Ellipsis } from "lucide-react";
import { useGameActions, useGameSelector } from "@/features/perabel/shared/room-provider";
import { useView3D } from "@/features/perabel/shared/use-view-3d";
import { useTouchDevice } from "@/features/perabel/shared/use-touch-device";
import { RoomAvatar, RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { SideChat } from "@/features/perabel/room/side-chat";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { View3DMenu } from "@/features/perabel/shared/view-3d-menu";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { memberName, type GameRoom, type GomokuView } from "@/features/perabel/shared/types";
import { createDesk, type DeskButton } from "@/features/perabel/games/table/desk";
import { GomokuDesk } from "@/features/perabel/games/gomoku/gomoku-desk";
import { GomokuBoard } from "@/features/perabel/games/gomoku/gomoku-board";
import { GomokuPlayerPanel } from "@/features/perabel/games/gomoku/gomoku-player-panel";
import { GomokuSummary } from "@/features/perabel/games/gomoku/gomoku-summary";
import { GomokuActions } from "@/features/perabel/games/gomoku/gomoku-actions";
import { GomokuDialogs } from "@/features/perabel/games/gomoku/gomoku-dialogs";
import { GomokuReconnectDialog } from "@/features/perabel/games/gomoku/gomoku-reconnect-dialog";
import { gomokuPermissions, type GomokuPanel } from "@/features/perabel/games/gomoku/gomoku-permissions";
import { useGomokuTurnExpired } from "@/features/perabel/games/gomoku/use-gomoku-clock";
import "@/features/perabel/games/gomoku/gomoku.css";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotionPreference(listener: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const prefersReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;
const serverMotionPreference = () => true;

export const GomokuGame = memo(function GomokuGame({ room, game }: { room: GameRoom; game: GomokuView }) {
  const t = useTranslation();
  const client = useGameActions();
  const viewerId = useGameSelector((state) => state.viewerId);
  const pending = useGameSelector((state) => state.pending);
  const status = useGameSelector((state) => state.status);
  const { profile } = useRoomProfile();
  const reduced = useReducedMotion();
  const [drawer, setDrawer] = useState<"menu" | null>(null);
  const [sequence, setSequence] = useState<{ phase: GomokuView["phase"]; enabled: boolean } | null>(null);
  // Reopening an already finished game shows its result immediately; only a live finish animates.
  const [revealedResult, setRevealedResult] = useState<string | null>(() => game.phase === "finished" ? game.id : null);
  const reduceWinMotion = useSyncExternalStore(subscribeMotionPreference, prefersReducedMotion, serverMotionPreference);
  const celebrating = !reduceWinMotion && game.phase === "finished" && !!game.winnerId &&
    game.winningCells.length >= 5 && revealedResult !== game.id;
  useEffect(() => {
    if (!celebrating) return;
    const timeout = setTimeout(() => setRevealedResult(game.id), 1650);
    return () => clearTimeout(timeout);
  }, [celebrating, game.id]);
  const numbers = !celebrating && (sequence?.phase === game.phase ? sequence.enabled : game.phase === "finished");
  const setNumbers = (enabled: boolean) => setSequence({ phase: game.phase, enabled });
  const [panel, setPanel] = useState<GomokuPanel | null>(null);
  const [resultDismissed, setResultDismissed] = useState(false);
  const confirmPlacement = useTouchDevice();
  // Gomoku is the first game played in 3D unless the player chose otherwise.
  const view3d = useView3D(true);
  const [desk] = useState(createDesk);
  const controls = useRef<HTMLElement>(null);
  const paused = Object.keys(room.disconnected ?? {}).length > 0;
  const turnExpired = useGomokuTurnExpired(game, paused);
  const permissions = gomokuPermissions(room, game, viewerId, status, pending, turnExpired);
  const closeMenu = useCallback(() => setDrawer(null), []);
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
    try { await client.gomokuDraw(game.id, game.moves.length, action, game.drawRequest?.id); setDrawer(null); setPanel(null); } catch { }
  }
  const size = game.size ?? 15;
  const placeStone = useCallback((index: number) => client.gomokuMove(game.id, index % size, Math.floor(index / size), game.moves.length), [client, game.id, game.moves.length, size]);
  function openPanel(next: GomokuPanel) {
    setDrawer(null);
    setPanel(next);
  }
  const canLeave = permissions.finished || room.hostId === viewerId;
  const deskButtons: DeskButton[] = [
    { id: "undo", icon: "undo", label: game.undoRequest?.playerId === viewerId ? t("요청 중") : t("무르기"), disabled: !permissions.canUndo, press: () => void undo("request") },
    { id: "draw", icon: "draw", label: game.drawRequest?.playerId === viewerId ? t("요청 중") : t("무승부"), disabled: !permissions.canDraw, press: () => void draw("request") },
    { id: "resign", icon: "resign", label: t("기권"), tone: "danger", disabled: !permissions.canResign, press: () => openPanel("resign") },
    { id: "numbers", icon: "numbers", label: t("수순"), half: true, minor: true, on: numbers, press: () => setNumbers(!numbers) },
    { id: "watch", icon: "watch", label: `${t("관전")} ${room.spectatorIds?.length ?? 0}`, half: true, minor: true, press: () => controls.current?.querySelector<HTMLButtonElement>(".game-spectators-button")?.click() },
    ...canLeave ? [{ id: "leave", icon: "leave" as const, label: t("대기실로"), minor: true, disabled: !permissions.canReturn, press: () => { if (permissions.finished) void returnToRoom(); else openPanel("return"); } }] : [],
  ];
  const actions = <GomokuActions
    room={room}
    game={game}
    viewerId={viewerId}
    permissions={permissions}
    numbers={numbers}
    onNumbersChange={setNumbers}
    view3d={view3d}
    openPanel={openPanel}
    undo={undo}
    draw={draw}
    returnToRoom={returnToRoom}
  />;
  return (
    <RoomIdentity value={identity}>
      <motion.section
        className="gm-game"
        data-has-desk
        data-my-turn={permissions.myTurn && status === "connected"}
        data-turn={permissions.finished ? "finished" : permissions.connectionBlocked ? "paused" : permissions.spectator ? "spectating" : permissions.myTurn ? "mine" : "opponent"}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <header className="gm-mobile-header">
          <h2 className="gm-mobile-room-title" title={room.name}>{room.name}</h2>
          <nav className="gm-mobile-toolbar" aria-label={t("오목 도구")}>
          <View3DMenu view3d={view3d} onReset={desk.resetView} onOpen={closeMenu} />
          <MobileRoomChat room={room} onOpen={closeMenu} />

            <button
              type="button"
              aria-label={t("더보기")}
              aria-haspopup="dialog"
              aria-expanded={drawer === "menu"}
              aria-controls={drawer === "menu" ? "gm-menu-drawer" : undefined}
              onClick={() => setDrawer(drawer === "menu" ? null : "menu")}
            >
              <Ellipsis size={21} aria-hidden="true" />
            </button>
          </nav>
        </header>
        <aside ref={controls} className="gm-controls" aria-label={t("대국 정보와 메뉴")}>
          <header className="gm-controls-heading">
            <h2>{room.name}</h2>
          </header>
          <div className="gm-match-overview" role="group" aria-label={t("대국 현황")}>
            <GomokuPlayerPanel room={room} game={game} viewerId={viewerId} ownName={profile.name} status={status} />
            <GomokuSummary game={game} />
          </div>
          <div className="gm-desktop-actions">{actions}</div>
        </aside>
        <GomokuBoard
          game={game}
          canPlay={permissions.canPlay}
          numbers={numbers}
          view3d={view3d}
          desk={desk}
          onReview={permissions.finished && resultDismissed ? () => void returnToRoom() : null}
          canReview={permissions.canReturn}
          ownSide={game.players.indexOf(viewerId)}
          celebrating={celebrating}
          confirmPlacement={confirmPlacement}
          showPlacement={!permissions.spectator && !permissions.finished}
          reviewAction={permissions.finished && resultDismissed && (
            <button type="button" className="gm-place-button" disabled={!permissions.canReturn}
              onClick={() => void returnToRoom()}>{t("대기실로 돌아가기")}</button>
          )}
          onMove={placeStone}
        />
        <SideChat room={room} glass={view3d.enabled}>
          <View3DMenu view3d={view3d} onReset={desk.resetView} />
        </SideChat>
        {/* Also there in 2D: it measures the play time from when the match arrived. */}
        <GomokuDesk desk={desk} room={room} game={game} viewerId={viewerId} profile={profile} connected={status === "connected"} buttons={deskButtons} />
        {drawer && (!permissions.finished || resultDismissed) && <RoomDrawer id="gm-menu-drawer" title={t("더보기")} showHeading={false} onClose={closeMenu}>
          <div className="gm-drawer-menu">
            <div className="gm-drawer-room"><strong>{room.name}</strong></div>
            <ul className="gm-drawer-players" aria-label={t("대국 플레이어")}>
              {game.players.map((id, index) => <li key={id} data-player-id={id}><RoomAvatar id={id} number={index + 1} /><strong title={name(id)}>{name(id)}</strong></li>)}
            </ul>
            {actions}
          </div>
        </RoomDrawer>}
        <GomokuDialogs
          game={game}
          viewerId={viewerId}
          client={client}
          pending={pending}
          status={status}
          permissions={permissions}
          panel={permissions.finished ? null : panel}
          setPanel={setPanel}
          resultDismissed={resultDismissed || celebrating}
          setResultDismissed={setResultDismissed}
          name={name}
          returnToRoom={returnToRoom}
          undo={undo}
          draw={draw}
        />
        {permissions.connectionBlocked && <GomokuReconnectDialog room={room} game={game} status={status} name={name} />}
      </motion.section>
    </RoomIdentity>
  );
});
