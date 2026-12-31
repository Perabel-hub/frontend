"use client";

import { useTranslation } from "@/features/i18n/language-provider";
import { useState, type ReactNode } from "react";
import { DoorOpen, Flag } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";

import { matchPaused, memberName, type GameRoom, type BoardView, type TableGameView } from "@/features/perabel/shared/types";
import { RoomIdentity, useRoomProfile } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { DeskActions, MatchActions, MenuActions, QuickActions, type MatchAction } from "@/features/perabel/shared/match-actions";
import { MatchMenu } from "@/features/perabel/shared/match-menu";
import { MatchTools } from "@/features/perabel/shared/match-tools";
import { ReconnectDialog } from "@/features/perabel/shared/reconnect-dialog";
import { FlatDesk } from "@/features/perabel/games/table/flat-desk";
import type { Desk } from "@/features/perabel/games/table/desk";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/games/gomoku/gomoku.css";
import "@/features/perabel/shared/match-room-shell.css";

type Props = {
  room: GameRoom;
  game: BoardView | TableGameView;
  /** The players and the state of the match for a screen reader. They are seen as things beside the game. */
  overview: ReactNode;
  children: ReactNode;
  onResign?: () => Promise<unknown>;
  canResign?: boolean;
  resignNote?: string;
  /** What a player can ask for, offered in the menu and beside the board. Resigning is always the last one. */
  actions?: MatchAction[];
  /** Further buttons of the menu. */
  menuActions?: ReactNode;
  view3d: View3D;
  desk: Desk;
  /** The game itself shows its players, so the menu does not list them. */
  plain?: boolean;
};

export function MatchRoomShell({ room, game, children, overview, onResign, canResign = false, resignNote = "기권하면 상대방의 승리로 대국이 종료됩니다.", actions = [], menuActions, view3d, desk, plain }: Props) {
  const t = useTranslation();
  const finished = game.phase === "finished";
  const { client, viewerId, pending, status } = useGameClient();
  const { profile } = useRoomProfile();
  const [panel, setPanel] = useState<"return" | "resign" | null>(null);
  const host = room.hostId === viewerId;
  const connected = status === "connected";
  const paused = matchPaused(room) || !connected;
  const canReturn = !pending && connected && (finished || (host && !paused));
  const name = (id: string) => memberName(room, id, viewerId, profile.name);
  async function returnToRoom() {
    if (!canReturn) return;
    try {
      if (finished) await client.returnToRoom();
      else await client.stopGame();
      setPanel(null);
    } catch { /* The shared room alert displays command failures. */ }
  }
  const all: MatchAction[] = onResign ? [...actions, { kind: "resign", label: t("기권"), disabled: !canResign, onPress: () => setPanel("resign") }] : actions;
  const menu = (
    <MatchMenu room={room} showReturn={finished || host} canReturn={canReturn}
      onReturn={() => { if (finished) void returnToRoom(); else setPanel("return"); }}>
      {menuActions}
      <MenuActions actions={all} />
    </MatchMenu>
  );
  return <RoomIdentity value={{ viewerId, profile, profiles: room.memberProfiles }}><MatchActions value={all}>
    <section className="gm-game" data-game={room.gameType}>
      <MatchTools room={room} players={plain ? [] : game.players} name={name} view3d={view3d} desk={desk} menu={menu} />
      <aside className="gm-controls" aria-label={t("대국 정보")}>
        <div className="gm-match-overview" role="group" aria-label={t("대국 현황")}><h2>{room.name}</h2>{overview}</div>
        <FlatDesk desk={desk} />
      </aside>
      <QuickActions />
      <DeskActions desk={desk} actions={all} />
      <div className="board-stage">{children}</div>
      {panel === "return" && !finished && <GameDialog icon={<DoorOpen />} title={t("대국을 중단할까요?")} onClose={() => setPanel(null)}>
        <p>{t("진행 중인 게임을 중단하고 모든 참가자가 대기실로 돌아갑니다.")}</p>
        <div className="dialog-actions"><button className="secondary-button" onClick={() => setPanel(null)}>{t("계속 두기")}</button><button className="primary-button" disabled={!canReturn} onClick={() => void returnToRoom()}>{t("대기실로 돌아가기")}</button></div>
      </GameDialog>}
      {panel === "resign" && !finished && <GameDialog icon={<Flag />} tone="danger" title={t("기권하시겠어요?")} onClose={() => setPanel(null)}>
        <p>{t(resignNote)}</p>
        <div className="dialog-actions"><button className="secondary-button" onClick={() => setPanel(null)}>{t("계속 두기")}</button><button className="primary-button" disabled={!canResign} onClick={() => { if (canResign && onResign) void onResign().then(() => setPanel(null)).catch(() => {}); }}>{t("기권하기")}</button></div>
      </GameDialog>}
      {(!connected || (paused && !finished)) && <ReconnectDialog room={room} game={game} status={status} name={name} />}
    </section>
  </MatchActions></RoomIdentity>;
}
