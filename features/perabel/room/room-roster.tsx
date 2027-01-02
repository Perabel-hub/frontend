"use client";
import { useTranslation } from "@/features/i18n/language-provider";
import { useClickGuard } from "@/features/perabel/shared/use-click-guard";
import { type ReactNode, type PointerEvent, useRef, useEffect, useContext, useId, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftRight, Crown, Eye, LoaderCircle, Settings2, UserMinus, UsersRound } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import {
  createRoleMoveController,
  projectRoleMove,
  type RoomRole,
} from "@/features/perabel/room/role-move";
import { gomokuSeats, isBot, maxPlayers, memberName, roomMembers, seatLimit, type GameRoom } from "@/features/perabel/shared/types";

import { seatColor } from "@/features/perabel/shared/game-catalog";
import { SeatBotMenu } from "@/features/perabel/room/seat-bots";
import { RoomAvatar, RoomIdentity } from "@/features/perabel/room/room-profile";
type Role = RoomRole;
/** Games for two name their sides, team games their teams, and the others only count seats. */
function seatLabel(room: GameRoom, index: number) {
  if (room.gameType === "tichu" || (room.gameType === "yutnori" && room.gameOptions?.teams)) return index % 2 ? "B팀" : "A팀";
  if (maxPlayers(room.gameType) > 2) return "";
  return (room.gameType === "chess" ? ["백","흑"] : room.gameType === "janggi" ? ["초","한"] : ["흑","백"])[index];
}
function SeatLabel({ room, index }: { room: GameRoom; index: number }) {
  const t = useTranslation();
  const label = seatLabel(room, index), many = maxPlayers(room.gameType) > 2;
  return (
    <span className="lounge-seat-label">
      <i data-stone={many ? "seat" : seatTone(room, index)} style={many ? { background: seatColor(index) } : undefined} />
      {t(`${index + 1}번 (자리)`)}{label && ` · ${t(label)}`}
    </span>
  );
}
function seatTone(room: GameRoom, index: number) {
  return room.gameType === "janggi" ? (index === 0 ? "cho" : "han") : seatLabel(room,index) === "흑" ? "black" : "white";
}
function MemberCard({
  id,
  room,
  onRoleChange,
  onSeatChange,
  onSwap,
  moving,
  blocked,
  number,
}: {
  id: string;
  room: GameRoom;
  onRoleChange: (id: string, role: Role, seat?: number) => void;
  onSeatChange: (id: string, seat: number) => void;
  onSwap: (id: string, other: string) => void;
  moving: boolean;
  blocked: boolean;
  number: number;
}) {
  const t = useTranslation();
  const { viewerId, client, pending, status } = useGameClient();
  const { profile } = useContext(RoomIdentity);
  const [confirmation, setConfirmation] = useState<"transfer" | "kick" | null>(null);
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const host = room.hostId === viewerId;
  const spectator = !room.players.includes(id);
  const bot = isBot(id);
  // Only the players are waited for, and only after a match: while the next one opens nobody is late.
  const finished = (room.gomoku ?? room.boardGame ?? room.tableGame)?.phase === "finished";
  const awaitingReturn = room.status === "playing" && finished && !spectator && !bot && !room.returnedIds?.includes(id);
  const disabled = blocked || pending || status !== "connected";
  const name = memberName(room, id, viewerId, profile.name);
  const manage = host && id !== viewerId;
  const canMove = !spectator || room.players.length < seatLimit(room);
  const drag = useRef<{ pointer: number; x: number; y: number } | null>(null);
  const [preview, setPreview] = useState<{ x: number; y: number; target: HTMLElement | null } | null>(null);
  const draggable = (host || id === viewerId) && !disabled && room.status === "watting";
  const target = preview?.target;
  useEffect(() => {
    if (!target) return;
    target.setAttribute("data-drop-target", "true");
    return () => { target.removeAttribute("data-drop-target"); };
  }, [target]);

  /** An empty place, or for the host another member who then takes the place of this one. */
  function destination(event: PointerEvent<HTMLLIElement>) {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const zone = hit?.closest(".arena-role-section")?.querySelector<HTMLElement>(".role-zone");
    if (!zone || !event.currentTarget.closest(".arena-roster")?.contains(zone)) return null;
    const member = hit?.closest<HTMLElement>("[data-player-id]"), other = member?.dataset.playerId;
    const free = (member?: string) => !member || (host && !room.disconnected?.[member] && !room.disconnected?.[id]);
    if (zone.classList.contains("role-zone-spectators")) return spectator ? null : other && free(other) ? member! : bot ? null : zone;
    const seat = hit?.closest<HTMLElement>("[data-seat]");
    if (!seat) return spectator && canMove ? zone.querySelector<HTMLElement>(".arena-empty-seat") : null;
    return other !== id && free(other) && (other || !spectator || canMove) ? seat : null;
  }
  const partner = target?.dataset.playerId;

  function cancelDrag() {
    drag.current = null;
    setPreview(null);
  }

  const showMenu = room.status === "watting" && (manage || (id === viewerId && !spectator));
  return (
    <li className="arena-member" data-player-id={id} aria-busy={moving || awaitingReturn} data-awaiting-return={awaitingReturn}
      data-moving={moving} data-offline={!!room.disconnected?.[id]}
      data-draggable={draggable}
      data-seat={!spectator ? gomokuSeats(room).indexOf(id) + 1 : undefined}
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
        const seat = Number(drop.dataset.seat), other = drop.dataset.playerId;
        if (other && (spectator || !seat)) onSwap(id, other);
        else if (seat) {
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
          {partner && <>
            <ArrowLeftRight className="room-drag-swap" size={18} aria-hidden="true" />
            <RoomAvatar id={partner} number={roomMembers(room).indexOf(partner) + 1} />
            <strong>{memberName(room, partner, viewerId, profile.name)}</strong>
          </>}
        </div>, document.body
      )}
      {!spectator && (
        <SeatLabel room={room} index={gomokuSeats(room).indexOf(id)} />
      )}
      <span className="lounge-member-avatar">
        <RoomAvatar id={id} number={number} />
        {awaitingReturn && <span className="lounge-return-spinner" aria-hidden="true" />}
      </span>
      <div className="arena-member-name">
        <strong title={name}>{id === room.hostId && <Crown className="arena-host-crown" size={15} role="img" aria-label={t("방장")} />}{name}</strong>
        {awaitingReturn && !room.disconnected?.[id] && (
          <span className="lounge-return-status" role="status">{t("복귀 대기")}</span>
        )}
        {room.disconnected?.[id] && (
          <span className="lounge-reconnecting">{t("재접속 대기")}</span>
        )}
      </div>
      {moving && (
        <LoaderCircle
          className="member-move-pending loading-icon"
          size={14}
          aria-label={t("이동 확인 중")}
        />
      )}
      {showMenu && (
        <button className="member-settings" aria-label={`${name} ${t("설정")}`} disabled={disabled}
          ref={settingsButton} popoverTarget={menuId}>
          <Settings2 size={17} aria-hidden="true" />
        </button>
      )}
      {showMenu && (
        <div ref={menu} id={menuId} popover="auto" className="member-menu" role="group"
          aria-label={`${name} ${t("설정")}`}
          onToggle={(event) => {
            if (event.newState === "closed") setConfirmation(null);
          }}>
          {!confirmation ? (
            <>
              {canMove && !bot && (
                <button disabled={disabled} onClick={() => {
                  menu.current?.hidePopover();
                  onRoleChange(id, spectator ? "player" : "spectator");
                }}>
                  {spectator ? <UsersRound size={16} /> : <Eye size={16} />}
                  {spectator ? t("빈자리로 이동") : t("관전으로 이동")}
                </button>
              )}
              {manage && <>
                {!bot && <button disabled={disabled || !!room.disconnected?.[id]} onClick={() => setConfirmation("transfer")}>
                  <Crown size={16} />{t("방장 넘기기")}
                </button>}
                <button className="member-kick" disabled={disabled} onClick={() => {
                  // A bot can be added again at any time.
                  if (!bot) return setConfirmation("kick");
                  menu.current?.hidePopover();
                  void client.kick(id).catch(() => {});
                }}>
                  <UserMinus size={16} />{bot ? t("봇 빼기") : t("강퇴")}
                </button>
              </>}
            </>
          ) : manage && (
            <>
              <p>{t(confirmation === "transfer" ? "{name}님에게 방장을 넘길까요?" : "{name}님을 방에서 내보내고 재입장을 제한할까요?").replace("{name}", () => name)}</p>
              <button onClick={() => setConfirmation(null)}>{t("취소")}</button>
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
                }}>{confirmation === "transfer" ? t("방장 넘기기") : t("강퇴")}</button>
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
  const t = useTranslation();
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
  function changeRole(id: string, role: Role, seat?: number) {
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
      moving={optimisticMove?.playerId === id || optimisticMove?.swap === id}
      blocked={blocked}
      onRoleChange={changeRole}
      onSeatChange={(player, seat) => {
        if (!host && (player !== viewerId || gomokuSeats(room)[seat - 1])) return;
        moves.move(room, player, "player", () => client.changeSeat(seat, player), seat);
      }}
      onSwap={(id, other) => {
        if (!host) return;
        moves.move(room, id, room.players.includes(id) ? "spectator" : "player", () => client.swapMembers([id, other]), undefined, other);
      }}
    />
  );
  const vacancy = (seat?: number) =>
    room.status === "watting" && !displayedRoom.players.includes(viewerId) ? (
      <button className="seat-join" disabled={blocked || status !== "connected"}
        onClick={() => changeRole(viewerId, "player", seat)}>
        {t("게임 참가")}
      </button>
    ) : t("참가 대기");
  return (
    <div className="arena-roster" {...guard}>
      <div className="arena-role-board">
        <section className="arena-role-section lounge-players">
          <header className="lounge-player-toolbar">
            <h3 className="arena-zone-heading">
              <UsersRound size={22} aria-hidden="true" />{t("플레이어")}
            </h3>
            {actions}
          </header>
          <div
            className="role-zone role-zone-players"
            aria-label={t("참가자 영역")}
          >
            <ul className="arena-members" data-seats={seatLimit(room)}>
              {(
                gomokuSeats(displayedRoom).map((id, index) =>
                  id ? (
                    member(id)
                  ) : (
                    <li
                      key={`seat-${index}`}
                      className="arena-empty-seat"
                      data-seat={index + 1}
                    >
                      <SeatLabel room={room} index={index} />
                      {vacancy(index + 1)}
                      <SeatBotMenu room={displayedRoom} seat={index + 1} disabled={blocked || status !== "connected"} />
                    </li>
                  ),
                )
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
                <Eye size={17} aria-hidden="true" />{t("관전으로 이동")}
              </button>
            )}
            {playerFooter}
          </div>
        </section>
        <section className="arena-role-section lounge-viewers">
          <h3 className="arena-zone-heading">
            <Eye size={16} aria-hidden="true" />{t("관전")}<span>{displayedRoom.spectatorIds?.length ?? 0}</span>
          </h3>
          <div
            className="role-zone role-zone-spectators"
            aria-label={t("관전자 영역")}
          >
            <ul className="arena-members arena-spectators">
              {displayedRoom.spectatorIds?.map(member)}
            </ul>
            {!displayedRoom.spectatorIds?.length && (
              <div className="arena-spectators-empty">
                <Eye size={24} aria-hidden="true" />
                <span>{t("관전자 없음")}</span>
              </div>
            )}
          </div>
        </section>
        {playerChat}
      </div>
      <span className="sr-only" role="status">
        {t(notice)}
      </span>
    </div>
  );
}
