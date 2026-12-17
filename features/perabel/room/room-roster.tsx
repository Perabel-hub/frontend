"use client";
import { useClickGuard } from "@/features/perabel/shared/use-click-guard";
import { type ReactNode, useEffect, useContext, useState, useSyncExternalStore } from "react";
import { Crown, Eye, LoaderCircle, Settings2, UsersRound } from "lucide-react";
import { useGameClient } from "@/features/perabel/shared/room-provider";
import {
  createRoleMoveController,
  projectRoleMove,
  type RoomRole,
} from "@/features/perabel/room/role-move";
import { gomokuSeats, memberName, roomMembers, type GameRoom } from "@/features/perabel/shared/types";

import { RoomAvatar, RoomIdentity } from "@/features/perabel/room/room-profile";
import { GameDialog } from "@/features/perabel/shared/game-dialog";
type Role = RoomRole;
function MemberCard({
  id,
  room,
  onRoleChange,
  moving,
  blocked,
  number,
}: {
  id: string;
  room: GameRoom;
  onRoleChange: (id: string, role: Role) => void;
  moving: boolean;
  blocked: boolean;
  number: number;
}) {
  const { viewerId, client, pending, status } = useGameClient();
  const { profile } = useContext(RoomIdentity);
  const [menu, setMenu] = useState<"actions" | "transfer" | "kick" | null>(null);
  const host = room.hostId === viewerId;
  const spectator = !room.players.includes(id);
  const disabled = blocked || pending || status !== "connected";
  const name = memberName(room, id, viewerId, profile.name);
  const manage = host && id !== viewerId;
  const canMove = !spectator || room.players.length < Math.min(room.gameType === "poker" || !room.gameType ? 7 : 2, room.maxPlayer);
  const showMenu = room.status === "watting" && (manage || (id === viewerId && !spectator));
  return (
    <li className="arena-member" data-player-id={id} aria-busy={moving}
      data-moving={moving} data-offline={!!room.disconnected?.[id]}>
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
        <strong title={name}>{name}</strong>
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
      {showMenu && (
        <button className="member-settings" aria-label={name + " 설정"} disabled={disabled}
          onClick={() => setMenu("actions")}>
          <Settings2 size={17} aria-hidden="true" />
        </button>
      )}
      {showMenu && menu && (
        <GameDialog title={name + " 설정"} onClose={() => setMenu(null)} className="member-dialog">
          {menu === "actions" ? (
            <>
              {canMove && (
                <button disabled={disabled} onClick={() => {
                  setMenu(null);
                  onRoleChange(id, spectator ? "player" : "spectator");
                }}>{spectator ? "빈자리로 이동" : "관전으로 이동"}</button>
              )}
              {manage && <>
                <button disabled={disabled || !!room.disconnected?.[id]} onClick={() => setMenu("transfer")}>방장 넘기기</button>
                <button className="member-kick" disabled={disabled} onClick={() => setMenu("kick")}>강퇴</button>
              </>}
            </>
          ) : manage && (
            <>
              <p>{name}님{menu === "transfer" ? "에게 방장을 넘길까요?" : "을 방에서 내보낼까요?"}</p>
              <button onClick={() => setMenu(null)}>취소</button>
              <button className={menu === "kick" ? "member-kick" : "primary-button"}
                disabled={disabled || (menu === "transfer" && !!room.disconnected?.[id])}
                onClick={async () => {
                  try {
                    if (menu === "transfer") await client.transferHost(id);
                    else await client.kick(id);
                  } catch {
                    // The room client reports server errors.
                  } finally {
                    setMenu(null);
                  }
                }}>{menu === "transfer" ? "방장 넘기기" : "강퇴"}</button>
            </>
          )}
        </GameDialog>
      )}
    </li>
  );
}
export function RoomRoster({ room, children }: { room: GameRoom; children?: ReactNode }) {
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
          {children}
          <h3 className="arena-zone-heading">
            <UsersRound size={16} aria-hidden="true" />
            게임 참가
            <span>
              {displayedRoom.players.length} / {capacity}
            </span>
          </h3>
          <div
            className="role-zone role-zone-players"
            aria-label="참가자 영역"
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
      </div>
      <span className="sr-only" role="status">
        {notice}
      </span>
    </div>
  );
}
