"use client";
import { useId, useRef } from "react";
import { Bot } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { BOT_LEVELS, type BotLevel, type GameRoom } from "@/features/perabel/shared/types";

const LABELS: Record<BotLevel, string> = { easy: "초급", medium: "중급", hard: "고급" };

/** The menu of an empty seat, where the host adds bots of a chosen level. The server checks again who is asking. */
export function SeatBotMenu({ room, seat, disabled }: { room: GameRoom; seat: number; disabled: boolean }) {
  const t = useTranslation();
  const { client, viewerId } = useGameClient();
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  if (room.hostId !== viewerId || room.status !== "watting") return null;
  // Spectators take part of the room as well.
  const full = room.players.length + (room.spectatorIds?.length ?? 0) >= room.maxPlayer;
  return (
    <>
      <button className="seat-bot" aria-label={`${t(`${seat}번 (자리)`)} ${t("봇 추가")}`} disabled={disabled} popoverTarget={menuId}>
        <Bot size={17} aria-hidden="true" />{t("봇 추가")}
      </button>
      <div ref={menu} id={menuId} popover="auto" className="member-menu bot-menu" role="group" aria-label={`${t(`${seat}번 (자리)`)} ${t("봇 추가")}`}>
        {BOT_LEVELS.map((level) => (
          <button key={level} disabled={disabled || full} onClick={() => {
            menu.current?.hidePopover();
            void client.addBot(level, seat).catch(() => {});
          }}>{t(LABELS[level])}</button>
        ))}
      </div>
    </>
  );
}
