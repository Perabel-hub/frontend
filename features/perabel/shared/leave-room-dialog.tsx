"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useTranslation } from "@/features/i18n/language-provider";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import type { GameRoom } from "@/features/perabel/shared/types";

/** Asks before leaving a room from the menu of a match. A player who leaves early loses the match. */
export function LeaveRoomDialog({ room, onClose }: { room: GameRoom; onClose: () => void }) {
  const t = useTranslation(), router = useRouter();
  const { client, viewerId, status, pending } = useGameClient();
  const match = room.tableGame ?? room.boardGame ?? room.gomoku;
  const loses = !!match && match.phase !== "finished" && match.players.includes(viewerId);
  async function leave() {
    try {
      await client.leave();
      router.push("/");
    } catch { /* The shared room alert displays command failures. */ }
  }
  return <GameDialog ask icon={<LogOut />} tone={loses ? "danger" : undefined} title={t("방에서 나갈까요?")} onClose={onClose}>
    <p>{t(loses ? "지금 나가면 이번 판은 기권으로 처리돼요." : "방 목록으로 돌아가요.")}</p>
    <div className="dialog-actions">
      <button type="button" className="secondary-button" onClick={onClose}>{t("취소")}</button>
      <button type="button" className="primary-button" disabled={pending || status !== "connected"} onClick={() => void leave()}>{t("방 나가기")}</button>
    </div>
  </GameDialog>;
}
