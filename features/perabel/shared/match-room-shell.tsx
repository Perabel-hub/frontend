"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { useCallback, useState, type ReactNode } from "react";
import { Ellipsis, Flag } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";

import { memberName, type GameRoom, type BoardView, type TableGameView } from "@/features/perabel/shared/types";
import { RoomAvatar, RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { MatchMenu } from "@/features/perabel/shared/match-menu";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import { GoMatchOverview } from "@/features/perabel/games/go/go-match-overview";
import "@/features/perabel/games/gomoku/gomoku.css";
import "@/features/perabel/shared/match-room-shell.css";

type Props = {
  room: GameRoom;
  game: BoardView | TableGameView;
  /** Replaces the two players of a board game. */
  overview?: ReactNode;
  playerLabels: string[];
  children: ReactNode;
  onResign?: () => Promise<unknown>;
  canResign?: boolean;
  resignNote?: string;
  menuActions: ReactNode;
  view3d: View3D;
};

export function MatchRoomShell({ room, game, playerLabels, children, overview, onResign, canResign = false, resignNote = "기권하면 상대방의 승리로 대국이 종료됩니다.", menuActions, view3d }: Props) {
  const t = useTranslation();
  const finished = game.phase === "finished";
  const { client, viewerId, pending, status } = useGameClient();
  const { profile } = useRoomProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState<"return" | "resign" | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const host = room.hostId === viewerId;
  const connected = status === "connected";
  const paused = Object.keys(room.disconnected ?? {}).length > 0 || !connected;
  const canReturn = !pending && connected && (finished || (host && !paused));
  const name = (id: string) => memberName(room, id, viewerId, profile.name);
  function openPanel(next: typeof panel) {
    setMenuOpen(false);
    setPanel(next);
  }
  async function returnToRoom() {
    if (!canReturn) return;
    try {
      if (finished) await client.returnToRoom();
      else await client.stopGame();
      setPanel(null);
    } catch { /* The shared room alert displays command failures. */ }
  }
  const menu = (
    <MatchMenu room={room} view3d={view3d} showReturn={finished || host} canReturn={canReturn}
      onReturn={() => { if (finished) void returnToRoom(); else openPanel("return"); }}>
      {menuActions}
      {onResign && <button type="button" className="gm-surrender" disabled={!canResign} onClick={() => openPanel("resign")}><Flag size={21} aria-hidden="true" /><span>{t("기권")}</span></button>}
    </MatchMenu>
  );
  return <RoomIdentity value={{ viewerId, profile, profiles: room.memberProfiles }}>
    <section className="gm-game" data-game={room.gameType}>
      <header className="gm-mobile-header">
        <h2 className="gm-mobile-room-title" title={room.name}>{room.name}</h2>
        <div className="gm-mobile-toolbar">
          <MobileRoomChat room={room} onOpen={closeMenu} />
<button type="button" aria-label={t("더보기")} aria-haspopup="dialog" aria-expanded={menuOpen}
          aria-controls={menuOpen ? "match-menu-drawer" : undefined} onClick={() => setMenuOpen(!menuOpen)}><Ellipsis size={21} aria-hidden="true" /></button></div>
      </header>
      <aside className="gm-controls" aria-label={t("대국 정보와 메뉴")}>
        <header className="gm-controls-heading"><h2>{room.name}</h2></header>
        <div className="gm-match-overview" role="group" aria-label={t("대국 현황")}>
          {overview ?? <GoMatchOverview game={game as BoardView} room={room} viewerId={viewerId} ownName={profile.name} connected={connected} labels={playerLabels} />}
        </div>
        <div className="gm-desktop-actions">{menu}</div>
      </aside>
      <div className="board-stage">{children}</div>
      <aside className="gm-sidebar"><RoomChat room={room} /></aside>
      {menuOpen && <RoomDrawer id="match-menu-drawer" title={t("더보기")} showHeading={false} onClose={closeMenu}>
        <div className="gm-drawer-menu">
          <div className="gm-drawer-room"><strong>{room.name}</strong></div>
          <ul className="gm-drawer-players" aria-label={t("대국 플레이어")}>
            {game.players.map((id, index) => <li key={id}><RoomAvatar id={id} number={index + 1} /><strong title={name(id)}>{name(id)}</strong></li>)}
          </ul>
          {menu}
        </div>
      </RoomDrawer>}
      {panel === "return" && !finished && <GameDialog title={t("대국을 중단할까요?")} onClose={() => setPanel(null)}>
        <p>{t("진행 중인 게임을 중단하고 모든 참가자가 대기실로 돌아갑니다.")}</p>
        <div className="dialog-actions"><button className="secondary-button" onClick={() => setPanel(null)}>{t("계속 두기")}</button><button className="primary-button" disabled={!canReturn} onClick={() => void returnToRoom()}>{t("대기실로 돌아가기")}</button></div>
      </GameDialog>}
      {panel === "resign" && !finished && <GameDialog title={t("기권하시겠어요?")} onClose={() => setPanel(null)}>
        <p>{t(resignNote)}</p>
        <div className="dialog-actions"><button className="secondary-button" onClick={() => setPanel(null)}>{t("계속 두기")}</button><button className="primary-button" disabled={!canResign} onClick={() => { if (canResign && onResign) void onResign().then(() => setPanel(null)).catch(() => {}); }}>{t("기권하기")}</button></div>
      </GameDialog>}
    </section>
  </RoomIdentity>;
}
