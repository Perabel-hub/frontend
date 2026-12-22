"use client";

import { useCallback, useState, type ReactNode } from "react";
import { ArrowLeft, Clock3, Ellipsis, Flag, Settings2, SlidersHorizontal } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";

import { memberName, type GameRoom, type BoardView } from "@/features/perabel/shared/types";
import { RoomAvatar, RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import { InGameSettingsDialog } from "@/features/perabel/shared/in-game-room-settings";
import { GoMatchOverview } from "@/features/perabel/games/go/go-match-overview";
import "@/features/perabel/games/gomoku/gomoku.css";
import "@/features/perabel/shared/match-room-shell.css";

type Props = {
  room: GameRoom;
  game: BoardView;
  playerLabels: string[];
  children: ReactNode;
  history?: ReactNode;
  onResign?: () => Promise<unknown>;
  canResign?: boolean;
  menuActions: ReactNode;
};

export function MatchRoomShell({ room, game, playerLabels, children, history, onResign, canResign = false, menuActions }: Props) {
  const finished = game.phase === "finished";
  const { client, viewerId, pending, status } = useGameClient();
  const { profile } = useRoomProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsMode, setSettingsMode] = useState<"room" | "game" | null>(null);
  const [panel, setPanel] = useState<"history" | "return" | "resign" | null>(null);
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
  const menu = <section className="gm-menu-controls" aria-label="대국 메뉴">
    <p className="gm-menu-caption">대국 메뉴</p>
    <nav className="gm-actions gm-tools" aria-label="대국 기능">
      <GameSpectators room={room} />
      {history && <button type="button" onClick={() => openPanel("history")}><Clock3 size={21} aria-hidden="true" /><span>착수 기록</span></button>}
      <button type="button" onClick={() => { setSettingsMode("room"); closeMenu(); }}><Settings2 size={21} aria-hidden="true" /><span>방 설정</span></button>
      <button type="button" onClick={() => { setSettingsMode("game"); closeMenu(); }}><SlidersHorizontal size={21} aria-hidden="true" /><span>게임 설정</span></button>
    </nav>
    <nav className="gm-actions gm-play-actions" aria-label="대국 조작">
      {menuActions}
      {onResign && <button type="button" className="gm-surrender" disabled={!canResign} onClick={() => openPanel("resign")}><Flag size={21} aria-hidden="true" /><span>기권</span></button>}
    </nav>
    {(finished || host) && <div className="gm-return-area">
      <button type="button" className="gm-return-button" disabled={!canReturn}
        title="대기실로 돌아가기"
        onClick={() => { if (finished) void returnToRoom(); else openPanel("return"); }}>
        <ArrowLeft size={17} aria-hidden="true" /><span>대기실로 돌아가기</span>
      </button>
    </div>}
  </section>;
  return <RoomIdentity value={{ viewerId, profile, profiles: room.memberProfiles }}>
    <section className="gm-game" data-game={room.gameType}>
      <header className="gm-mobile-header">
        <h2 className="gm-mobile-room-title" title={room.name}>{room.name}</h2>
        <div className="gm-mobile-toolbar"><button type="button" aria-label="더보기" aria-haspopup="dialog" aria-expanded={menuOpen}
          aria-controls={menuOpen ? "match-menu-drawer" : undefined} onClick={() => setMenuOpen(!menuOpen)}><Ellipsis size={21} aria-hidden="true" /></button></div>
      </header>
      <aside className="gm-controls" aria-label="대국 정보와 메뉴">
        <header className="gm-controls-heading"><h2>{room.name}</h2></header>
        <div className="gm-match-overview" role="group" aria-label="대국 현황">
          <GoMatchOverview game={game} room={room} viewerId={viewerId} ownName={profile.name} connected={connected} labels={playerLabels} />
        </div>
        <div className="gm-desktop-actions">{menu}</div>
      </aside>
      <div className="board-stage">{children}</div>
      <aside className="gm-sidebar"><RoomChat room={room} /></aside>
      {menuOpen && <RoomDrawer id="match-menu-drawer" title="더보기" showHeading={false} onClose={closeMenu}>
        <div className="gm-drawer-menu">
          <div className="gm-drawer-room"><strong>{room.name}</strong></div>
          <ul className="gm-drawer-players" aria-label="대국 플레이어">
            {game.players.map((id, index) => <li key={id}><RoomAvatar id={id} number={index + 1} /><strong title={name(id)}>{name(id)}</strong></li>)}
          </ul>
          {menu}
        </div>
      </RoomDrawer>}
      <MobileRoomChat room={room} onOpen={closeMenu} />
      {settingsMode && <InGameSettingsDialog room={room} mode={settingsMode} onClose={() => setSettingsMode(null)} />}
      {panel === "history" && <GameDialog title="착수 기록" onClose={() => setPanel(null)}>{history}</GameDialog>}
      {panel === "return" && !finished && <GameDialog title="대국을 중단할까요?" onClose={() => setPanel(null)}>
        <p>진행 중인 게임을 중단하고 모든 참가자가 대기실로 돌아갑니다.</p>
        <div className="dialog-actions"><button className="secondary-button" onClick={() => setPanel(null)}>계속 두기</button><button className="primary-button" disabled={!canReturn} onClick={() => void returnToRoom()}>대기실로 돌아가기</button></div>
      </GameDialog>}
      {panel === "resign" && !finished && <GameDialog title="기권하시겠어요?" onClose={() => setPanel(null)}>
        <p>기권하면 상대방의 승리로 대국이 종료됩니다.</p>
        <div className="dialog-actions"><button className="secondary-button" onClick={() => setPanel(null)}>계속 두기</button><button className="primary-button" disabled={!canResign} onClick={() => { if (canResign && onResign) void onResign().then(() => setPanel(null)).catch(() => {}); }}>기권하기</button></div>
      </GameDialog>}
    </section>
  </RoomIdentity>;
}
