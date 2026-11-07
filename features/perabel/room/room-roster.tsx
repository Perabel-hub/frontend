"use client";
import { useRef, useState } from "react";
import {
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { ArrowRightLeft, Crown, Eye, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "../shared/room-provider";
import { roomMembers, type GameRoom } from "../shared/types";

type Role = "player" | "spectator";
function MemberCard({
  id,
  room,
  onDrop,
  onMove,
  onDragStart,
}: {
  id: string;
  room: GameRoom;
  onDrop: (id: string, info: PanInfo) => void;
  onMove: (id: string, info: PanInfo) => void;
  onDragStart: () => void;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const controls = useDragControls();
  const reduced = useReducedMotion();
  const host = room.hostId === viewerId;
  const spectator = !room.players.includes(id);
  const number = roomMembers(room).indexOf(id) + 1;
  const disabled = pending || status !== "connected";
  const draggable = (host || id === viewerId) && !disabled && room.status === "watting";
  return (
    <motion.li
      layout={!reduced}
      className="arena-member"
      data-draggable={draggable}
      data-player-id={id}
      style={{ touchAction: draggable ? "none" : undefined }}
      onPointerDown={(event) => {
        if (!draggable || event.button !== 0) return;
        if (event.target instanceof Element && event.target.closest("button, details, a, input")) return;
        controls.start(event);
      }}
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
      onDragStart={onDragStart}
      onDrag={(_, info) => onMove(id, info)}
      onDragEnd={(_, info) => onDrop(id, info)}
    >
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
      {(host || id === viewerId) && room.status === "watting" && (
        <button
          className="member-role-switch"
          aria-label={`플레이어 ${number} ${spectator ? "게임 참가" : "관전으로 이동"}`}
          title={spectator ? "게임 참가" : "관전으로 이동"}
          disabled={disabled || (spectator && room.players.length >= Math.min(7, room.maxPlayer))}
          onClick={() => void client.changeRole(spectator ? "player" : "spectator", id).catch(() => {})}
        ><ArrowRightLeft size={16} aria-hidden="true" /></button>
      )}
      {host && id !== viewerId && (
        <details className="arena-member-menu">
          <summary aria-label={`플레이어 ${number} 관리`}>•••</summary>
          <div>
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
  const [dragging, setDragging] = useState(false);
  const [dropRole, setDropRole] = useState<Role | null>(null);
  const host = room.hostId === viewerId;
  const capacity = Math.min(7, room.maxPlayer);
  function targetRole(info: PanInfo): Role | null {
    const x = info.point.x - window.scrollX, y = info.point.y - window.scrollY;
    const zones: [Role, HTMLDivElement | null][] = [["player", playerZone.current], ["spectator", spectatorZone.current]];
    for (const [role, element] of zones) {
      const box = element?.getBoundingClientRect();
      if (box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) return role;
    }
    return null;
  }
  function drop(id: string, info: PanInfo) {
    setDragging(false);
    setDropRole(null);
    if ((!host && id !== viewerId) || room.status !== "watting" || pending || status !== "connected") return;
    const role = targetRole(info);
    if (!role || (role === "player") === room.players.includes(id)) return;
    void client.changeRole(role, id)
      .then(() => setNotice(role === "player" ? "참가자로 이동" : "관전으로 이동"))
      .catch(() => setNotice("이동 실패. 참가 자리를 확인해 주세요."));
  }
  const member = (id: string) => (
    <MemberCard key={id} id={id} room={room} onDrop={drop}
      onDragStart={() => setDragging(true)} onMove={(_, info) => setDropRole(targetRole(info))} />
  );
  return (
    <div className="arena-roster">
      <div className="arena-roster-bar">
        <span className="inline-flex items-center gap-2 font-bold">
          <UsersRound size={17} />
          참가자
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
      <div className="arena-role-board" data-dragging={dragging}>
        <section className="arena-role-section">
          <h3 className="arena-zone-heading"><UsersRound size={16} aria-hidden="true" />게임 참가<span>{room.players.length} / {capacity}</span></h3>
          <div ref={playerZone} className="role-zone role-zone-players" aria-label="참가자 영역" data-drop-active={dropRole === "player"}>
            <ul className="arena-members">
              {room.players.map(member)}
              {Array.from({ length: Math.max(0, capacity - room.players.length) }, (_, index) => (
                <li key={`empty-${index}`} className="arena-empty-seat"><span>{room.players.length + index + 1}</span>빈 자리</li>
              ))}
            </ul>
          </div>
        </section>
        <section className="arena-role-section">
          <h3 className="arena-zone-heading"><Eye size={16} aria-hidden="true" />관전<span>{room.spectatorIds?.length ?? 0}</span></h3>
          <div ref={spectatorZone} className="role-zone role-zone-spectators" aria-label="관전자 영역" data-drop-active={dropRole === "spectator"}>
            <ul className="arena-members arena-spectators">{room.spectatorIds?.map(member)}</ul>
            {!room.spectatorIds?.length && <div className="arena-spectators-empty"><Eye size={24} aria-hidden="true" /><span>관전자 없음</span></div>}
          </div>
        </section>
      </div>
      <span className="sr-only" role="status">
        {notice}
      </span>
    </div>
  );
}
