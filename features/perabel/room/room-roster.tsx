"use client";
import { useRef, useState } from "react";
import {
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { Crown, Eye, GripVertical, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "../shared/room-provider";
import { roomMembers, type GameRoom } from "../shared/types";

type Role = "player" | "spectator";
function MemberCard({
  id,
  room,
  onDrop,
}: {
  id: string;
  room: GameRoom;
  onDrop: (id: string, info: PanInfo) => void;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const controls = useDragControls();
  const reduced = useReducedMotion();
  const host = room.hostId === viewerId;
  const spectator = !room.players.includes(id);
  const number = roomMembers(room).indexOf(id) + 1;
  const disabled = pending || status !== "connected";
  const draggable = host && !disabled && room.status === "watting";
  return (
    <motion.li
      layout={!reduced}
      className="arena-member"
      drag={draggable}
      dragListener={false}
      dragControls={controls}
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={{
        scale: 1.04,
        zIndex: 40,
        boxShadow: "0 8px 24px #18181b1a",
      }}
      onDragEnd={(_, info) => onDrop(id, info)}
    >
      {draggable && (
        <button
          className="member-grip"
          aria-label={`플레이어 ${number} 드래그 이동`}
          style={{ touchAction: "none" }}
          onPointerDown={(e) => controls.start(e)}
        >
          <GripVertical size={18} />
        </button>
      )}
      <span className={`arena-avatar palette-avatar-${number % 4}`}>
        {spectator ? <Eye size={22} /> : <UsersRound size={22} />}
      </span>
      <div className="arena-member-name">
        <strong>{id === viewerId ? "나" : `플레이어 ${number}`}</strong>
        {id === room.hostId && (
          <span className="arena-host">
            <Crown size={12} />
            방장
          </span>
        )}
      </div>
      {(host || id === viewerId) && (
        <details className="arena-member-menu">
          <summary aria-label={`플레이어 ${number} 관리`}>•••</summary>
          <div>
            {room.status === "watting" && (
              <Button
                variant="ghost"
                disabled={disabled}
                onClick={() =>
                  void client
                    .changeRole(spectator ? "player" : "spectator", id)
                    .catch(() => {})
                }
              >
                {spectator ? "게임 참가" : "관전으로 이동"}
              </Button>
            )}
            {host && id !== viewerId && (
              <>
                <Button
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => void client.transferHost(id).catch(() => {})}
                >
                  방장 전달
                </Button>
                <Button
                  variant="destructive"
                  disabled={disabled}
                  onClick={() => void client.kick(id).catch(() => {})}
                >
                  강퇴
                </Button>
              </>
            )}
          </div>
        </details>
      )}
    </motion.li>
  );
}
export function RoomRoster({ room }: { room: GameRoom }) {
  const { viewerId, client, pending, status } = useGameClient();
  const playerZone = useRef<HTMLDivElement>(null),
    spectatorZone = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");
  const host = room.hostId === viewerId;
  const capacity =
    room.gameType === "gomoku"
      ? 2
      : room.gameType === "poker"
        ? Math.min(7, room.maxPlayer)
        : room.maxPlayer;
  function drop(id: string, info: PanInfo) {
    if (!host || room.status !== "watting" || pending || status !== "connected")
      return;
    const x = info.point.x - window.scrollX,
      y = info.point.y - window.scrollY;
    const zones: [Role, HTMLDivElement | null][] = [
      ["player", playerZone.current],
      ["spectator", spectatorZone.current],
    ];
    for (const [role, element] of zones) {
      const box = element?.getBoundingClientRect();
      if (
        !box ||
        x < box.left ||
        x > box.right ||
        y < box.top ||
        y > box.bottom
      )
        continue;
      if ((role === "player") === room.players.includes(id)) return;
      void client
        .changeRole(role, id)
        .then(() =>
          setNotice(
            role === "player" ? "참가자로 이동했어요" : "관전으로 이동했어요",
          ),
        )
        .catch(() =>
          setNotice("이동하지 못했어요. 참가 자리를 확인해 주세요."),
        );
      return;
    }
  }
  return (
    <div className="arena-roster">
      <div className="arena-roster-bar">
        <span className="inline-flex items-center gap-2 font-bold">
          <UsersRound size={17} />
          {room.players.length} / {capacity}
        </span>
        {room.status === "watting" && (
          <Button
            variant="outline"
            className="arena-role"
            disabled={
              pending ||
              status !== "connected" ||
              (!room.players.includes(viewerId) &&
                room.players.length >= capacity)
            }
            onClick={() =>
              void client
                .changeRole(
                  room.players.includes(viewerId) ? "spectator" : "player",
                )
                .catch(() => {})
            }
          >
            {room.players.includes(viewerId) ? "관전으로 이동" : "게임 참가"}
          </Button>
        )}
      </div>
      {host && room.status === "watting" && (
        <p className="drag-hint">
          <GripVertical size={14} /> 손잡이를 끌어 참가 · 관전으로 이동
        </p>
      )}
      <div
        ref={playerZone}
        className="role-zone role-zone-players"
        aria-label="참가자 영역"
      >
        <ul className="arena-members">
          {room.players.map((id) => (
            <MemberCard key={id} id={id} room={room} onDrop={drop} />
          ))}
        </ul>
        {room.players.length < capacity && (
          <div className="role-drop-placeholder">
            함께할 자리 · {capacity - room.players.length}
          </div>
        )}
      </div>
      <div className="arena-spectators-title">
        <Eye size={17} />
        관전<span>{room.spectatorIds?.length ?? 0}</span>
      </div>
      <div
        ref={spectatorZone}
        className="role-zone role-zone-spectators"
        aria-label="관전자 영역"
      >
        <ul className="arena-members arena-spectators">
          {room.spectatorIds?.map((id) => (
            <MemberCard key={id} id={id} room={room} onDrop={drop} />
          ))}
        </ul>
        {!room.spectatorIds?.length && (
          <div className="role-drop-placeholder">관전 자리</div>
        )}
      </div>
      <span className="sr-only" role="status">
        {notice}
      </span>
    </div>
  );
}
