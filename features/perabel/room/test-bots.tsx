"use client";
import { Bot, UsersRound } from "lucide-react";
import { useAuthSession } from "@/features/auth/use-auth-session";
import { useTranslation } from "@/features/i18n/language-provider";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import { playerCounts, seatLimit, type GameRoom } from "@/features/perabel/shared/types";

/** Lets an administrator fill the seats of their own room. The server checks again who is asking. */
export function TestBots({ room, disabled }: { room: GameRoom; disabled: boolean }) {
  const t = useTranslation();
  const { testBots } = useAuthSession();
  const { client, viewerId } = useGameClient();
  if (!testBots || room.hostId !== viewerId || room.status !== "watting") return null;
  const seats = seatLimit(room), taken = room.players.length;
  const most = Math.max(...playerCounts(room.gameType ?? "gomoku").filter((count) => count <= seats));
  // Spectators take part of the room as well.
  const free = room.maxPlayer - taken - (room.spectatorIds?.length ?? 0);
  return (
    <div className="lounge-bots" role="group" aria-label={t("테스트 봇")}>
      <span>{t("테스트 봇")}</span>
      <button disabled={disabled || taken >= seats || free < 1} onClick={() => void client.addBots(false).catch(() => {})}>
        <Bot size={16} aria-hidden="true" />{t("봇 추가")}
      </button>
      {most > 2 && <button disabled={disabled || taken >= most || free < most - taken} onClick={() => void client.addBots(true).catch(() => {})}>
        <UsersRound size={16} aria-hidden="true" />{t("빈자리 모두 채우기")}
      </button>}
    </div>
  );
}
