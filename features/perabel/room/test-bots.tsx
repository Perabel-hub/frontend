"use client";
import { useId, useRef } from "react";
import { Bot, Settings2, UsersRound } from "lucide-react";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { useTranslation } from "@/features/i18n/language-provider";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { playerCounts, seatLimit, type GameRoom } from "@/features/perabel/shared/types";

/** The menu of an empty seat, where an administrator adds test bots to their own room. The server checks again who is asking. */
export function SeatBotMenu({ room, seat, disabled }: { room: GameRoom; seat: number; disabled: boolean }) {
  const t = useTranslation();
  const { testBots } = useAuthSession();
  const { client, viewerId } = useGameClient();
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  if (!testBots || room.hostId !== viewerId || room.status !== "watting") return null;
  const seats = seatLimit(room), taken = room.players.length;
  const most = Math.max(...playerCounts(room.gameType ?? "gomoku").filter((count) => count <= seats));
  // Spectators take part of the room as well.
  const free = room.maxPlayer - taken - (room.spectatorIds?.length ?? 0);
  function add(fill: boolean) {
    menu.current?.hidePopover();
    void client.addBots(fill, fill ? undefined : seat).catch(() => {});
  }
  return (
    <>
      <button className="member-settings" aria-label={`${seat}번 ${t("빈자리 메뉴")}`} disabled={disabled} popoverTarget={menuId}>
        <Settings2 size={17} aria-hidden="true" />
      </button>
      <div ref={menu} id={menuId} popover="auto" className="member-menu" role="group" aria-label={`${seat}번 ${t("빈자리 메뉴")}`}>
        <button disabled={disabled || free < 1} onClick={() => add(false)}>
          <Bot size={16} aria-hidden="true" />{t("봇 추가")}
        </button>
        {most > 2 && <button disabled={disabled || taken >= most || free < most - taken} onClick={() => add(true)}>
          <UsersRound size={16} aria-hidden="true" />{t("빈자리 모두 채우기")}
        </button>}
      </div>
    </>
  );
}
