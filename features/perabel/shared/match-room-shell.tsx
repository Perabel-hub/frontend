"use client";

import { useCallback, useState, type ReactNode } from "react";
import { ArrowLeft, Clock3, Crown, Ellipsis, Flag, Settings2, SlidersHorizontal } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { gameDetails } from "@/features/perabel/shared/game-catalog";
import { memberName, type GameRoom, type BoardView } from "@/features/perabel/shared/types";
import { RoomAvatar, RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { RoomChat } from "@/features/perabel/room/room-chat";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import { InGameSettingsDialog } from "@/features/perabel/shared/in-game-room-settings";
import { GoMatchOverview } from "@/features/perabel/games/go/go-match-overview";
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
  onResign?: () => Promise<unknown>;
  canResign?: boolean;
  goGame?: BoardView;
  goMenu?: ReactNode;
};

export function MatchRoomShell({ room, players, playerLabels, turnId, finished, summary, children, history, actions, onResign, canResign = false, goGame, goMenu }: Props) {
  const { client, viewerId, pending, status } = useGameClient();
  const { profile } = useRoomProfile();
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsMode, setSettingsMode] = useState<"room" | "game" | null>(null);
  const [panel, setPanel] = useState<"history" | "return" | "resign" | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const host = room.hostId === viewerId;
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
  const menu = <section className={goGame ? "gm-menu-controls" : "match-menu"} aria-label="대국 메뉴">
    <p className={goGame ? "gm-menu-caption" : "match-caption"}>대국 메뉴</p>
    <nav className={goGame ? "gm-actions" : "match-actions"} aria-label="대국 기능">
      <GameSpectators room={room} />
      {history && <button type="button" onClick={() => openPanel("history")}><Clock3 size={21} aria-hidden="true" /><span>착수 기록</span></button>}
      {!goGame && <><button type="button" onClick={() => { setSettingsMode("room"); closeMenu(); }}><Settings2 size={21} aria-hidden="true" /><span>방 설정</span></button>
      <button type="button" onClick={() => { setSettingsMode("game"); closeMenu(); }}><SlidersHorizontal size={21} aria-hidden="true" /><span>게임 설정</span></button></>}
      {goMenu}
      {onResign && <button type="button" className={goGame ? "gm-surrender" : "match-resign"} disabled={!canResign} onClick={() => openPanel("resign")}><Flag size={21} aria-hidden="true" /><span>기권</span></button>}
    </nav>
    {(finished || host) && <div className={goGame ? "gm-return-area" : "match-return-area"}>
      <button type="button" className={goGame ? "gm-return-button" : "match-return"} disabled={!canReturn}
        title={!finished && !host ? "대국 중에는 방장만 대기실로 돌아갈 수 있어요." : "대기실로 돌아가기"}
        onClick={() => { if (finished) void returnToRoom(); else openPanel("return"); }}>
        <ArrowLeft size={17} aria-hidden="true" /><span>대기실로 돌아가기</span>
      </button>
    </div>}
  </section>;
  return <RoomIdentity value={{ viewerId, profile, profiles: room.memberProfiles }}>
    <section className={goGame ? "gm-game go-match-shell" : "match-room-shell"} data-game={room.gameType}>
      <header className={goGame ? "gm-mobile-header" : "match-mobile-header"}>
        <h2 className={goGame ? "gm-mobile-room-title" : undefined} title={room.name}>{room.name}</h2>
        <div className={goGame ? "gm-mobile-toolbar" : "match-mobile-toolbar"}><button type="button" aria-label="더보기" aria-haspopup="dialog" aria-expanded={menuOpen}
          aria-controls={menuOpen ? "match-menu-drawer" : undefined} onClick={() => setMenuOpen(!menuOpen)}><Ellipsis size={21} aria-hidden="true" /></button></div>
      </header>
      <aside className={goGame ? "gm-controls" : "match-controls"} aria-label="대국 정보와 메뉴">
        <header className={goGame ? "gm-controls-heading" : "match-controls-heading"}>{!goGame && <span>{gameDetails(room.gameType).label} · {room.hasPassword ? "PRIVATE ROOM" : "GAME ROOM"}</span>}<h2>{room.name}</h2></header>
        <div className={goGame ? "gm-match-overview" : "match-overview"}>
          {goGame ? <GoMatchOverview game={goGame} room={room} viewerId={viewerId} ownName={profile.name} connected={connected} /> : <><ul className="match-players" aria-label="대국 참가자">
            {players.map((id, index) => <li key={id} data-active={!finished && !paused && turnId === id} data-offline={!!room.disconnected?.[id]}>
              <RoomAvatar id={id} number={index + 1} />
              <div><strong title={name(id)}>{name(id)}{id === viewerId && <small>나</small>}</strong>
                <span>{playerLabels?.[index] && `${playerLabels[index]} · `}{room.disconnected?.[id] ? "재접속 대기" : finished ? "대국 종료" : paused ? "연결 복구 대기" : turnId === id ? "진행 중" : "대기 중"}</span></div>
              {id === room.hostId && <Crown size={14} aria-label="방장" />}
            </li>)}
          </ul>
          <div className="match-summary" role="status" aria-live="polite">{summary}</div></>}
        </div>
        <div className={goGame ? "gm-desktop-actions" : "match-desktop-menu"}>{menu}</div>
      </aside>
      <div className={goGame ? "go-match-stage" : "match-stage"}>{children}{actions && <div className="match-game-actions">{actions}</div>}</div>
      <aside className={goGame ? "gm-sidebar" : "match-sidebar"}>{!goGame && <section className="match-ad-slot" aria-label="광고 준비 영역" data-ad-placeholder><span>광고</span></section>}<RoomChat room={room} /></aside>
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
