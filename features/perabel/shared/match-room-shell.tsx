"use client";

import { useCallback, useState, type ReactNode } from "react";
import { ArrowLeft, Clock3, Crown, Ellipsis, Flag, Settings2, SlidersHorizontal } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { memberName, type GameRoom } from "@/features/perabel/shared/types";
import { RoomAvatar, RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import { InGameSettingsDialog } from "@/features/perabel/shared/in-game-room-settings";
import "@/features/perabel/shared/match-room-shell.css";

type Props = {
  room: GameRoom;
  players: string[];
  playerLabels?: string[];
  turnId?: string;
  finished: boolean;
  summary: ReactNode;
  children: ReactNode;
  history?: ReactNode;
  actions?: ReactNode;
  menuActions?: ReactNode;
  boardActions?: ReactNode;
  onResign?: () => Promise<unknown>;
  canResign?: boolean;
};

export function MatchRoomShell({ room, players, playerLabels, turnId, finished, summary, children, history, actions, menuActions, boardActions, onResign, canResign = false }: Props) {
  const { client, viewerId, pending, status } = useGameClient();
  const { profile } = useRoomProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsMode, setSettingsMode] = useState<"room" | "game" | null>(null);
  const [panel, setPanel] = useState<"history" | "return" | "resign" | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const host = room.hostId === viewerId;
  const board = !!playerLabels;
  const connected = status === "connected";
  const paused = Object.keys(room.disconnected ?? {}).length > 0 || !connected;
  const canReturn = !pending && connected && (finished || host);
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
  const menu = <section className="match-menu" aria-label="대국 메뉴">
    <p className="match-caption">대국 메뉴</p>
    <nav className="match-actions" aria-label="대국 기능">
      <GameSpectators room={room} />
      {history && <button type="button" onClick={() => openPanel("history")}><Clock3 size={21} aria-hidden="true" /><span>착수 기록</span></button>}
      <button type="button" onClick={() => { setSettingsMode("room"); closeMenu(); }}><Settings2 size={21} aria-hidden="true" /><span>방 설정</span></button>
      {room.gameType !== "go" && <button type="button" onClick={() => { setSettingsMode("game"); closeMenu(); }}><SlidersHorizontal size={21} aria-hidden="true" /><span>게임 설정</span></button>}
      {menuActions}
      {onResign && <button type="button" className="match-resign" disabled={!canResign} onClick={() => openPanel("resign")}><Flag size={21} aria-hidden="true" /><span>기권</span></button>}
    </nav>
    {boardActions && <div className="match-board-actions">{boardActions}</div>}
    {(finished || host) && <div className="match-return-area">
      <button type="button" className="match-return" disabled={!canReturn}
        title={!finished && !host ? "대국 중에는 방장만 대기실로 돌아갈 수 있어요." : "대기실로 돌아가기"}
        onClick={() => { if (finished) void returnToRoom(); else openPanel("return"); }}>
        <ArrowLeft size={17} aria-hidden="true" /><span>대기실로 돌아가기</span>
      </button>
    </div>}
  </section>;
  return <RoomIdentity value={{ viewerId, profile, profiles: room.memberProfiles }}>
    <section className="match-room-shell" data-game={room.gameType} data-board-match={board}>
      <header className="match-mobile-header">
        <h2 title={room.name}>{room.name}</h2>
        <button type="button" aria-label="더보기" aria-haspopup="dialog" aria-expanded={menuOpen}
          aria-controls={menuOpen ? "match-menu-drawer" : undefined} onClick={() => setMenuOpen(!menuOpen)}><Ellipsis size={21} aria-hidden="true" /></button>
      </header>
      <aside className="match-controls" aria-label="대국 정보와 메뉴">
        <header className="match-controls-heading">{!board && <span>{gameDetails(room.gameType).label} · {room.hasPassword ? "PRIVATE ROOM" : "GAME ROOM"}</span>}<h2>{room.name}</h2></header>
        <div className="match-overview">
          <ul className="match-players" aria-label="대국 참가자">
            {players.map((id, index) => <li key={id} data-active={!finished && !paused && turnId === id} data-offline={!!room.disconnected?.[id]}>
              {board ? <>
                <span className="match-side-piece" data-side={playerLabels[index]} aria-hidden="true">{room.gameType === "janggi" ? (index === 0 ? "楚" : "漢") : room.gameType === "chess" ? "♟︎" : ""}</span>
                <div className="match-player-identity"><strong title={name(id)}>{id === room.hostId && <Crown className="match-host-crown" size={13} aria-label="방장" />}{name(id)}{id === viewerId && <small>나</small>}</strong>
                  <span>{playerLabels[index]}</span></div>
                {!finished && <div className="match-player-clock"><span>착수 제한</span><strong aria-label="착수 시간 무제한">∞</strong></div>}
                <span className="match-turn-status">{room.disconnected?.[id] ? "재접속 대기" : finished ? "대국 종료" : paused ? "연결 복구 대기" : turnId === id ? id === viewerId ? "내 차례" : "상대 차례" : "대기 중"}</span>
              </> : <>
                <RoomAvatar id={id} number={index + 1} />
                <div><strong title={name(id)}>{name(id)}{id === viewerId && <small>나</small>}</strong>
                  <span>{room.disconnected?.[id] ? "재접속 대기" : finished ? "대국 종료" : paused ? "연결 복구 대기" : turnId === id ? "진행 중" : "대기 중"}</span></div>
                {id === room.hostId && <Crown size={14} aria-label="방장" />}
              </>}
            </li>)}
          </ul>
          <div className="match-summary">{summary}</div>
        </div>
        <div className="match-desktop-menu">{menu}</div>
      </aside>
      <div className="match-stage">{children}{actions && <div className="match-game-actions">{actions}</div>}</div>
      <aside className="match-sidebar">{!board && <section className="match-ad-slot" aria-label="광고 준비 영역" data-ad-placeholder><span>광고</span></section>}<RoomChat room={room} /></aside>
      {menuOpen && <RoomDrawer id="match-menu-drawer" title="더보기" showHeading={false} onClose={closeMenu}>
        <div className="match-drawer-menu"><h2>{room.name}</h2>{menu}</div>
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

