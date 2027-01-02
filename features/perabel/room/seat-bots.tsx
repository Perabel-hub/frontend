"use client";
import { useId, useRef } from "react";
import { Bot } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { BOT_LEVELS, playerCounts, seatLimit, type BotLevel, type GameRoom } from "@/features/perabel/shared/types";

const LABELS: Record<BotLevel, string> = { easy: "초급", medium: "중급", hard: "고급" };

/** The menu of an empty seat, where the host adds bots of a chosen level. The server checks again who is asking. */
export function SeatBotMenu({ room, seat, disabled }: { room: GameRoom; seat: number; disabled: boolean }) {
  const t = useTranslation();
  const { client, viewerId } = useGameClient();
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  if (room.hostId !== viewerId || room.status !== "watting") return null;
  const seats = seatLimit(room), taken = room.players.length;
  const most = Math.max(...playerCounts(room.gameType ?? "gomoku").filter((count) => count <= seats));
  // Spectators take part of the room as well.
  const free = room.maxPlayer - taken - (room.spectatorIds?.length ?? 0);
  const levels = (title: string, fill: boolean, blocked: boolean) => (
    <div className="bot-levels" role="group" aria-label={t(title)}>
      <strong>{t(title)}</strong>
      <div>
        {BOT_LEVELS.map((level) => (
          <button key={level} disabled={disabled || blocked} onClick={() => {
            menu.current?.hidePopover();
            void client.addBots(level, fill, fill ? undefined : seat).catch(() => {});
          }}>{t(LABELS[level])}</button>
        ))}
      </div>
    </div>
  );
  return (
    <>
      <button className="seat-bot" aria-label={`${seat}번 ${t("봇 추가")}`} disabled={disabled} popoverTarget={menuId}>
        <Bot size={17} aria-hidden="true" />{t("봇 추가")}
      </button>
      <div ref={menu} id={menuId} popover="auto" className="member-menu bot-menu" role="group" aria-label={`${seat}번 ${t("봇 추가")}`}>
        {levels("이 자리에 봇 추가", false, free < 1)}
        {most > 2 && levels("빈자리 모두 채우기", true, taken >= most || free < most - taken)}
      </div>
    </>
  );
}
