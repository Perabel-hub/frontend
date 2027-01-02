"use client";
import dynamic from "next/dynamic";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { BookOpenText, Clapperboard, LogOut, Menu, Settings } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useOpenEffects } from "@/features/perabel/effects/effects-context";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { SideChat } from "@/features/perabel/room/side-chat";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { RoundMenu } from "@/features/perabel/shared/round-menu";
import { GameSettings } from "@/features/perabel/shared/game-settings";
import { GameSpectators } from "@/features/perabel/shared/game-spectators";
import { GuideWindow } from "@/features/perabel/guide/guide-window";
import { playing } from "@/features/perabel/room/warm-game";
import { useWarm } from "@/features/perabel/shared/warm";
import { LeaveRoomDialog } from "@/features/perabel/shared/leave-room-dialog";
import { PlaceSetting } from "@/features/perabel/shared/place-setting";
import type { GameRoom } from "@/features/perabel/shared/types";
import type { View3D } from "@/features/perabel/shared/use-view-3d";
import "@/features/perabel/shared/match-tools.css";

/** Only loaded in a match of Skull King. */
const SkullSoundSettings = dynamic(() => import("@/features/perabel/games/skullking/sound/sound-settings").then((made) => made.SkullSoundSettings));
/** Only loaded in a match of chess. */
const ChessSettingsPanel = dynamic(() => import("@/features/perabel/games/chess/chess-settings-panel").then((made) => made.ChessSettingsPanel));
/** Only loaded in a match of mahjong. */
const MahjongSettingsPanel = dynamic(() => import("@/features/perabel/games/mahjong/mahjong-settings-panel").then((made) => made.MahjongSettingsPanel));

/** Only loaded in a match of Quoridor. */
const QuoridorSettings = dynamic(() => import("@/features/perabel/games/quoridor/quoridor-settings-panel").then((made) => made.QuoridorSettingsPanel));

/** Only loaded in a match of Janggi. */
const JanggiSettings = dynamic(() => import("@/features/perabel/games/janggi/janggi-settings-panel").then((made) => made.JanggiSettingsPanel));
/** Only loaded in a match of Yutnori. */
const YutSettingsPanel = dynamic(() => import("@/features/perabel/games/yutnori/yut-settings-panel").then((made) => made.YutSettingsPanel));

type Props = {
  room: GameRoom;
  players: string[];
  name: (id: string) => string;
  view3d: View3D;
  /** A `MatchMenu`. */
  menu: ReactNode;
};

/** The round buttons of a match for chat and menu: on a computer in the corner of the table, on a phone above it. */
export function MatchTools({ room, players, name, view3d, menu }: Props) {
  const t = useTranslation(), openEffects = useOpenEffects();
  const type = room.gameType ?? "gomoku";
  useWarm(useMemo(() => playing(type), [type]));
  const [open, setOpen] = useState(false), [window, setWindow] = useState<"guide" | "settings" | "leave" | null>(null);
  const close = useCallback(() => setOpen(false), []);
  const contents = <>
    <div className="gm-menu-heading"><GameSpectators room={room} /></div>
    <section className="gm-menu-theme"><h3>{t("테마")}</h3><PlaceSetting view3d={view3d} /></section>
    <div className="gm-menu-help" data-closes>
      <button type="button" aria-haspopup="dialog" onClick={() => setWindow("guide")}><BookOpenText size={19} aria-hidden="true" /><span>{t("게임 방법")}</span></button>
      <button type="button" aria-haspopup="dialog" onClick={() => setWindow("settings")}><Settings size={19} aria-hidden="true" /><span>{t("설정")}</span></button>
      {openEffects && <button type="button" className="gm-menu-effects" onClick={openEffects}><Clapperboard size={19} aria-hidden="true" /><span>{t("연출 보기 (관리자)")}</span></button>}
    </div>
    {menu}
    <div className="gm-menu-leave" data-closes>
      <button type="button" aria-haspopup="dialog" onClick={() => setWindow("leave")}><LogOut size={17} aria-hidden="true" /><span>{t("방 나가기")}</span></button>
    </div>
  </>;
  return <>
    <header className="gm-mobile-header">
      <nav className="gm-mobile-toolbar" aria-label={t("대국 도구")}>
        <MobileRoomChat room={room} onOpen={close} />
        <button type="button" className="match-menu-button" aria-label={t("메뉴")} aria-haspopup="dialog" aria-expanded={open}
          aria-controls={open ? "gm-menu-drawer" : undefined} onClick={() => setOpen(!open)}><Menu size={21} aria-hidden="true" /></button>
      </nav>
    </header>
    <SideChat room={room}>
      <RoundMenu label={t("메뉴")} face={<Menu size={21} aria-hidden="true" />} className="match-round-menu">{contents}</RoundMenu>
    </SideChat>
    {open && <RoomDrawer id="gm-menu-drawer" title={t("메뉴")} heading={room.name} onClose={close}>
      <div className="gm-drawer-menu" onClick={(event) => { if ((event.target as Element).closest("[data-closes] button")) close(); }}>
        {players.length > 0 && <ul className="gm-drawer-players" aria-label={t("대국 플레이어")}>
          {players.map((id, index) => <li key={id} data-player-id={id}><RoomAvatar id={id} number={index + 1} /><strong title={name(id)}>{name(id)}</strong></li>)}
        </ul>}
        {contents}
      </div>
    </RoomDrawer>}
    {window === "guide" && <GuideWindow type={type} onClose={() => setWindow(null)} />}
    {window === "settings" && <GameSettings view3d={view3d} own={type === "skullking" ? <SkullSoundSettings /> : type === "chess" ? <ChessSettingsPanel /> : type === "mahjong" ? <MahjongSettingsPanel /> : type === "quoridor" ? <QuoridorSettings /> : type === "janggi" ? <JanggiSettings /> : type === "yutnori" && <YutSettingsPanel />} onClose={() => setWindow(null)} />}
    {window === "leave" && <LeaveRoomDialog room={room} onClose={() => setWindow(null)} />}
  </>;
}
