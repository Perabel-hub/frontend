"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { useState } from "react";
import { Eye, Crown } from "lucide-react";
import { RoomAvatar } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
import { memberName, roomMembers, type GameRoom } from "@/features/perabel/shared/types";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import "@/features/perabel/shared/game-spectators.css";

export function GameSpectators({ room }: { room: GameRoom }) {
  const t = useTranslation();
  const { viewerId } = useGameClient();
  const [open, setOpen] = useState(false);
  const ids = room.spectatorIds ?? [];
  const members = roomMembers(room);
  return (
    <>
      <button
        className="game-spectators-button"
        aria-label={`관전자 목록 ${ids.length}명`}
        onClick={() => setOpen(true)}
      >
        <Eye size={17} aria-hidden="true" />
        <span className="game-spectators-label">{t("관전")}</span>
        <b>{ids.length}</b>
      </button>
      {open && (
        <GameDialog
          title={`관전자 ${ids.length}명`}
          className="game-spectators-dialog"
          onClose={() => setOpen(false)}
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
