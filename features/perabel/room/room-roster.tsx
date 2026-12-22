"use client";
import { useClickGuard } from "@/features/perabel/shared/use-click-guard";
import { type ReactNode, type PointerEvent, useRef, useEffect, useContext, useId, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Crown, Eye, LoaderCircle, Settings2, UserMinus, UsersRound } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import {
  createRoleMoveController,
  projectRoleMove,
  type RoomRole,
} from "@/features/perabel/room/role-move";
import { duelSeats, duelSide, isDuelGame, memberName, roomMembers, type GameRoom } from "@/features/perabel/shared/types";

import { RoomAvatar, RoomIdentity } from "@/features/perabel/room/room-profile";
type Role = RoomRole;
function MemberCard({
  id,
  room,
  onRoleChange,
  onSeatChange,
  moving,
  blocked,
  number,
}: {
  id: string;
  room: GameRoom;
  onRoleChange: (id: string, role: Role, seat?: 1 | 2) => void;
  onSeatChange: (id: string, seat: 1 | 2) => void;
  moving: boolean;
  blocked: boolean;
  number: number;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const { profile } = useContext(RoomIdentity);
  const [confirmation, setConfirmation] = useState<"transfer" | "kick" | null>(null);
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const host = room.hostId === viewerId;
  const spectator = !room.players.includes(id);
  const awaitingReturn = room.status === "playing" && !room.returnedIds?.includes(id);
  const disabled = blocked || pending || status !== "connected";
  const name = memberName(room, id, viewerId, profile.name);
  const manage = host && id !== viewerId;
  const canMove = !spectator || room.players.length < Math.min(room.gameType === "poker" || !room.gameType ? 7 : 2, room.maxPlayer);
  const drag = useRef<{ pointer: number; x: number; y: number } | null>(null);
  const [preview, setPreview] = useState<{ x: number; y: number; target: HTMLElement | null } | null>(null);
  const draggable = (host || id === viewerId) && !disabled && room.status === "watting";
  const target = preview?.target;
  const side = isDuelGame(room.gameType) && !spectator ? duelSide(room.gameType, duelSeats(room).indexOf(id)) : null;
  useEffect(() => {
    if (!target) return;
    target.setAttribute("data-drop-target", "true");
    return () => { target.removeAttribute("data-drop-target"); };
  }, [target]);

  function destination(event: PointerEvent<HTMLLIElement>) {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const zone = hit?.closest(".arena-role-section")?.querySelector<HTMLElement>(".role-zone");
    if (!zone || !event.currentTarget.closest(".arena-roster")?.contains(zone)) return null;
    if (zone.classList.contains("role-zone-spectators")) return spectator ? null : zone;
    if (!isDuelGame(room.gameType)) return spectator && canMove ? zone : null;
    const seat = hit?.closest<HTMLElement>("[data-seat]");
    if (!seat) return spectator && canMove ? zone.querySelector<HTMLElement>(".arena-empty-seat") : null;
    if (seat.dataset.playerId === id) return null;
    if (spectator) return canMove && !seat.dataset.playerId ? seat : null;
    if (Object.keys(room.disconnected ?? {}).length || (!host && seat.dataset.playerId)) return null;
    return seat;
  }

  function cancelDrag() {
    drag.current = null;
    setPreview(null);
  }

  const showMenu = room.status === "watting" && (manage || (id === viewerId && !spectator));
  return (
    <li className="arena-member" data-player-id={id} aria-busy={moving || awaitingReturn} data-awaiting-return={awaitingReturn}
      data-moving={moving} data-offline={!!room.disconnected?.[id]}
      data-draggable={draggable}
      data-seat={side ? duelSeats(room).indexOf(id) + 1 : undefined}
      data-side={side?.tone}
      onContextMenu={(event) => {
        if (!showMenu || disabled || !menu.current || !settingsButton.current) return;
        event.preventDefault();
        cancelDrag();
        if (!menu.current.matches(":popover-open")) settingsButton.current.click();
      }}
      onPointerDown={(event) => {
        if (!draggable || !event.isPrimary || event.button !== 0 ||
            (event.target as Element).closest("button, [popover], input, a")) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start || start.pointer !== event.pointerId) return;
        if (!draggable) return cancelDrag();
        if (!preview && Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 6) return;
        setPreview({ x: event.clientX, y: event.clientY, target: destination(event) });
      }}
      onPointerCancel={cancelDrag}
      onLostPointerCapture={cancelDrag}
      onPointerUp={(event) => {
        if (drag.current?.pointer !== event.pointerId) return;
        const drop = draggable && preview ? destination(event) : null;
        cancelDrag();
        if (!drop) return;
        const seat = Number(drop.dataset.seat);
        if (seat === 1 || seat === 2) {
          if (spectator) onRoleChange(id, "player", seat);
          else onSeatChange(id, seat);
        } else onRoleChange(id, spectator ? "player" : "spectator");
      }}
    >
      {preview && createPortal(
        <div className="room-drag-preview" aria-hidden="true"
          style={{ left: preview.x, top: preview.y, transform: "translate(-50%, -115%)" }}>
          <RoomAvatar id={id} number={number} />
          <strong>{name}</strong>
        </div>, document.body
      )}
      <span className="lounge-member-avatar">
        <RoomAvatar id={id} number={number} />
        {side && <span className="lounge-side-badge" data-side={side.tone} title={side.label} aria-label={side.label}>{side.symbol || side.label}</span>}
        {awaitingReturn && <span className="lounge-return-spinner" aria-hidden="true" />}
      </span>
      <div className="arena-member-name">
        <strong title={name}>{id === room.hostId && <Crown className="lounge-host-crown" size={17} aria-label="방장" />}{name}</strong>
        {awaitingReturn && !room.disconnected?.[id] && (
          <span className="lounge-return-status" role="status">복귀 대기</span>
        )}
        {room.disconnected?.[id] && (
          <span className="lounge-reconnecting">재접속 대기</span>
        )}
      </div>
      {moving && (
        <LoaderCircle
          className="member-move-pending loading-icon"
          size={14}
          aria-label="이동 확인 중"
        />
      )}
      {showMenu && (
        <button className="member-settings" aria-label={name + " 설정"} disabled={disabled}
          ref={settingsButton} popoverTarget={menuId}>
          <Settings2 size={17} aria-hidden="true" />
        </button>
      )}
      {showMenu && (
        <div ref={menu} id={menuId} popover="auto" className="member-menu" role="group"
          aria-label={name + " 설정"}
          onToggle={(event) => {
            if (event.newState === "closed") setConfirmation(null);
          }}>
          {!confirmation ? (
            <>
              {canMove && (
                <button disabled={disabled} onClick={() => {
                  menu.current?.hidePopover();
                  onRoleChange(id, spectator ? "player" : "spectator");
                }}>
                  {spectator ? <UsersRound size={16} /> : <Eye size={16} />}
                  {spectator ? "빈자리로 이동" : "관전으로 이동"}
                </button>
              )}
              {side && !Object.keys(room.disconnected ?? {}).length &&
                (host || room.players.length < 2) && (
                <button disabled={disabled} onClick={() => {
                  menu.current?.hidePopover();
                  onSeatChange(id, duelSeats(room).indexOf(id) === 0 ? 2 : 1);
                }}>
                  <UsersRound size={16} /> {duelSide(room.gameType, duelSeats(room).indexOf(id) === 0 ? 1 : 0).label} 자리로 이동
                </button>
              )}
              {manage && <>
                <button disabled={disabled || !!room.disconnected?.[id]} onClick={() => setConfirmation("transfer")}>
                  <Crown size={16} />방장 넘기기
                </button>
                <button className="member-kick" disabled={disabled} onClick={() => setConfirmation("kick")}>
                  <UserMinus size={16} />강퇴
                </button>
              </>}
            </>
          ) : manage && (
            <>
              <p>{name}님{confirmation === "transfer" ? "에게 방장을 넘길까요?" : "을 방에서 내보내고 재입장을 제한할까요?"}</p>
              <button onClick={() => setConfirmation(null)}>취소</button>
              <button className={confirmation === "kick" ? "member-kick" : "member-confirm"}
                disabled={disabled || (confirmation === "transfer" && !!room.disconnected?.[id])}
                onClick={async () => {
                  try {
                    if (confirmation === "transfer") await client.transferHost(id);
                    else await client.kick(id);
                  } catch {
                    // The room client reports server errors.
                  } finally {
                    menu.current?.hidePopover();
                  }
                }}>{confirmation === "transfer" ? "방장 넘기기" : "강퇴"}</button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
export function RoomRoster({ room, actions, playerFooter, playerChat }: {
  room: GameRoom;
  actions?: ReactNode;
  playerFooter?: ReactNode;
  playerChat?: ReactNode;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const guard = useClickGuard();
  const [moves] = useState(() => createRoleMoveController());
  const { move: optimisticMove, notice } = useSyncExternalStore(
    moves.subscribe,
    moves.getSnapshot,
    moves.getServerSnapshot,
  );
  useEffect(() => {
    moves.sync(room, status === "connected");
  }, [moves, room, status]);
  useEffect(() => () => moves.cancel(), [moves]);
  const displayedRoom = projectRoleMove(room, optimisticMove);
  const blocked = pending || !!optimisticMove;
  const host = room.hostId === viewerId;
  const capacity = Math.min(room.gameType === "poker" || room.gameType === undefined ? 7 : 2, room.maxPlayer);
  function changeRole(id: string, role: Role, seat?: 1 | 2) {
    if (
      (!host && id !== viewerId) ||
      room.status !== "watting" ||
      blocked ||
      status !== "connected"
    )
      return false;
    return moves.move(room, id, role, () => client.changeRole(role, id, seat), seat);
  }
  const member = (id: string) => (
    <MemberCard
      key={id}
      id={id}
      room={displayedRoom}
      number={roomMembers(room).indexOf(id) + 1}
      moving={optimisticMove?.playerId === id}
      blocked={blocked}
      onRoleChange={changeRole}
      onSeatChange={(player, seat) => {
        if (room.status !== "watting" || blocked || status !== "connected" || Object.keys(room.disconnected ?? {}).length || (!host && (player !== viewerId || room.players.length === 2))) return;
        moves.move(room, player, "player", () => client.changeSeat(seat, player), seat);
      }}
    />
  );
  const vacancy = (seat?: 1 | 2) =>
    room.status === "watting" && !displayedRoom.players.includes(viewerId) ? (
      <button className="seat-join" disabled={blocked || status !== "connected"}
        onClick={() => changeRole(viewerId, "player", seat)}>
        게임 참가
      </button>
    ) : "참가 대기";
  return (
    <div className="arena-roster" {...guard}>
      <div className="arena-role-board">
        <section className="arena-role-section lounge-players">
          <header className="lounge-player-toolbar">
            <h3 className="arena-zone-heading">
              <UsersRound size={22} aria-hidden="true" />
              플레이어
              <span>{displayedRoom.players.length} / {capacity}</span>
            </h3>
            {actions}
          </header>
          <div
            className="role-zone role-zone-players"
            aria-label="참가자 영역"
          >
            <ul className="arena-members">
              {isDuelGame(room.gameType) ? (
                duelSeats(displayedRoom).map((id, index) =>
                  id ? (
                    member(id)
                  ) : (
                    <li
                      key={`seat-${index}`}
                      className="arena-empty-seat"
                      data-seat={index + 1}
                      data-side={duelSide(room.gameType, index).tone}
                    >
                      <span className="lounge-vacant-side" data-side={duelSide(room.gameType, index).tone}>
                        <i aria-hidden="true">{duelSide(room.gameType, index).symbol}</i>
                        {duelSide(room.gameType, index).label}
                      </span>
                      {vacancy((index + 1) as 1 | 2)}
                    </li>
                  ),
                )
              ) : (
                <>
                  {displayedRoom.players.map(member)}
                  {Array.from(
                    {
                      length: Math.max(
                        0,
                        capacity - displayedRoom.players.length,
                      ),
                    },
                    (_, index) => (
                      <li key={`empty-${index}`} className="arena-empty-seat">
                        {vacancy()}
                      </li>
                    ),
                  )}
                </>
              )}
            </ul>
          </div>
          <div className="lounge-player-footer">
            {room.status === "watting" && displayedRoom.players.includes(viewerId) && (
              <button
                className="lounge-spectate"
                disabled={blocked || status !== "connected"}
                onClick={() => changeRole(viewerId, "spectator")}
              >
                <Eye size={17} aria-hidden="true" />
                관전으로 이동
              </button>
            )}
            {playerFooter}
          </div>
        </section>
        <section className="arena-role-section lounge-viewers">
          <h3 className="arena-zone-heading">
            <Eye size={16} aria-hidden="true" />
            관전<span>{displayedRoom.spectatorIds?.length ?? 0}</span>
          </h3>
          <div
            className="role-zone role-zone-spectators"
            aria-label="관전자 영역"
          >
            <ul className="arena-members arena-spectators">
              {displayedRoom.spectatorIds?.map(member)}
            </ul>
            {!displayedRoom.spectatorIds?.length && (
              <div className="arena-spectators-empty">
                <Eye size={24} aria-hidden="true" />
                <span>관전자 없음</span>
              </div>
            )}
          </div>
        </section>
        {playerChat}
      </div>
      <span className="sr-only" role="status">
        {notice}
      </span>
    </div>
  );
}

