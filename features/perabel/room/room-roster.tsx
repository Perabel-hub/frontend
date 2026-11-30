"use client";
import {
  useEffect,
  useContext,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  animate,
  LayoutGroup,
  motion,
  useMotionValue,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import {
  ArrowRightLeft,
  Crown,
  Ellipsis,
  Eye,
  LoaderCircle,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import {
  createRoleMoveController,
  projectRoleMove,
  type RoomRole,
} from "@/features/perabel/room/role-move";
import { gomokuSeats, roomMembers, type GameRoom } from "@/features/perabel/shared/types";

import { memberName } from "@/features/perabel/shared/types";
import { RoomAvatar, RoomIdentity } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
type Role = RoomRole;
function MemberCard({
  id,
  room,
  onDrop,
  onMove,
  onDragStart,
  onRoleChange,
  moving,
  blocked,
  number,
}: {
  id: string;
  room: GameRoom;
  onDrop: (id: string, info: PanInfo) => boolean;
  onRoleChange: (id: string, role: Role) => void;
  moving: boolean;
  blocked: boolean;
  number: number;
  onMove: (id: string, info: PanInfo) => void;
  onDragStart: () => void;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const { profile } = useContext(RoomIdentity);
  const controls = useDragControls();
  const x = useMotionValue(0),
    y = useMotionValue(0);
  const reduced = useReducedMotion();
  const [givingHost, setGivingHost] = useState(false);
  const host = room.hostId === viewerId;
  const spectator = !room.players.includes(id);
  const disabled = blocked || pending || status !== "connected";
  const draggable =
    (host || id === viewerId) && !disabled && room.status === "watting";
  const name = memberName(room, id, viewerId, profile.name);
  const canGiveHost = host && id !== viewerId && room.status === "watting" && !disabled && !room.disconnected?.[id];
  return (
    <motion.li
      layout={!reduced}
      layoutId={reduced ? undefined : `room-member-${id}`}
      initial={false}
      transition={{ layout: { type: "spring", stiffness: 330, damping: 32 } }}
      aria-busy={moving}
      data-moving={moving}
      className="arena-member"
      data-draggable={draggable}
      data-player-id={id}
      data-offline={!!room.disconnected?.[id]}
      data-seat={
        room.gameType === "gomoku" && !spectator
          ? gomokuSeats(room).indexOf(id) + 1
          : undefined
      }
      style={{ x, y, touchAction: draggable ? "none" : undefined }}
      onPointerDown={(event) => {
        if (!draggable || event.button !== 0) return;
        if (
          event.target instanceof Element &&
          event.target.closest("button, details, a, input")
        )
          return;
        controls.start(event);
      }}
      drag={draggable}
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      whileDrag={{
        scale: 1.04,
        zIndex: 40,
        boxShadow: "0 8px 24px #18181b1a",
      }}
      onDragStart={onDragStart}
      onDrag={(_, info) => onMove(id, info)}
      onDragEnd={(_, info) => {
        if (onDrop(id, info)) {
          // A seat swap keeps this card mounted; clear the drag offset before layout moves it.
          x.set(0);
          y.set(0);
        } else {
          animate(
            x,
            0,
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 330, damping: 30 },
          );
          animate(
            y,
            0,
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 330, damping: 30 },
          );
        }
      }}
    >
      {room.gameType === "gomoku" && !spectator && (
        <span className="lounge-seat-label">
          <i
            data-stone={gomokuSeats(room).indexOf(id) === 0 ? "black" : "white"}
          />
          {gomokuSeats(room).indexOf(id) + 1}번 ·{" "}
          {gomokuSeats(room).indexOf(id) === 0 ? "흑" : "백"}
        </span>
      )}
      <RoomAvatar id={id} number={number} />
      <div className="arena-member-name">
        <strong>{memberName(room, id, viewerId, profile.name)}</strong>
        {room.disconnected?.[id] && (
          <span className="lounge-reconnecting">재접속 대기</span>
        )}
        {id === room.hostId && (
          <span className="arena-host">
            <Crown size={12} />
            방장
          </span>
        )}
      </div>
      {moving && (
        <LoaderCircle
          className="member-move-pending loading-icon"
          size={14}
          aria-label="이동 확인 중"
        />
      )}
      {(host || id === viewerId) && room.status === "watting" && (
        <button
          className="member-role-switch"
          aria-label={`플레이어 ${number} ${spectator ? "게임 참가" : "관전으로 이동"}`}
          title={spectator ? "게임 참가" : "관전으로 이동"}
          disabled={
            disabled ||
            (spectator &&
              room.players.length >=
                Math.min(room.gameType === "poker" || room.gameType === undefined ? 7 : 2, room.maxPlayer))
          }
          onClick={() => onRoleChange(id, spectator ? "player" : "spectator")}
        >
          <ArrowRightLeft size={16} aria-hidden="true" />
        </button>
      )}
      {host && id !== viewerId && room.status === "watting" && (
        <button type="button" className="member-host-transfer" disabled={!canGiveHost}
          aria-label={name + "님에게 방장 주기"} onClick={() => setGivingHost(true)}>
          <Crown size={14} aria-hidden="true" />방장 주기
        </button>
      )}
      {givingHost && host && room.status === "watting" && <GameDialog title="방장을 위임할까요?" onClose={() => setGivingHost(false)}>
        <p><strong>{name}</strong>님에게 방장을 넘깁니다. 방 설정과 게임 시작 권한도 함께 이동합니다.</p>
        <div className="dialog-actions">
          <button className="secondary-button" onClick={() => setGivingHost(false)}>취소</button>
          <button className="primary-button" disabled={!canGiveHost} onClick={() => {
            if (canGiveHost) void client.transferHost(id).then(() => setGivingHost(false)).catch(() => {});
          }}>방장 위임하기</button>
        </div>
      </GameDialog>}
      {host && id !== viewerId && (
        <details className="arena-member-menu">
          <summary aria-label={name + "님 관리"}><Ellipsis size={19} aria-hidden="true" /></summary>
          <div>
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
  const layoutId = useId();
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
  const [dragging, setDragging] = useState(false);
  const [dropRole, setDropRole] = useState<Role | null>(null);
  const host = room.hostId === viewerId;
  const capacity = Math.min(room.gameType === "poker" || room.gameType === undefined ? 7 : 2, room.maxPlayer);
  function targetRole(info: PanInfo): Role | null {
    const x = info.point.x - window.scrollX,
      y = info.point.y - window.scrollY;
    const zones: [Role, HTMLDivElement | null][] = [
      ["player", playerZone.current],
      ["spectator", spectatorZone.current],
    ];
    for (const [role, element] of zones) {
      const box = element?.getBoundingClientRect();
      if (
        box &&
        x >= box.left &&
        x <= box.right &&
        y >= box.top &&
        y <= box.bottom
      )
        return role;
    }
    return null;
  }
  function changeRole(id: string, role: Role) {
    if (
      (!host && id !== viewerId) ||
      room.status !== "watting" ||
      blocked ||
      status !== "connected"
    )
      return false;
    return moves.move(room, id, role, () => client.changeRole(role, id));
  }
  function changeSeat(id: string, seat: 1 | 2) {
    if (
      (!host && id !== viewerId) ||
      (room.players.length === 2 && !host) ||
      room.status !== "watting" ||
      blocked ||
      status !== "connected" ||
      Object.keys(room.disconnected ?? {}).length
    )
      return false;
    return moves.move(
      room,
      id,
      "player",
      () => client.changeSeat(seat, id),
      seat,
    );
  }
  function drop(id: string, info: PanInfo) {
    setDragging(false);
    setDropRole(null);
    const role = targetRole(info);
    if (
      role === "player" &&
      room.gameType === "gomoku" &&
      room.players.includes(id)
    ) {
      const x = info.point.x - window.scrollX,
        y = info.point.y - window.scrollY;
      for (const element of playerZone.current?.querySelectorAll<HTMLElement>(
        "[data-seat]",
      ) ?? []) {
        if (element.dataset.playerId === id) continue;
        const box = element.getBoundingClientRect();
        if (x >= box.left && x <= box.right && y >= box.top && y <= box.bottom)
          return changeSeat(id, Number(element.dataset.seat) as 1 | 2);
      }
      return false;
    }
    return role ? changeRole(id, role) : false;
  }
  const member = (id: string) => (
    <MemberCard
      key={id}
      id={id}
      room={displayedRoom}
      onDrop={drop}
      number={roomMembers(room).indexOf(id) + 1}
      moving={optimisticMove?.playerId === id}
      blocked={blocked}
      onRoleChange={(id, role) => {
        changeRole(id, role);
      }}
      onDragStart={() => setDragging(true)}
      onMove={(_, info) => setDropRole(targetRole(info))}
    />
  );
  return (
    <LayoutGroup id={layoutId}>
      <div className="arena-roster">
        <div className="arena-roster-bar">
          <span className="inline-flex items-center gap-2 font-bold">
            <UsersRound size={17} />
            참가자
          </span>
          {room.gameType === "gomoku" &&
            room.status === "watting" &&
            (host ||
              (room.players.length === 1 &&
                room.players.includes(viewerId))) && (
              <Button
                variant="outline"
                className="arena-role lounge-swap"
                disabled={
                  blocked ||
                  status !== "connected" ||
                  room.players.length === 0 ||
                  !!Object.keys(room.disconnected ?? {}).length
                }
                onClick={() => {
                  const id = room.players.includes(viewerId)
                    ? viewerId
                    : room.players[0];
                  changeSeat(id, gomokuSeats(room).indexOf(id) === 0 ? 2 : 1);
                }}
              >
                <ArrowRightLeft size={15} />
                {room.players.length === 2
                  ? "흑·백 자리 바꾸기"
                  : "흑·백 자리 이동"}
              </Button>
            )}
          {room.status === "watting" && (
            <Button
              variant="outline"
              className="arena-role"
              disabled={
                blocked ||
                status !== "connected" ||
                (!displayedRoom.players.includes(viewerId) &&
                  displayedRoom.players.length >= capacity)
              }
              onClick={() => {
                changeRole(
                  viewerId,
                  displayedRoom.players.includes(viewerId)
                    ? "spectator"
                    : "player",
                );
              }}
            >
              {displayedRoom.players.includes(viewerId)
                ? "관전으로 이동"
                : "게임 참가"}
            </Button>
          )}
        </div>
        <div className="arena-role-board" data-dragging={dragging}>
          <section className="arena-role-section">
            <h3 className="arena-zone-heading">
              <UsersRound size={16} aria-hidden="true" />
              게임 참가
              <span>
                {displayedRoom.players.length} / {capacity}
              </span>
            </h3>
            <div
              ref={playerZone}
              className="role-zone role-zone-players"
              aria-label="참가자 영역"
              data-drop-active={dropRole === "player"}
            >
              <ul className="arena-members">
                {room.gameType === "gomoku" ? (
                  gomokuSeats(displayedRoom).map((id, index) =>
                    id ? (
                      member(id)
                    ) : (
                      <li
                        key={`seat-${index}`}
                        className="arena-empty-seat"
                        data-seat={index + 1}
                      >
                        <span className="lounge-seat-label">
                          <i data-stone={index === 0 ? "black" : "white"} />
                          {index + 1}번 · {index === 0 ? "흑" : "백"}
                        </span>
                        {room.status === "watting" &&
                        room.players.length === 1 &&
                        (host || room.players.includes(viewerId)) ? (
                          <button
                            className="lounge-empty-move"
                            disabled={
                              blocked ||
                              status !== "connected" ||
                              !!Object.keys(room.disconnected ?? {}).length
                            }
                            onClick={() =>
                              changeSeat(room.players[0], (index + 1) as 1 | 2)
                            }
                          >
                            이 자리로 이동
                          </button>
                        ) : (
                          "참가 대기"
                        )}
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
                          <span>+</span>참가 대기
                        </li>
                      ),
                    )}
                  </>
                )}
              </ul>
            </div>
          </section>
          <section className="arena-role-section">
            <h3 className="arena-zone-heading">
              <Eye size={16} aria-hidden="true" />
              관전<span>{displayedRoom.spectatorIds?.length ?? 0}</span>
            </h3>
            <div
              ref={spectatorZone}
              className="role-zone role-zone-spectators"
              aria-label="관전자 영역"
              data-drop-active={dropRole === "spectator"}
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
        </div>
        <span className="sr-only" role="status">
          {notice}
        </span>
      </div>
    </LayoutGroup>
  );
}
