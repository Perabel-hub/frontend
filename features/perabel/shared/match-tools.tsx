"use client";
import { useCallback, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { MobileRoomChat } from "@/features/perabel/room/mobile-room-chat";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { SideChat } from "@/features/perabel/room/side-chat";
import { RoomDrawer } from "@/features/perabel/shared/room-drawer";
import { RoundMenu } from "@/features/perabel/shared/round-menu";
import { ViewSettings } from "@/features/perabel/shared/view-settings";
import type { GameRoom } from "@/features/perabel/shared/types";
import type { View3D } from "@/features/perabel/shared/use-view-3d";

type Props = {
  room: GameRoom;
  players: string[];
  name: (id: string) => string;
  view3d: View3D;
  /** A `MatchMenu`. */
  menu: ReactNode;
};

/** The round buttons of a match for chat and menu: on a computer in the corner of the table, on a phone in the header. */
export function MatchTools({ room, players, name, view3d, menu }: Props) {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const contents = <>{menu}<ViewSettings view3d={view3d} /></>;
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
  </>;
}
