"use client";
import { useState } from "react";
import { Eye, Crown } from "lucide-react";
import { GameDialog } from "./game-dialog";
import { roomMembers, type GameRoom } from "./types";
import { useGameClient } from "./room-provider";
import "./game-spectators.css";

export function GameSpectators({ room }: { room: GameRoom }) {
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
        <span className="game-spectators-label">관전</span>
        <b>{ids.length}</b>
      </button>
      {open && (
        <GameDialog
          title={`관전자 ${ids.length}명`}
          onClose={() => setOpen(false)}
        >
          {ids.length ? (
            <ul className="game-spectators-list">
              {ids.map((id) => (
                <li key={id}>
                  <span className="game-spectator-avatar">
                    <Eye size={18} aria-hidden="true" />
                  </span>
                  <strong>
                    {id === viewerId
                      ? "나"
                      : `플레이어 ${members.indexOf(id) + 1}`}
                  </strong>
                  {id === room.hostId && (
                    <small>
                      <Crown size={12} aria-hidden="true" />
                      방장
                    </small>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="game-spectators-empty">관전자 없음</p>
          )}
        </GameDialog>
      )}
    </>
  );
}
