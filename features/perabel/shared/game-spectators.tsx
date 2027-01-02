"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { useState } from "react";
import { Crown, Eye } from "lucide-react";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { memberName, roomMembers, type GameRoom } from "@/features/perabel/shared/types";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import "@/features/perabel/shared/game-spectators.css";

export function GameSpectators({ room }: { room: GameRoom }) {
  const t = useTranslation();
  const { client, status, pending, viewerId } = useGameClient();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const ids = room.spectatorIds ?? [];
  const members = roomMembers(room);

  async function kick(id: string) {
    if (pending || status !== "connected" || viewerId !== room.hostId || id === viewerId || !ids.includes(id)) return;
    try {
      await client.kick(id);
      setSelected(null);
    } catch {
      // The room client displays the server's error and leaves the action available for retry.
    }
  }
  return (
    <>
      <button
        className="game-spectators-button"
        type="button"
        aria-label={t(`관전자 목록 ${ids.length}명`)}
        onClick={() => setOpen(true)}
      >
        <span className="game-spectators-label">{t("관전")}</span>
        <b>{ids.length}</b>
      </button>
      {open && (
        <GameDialog
          icon={<Eye />}
          title={t(`관전자 ${ids.length}명`)}
          className="game-spectators-dialog"
          onClose={() => { setOpen(false); setSelected(null); }}
        >
          {ids.length ? (
            <ul className="game-spectators-list">
              {ids.map((id) => (
                <li key={id}>
                  <RoomAvatar
                    id={id}
                    number={members.indexOf(id) + 1}
                    person={room.memberProfiles?.[id]}
                  />
                  <div className="game-spectator-identity">
                    <strong>
                      {memberName(
                        room,
                        id,
                        viewerId,
                        room.memberProfiles?.[id]?.name,
                      )}
                    </strong>
                    <span>{id === viewerId ? t("나 · 관전 중") : t("관전 중")}</span>
                  </div>
                  {id === room.hostId && (
                    <small>
                      <Crown size={12} aria-hidden="true" />{t("방장")}
                    </small>
                  )}
                  {viewerId === room.hostId && id !== viewerId && (
                    selected === id ? (
                      <div className="spectator-kick-confirm">
                        <p>{t("이 방에서 내보내고 재입장을 제한할까요?")}</p>
                        <button type="button" disabled={pending} onClick={() => setSelected(null)}>{t("취소")}</button>
                        <button type="button" className="spectator-kick" disabled={pending || status !== "connected" || !!room.disconnected?.[id]}
                          onClick={() => void kick(id)}>{t("강퇴")}</button>
                      </div>
                    ) : (
                      <button type="button" className="spectator-kick" disabled={pending || status !== "connected" || !!room.disconnected?.[id]}
                        onClick={() => setSelected(id)}>{t("강퇴")}</button>
                    )
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="game-spectators-empty">{t("관전자 없음")}</p>
          )}
        </GameDialog>
      )}
    </>
  );
}
