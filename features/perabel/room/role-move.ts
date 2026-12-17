import { gomokuSeats, roomMembers, type GameRoom } from "@/features/perabel/shared/types";

export type RoomRole = "player" | "spectator";
type Move = {
  roomCode: string;
  playerId: string;
  role: RoomRole;
  seat?: 1 | 2;
  acknowledged: boolean;
};
type Snapshot = { move: Move | null; notice: string };
const initial: Snapshot = { move: null, notice: "" };
const hasRole = (room: GameRoom, id: string, role: RoomRole) =>
  (role === "player" ? room.players : (room.spectatorIds ?? [])).includes(id);

const reached = (room: GameRoom, move: Move) =>
  move.seat
    ? gomokuSeats(room)[move.seat - 1] === move.playerId
    : hasRole(room, move.playerId, move.role);

// Overlay only the moving member, so concurrent room updates remain visible.
export function projectRoleMove(room: GameRoom, move: Move | null): GameRoom {
  if (
    !move ||
    move.roomCode !== room.roomCode ||
    room.status !== "watting" ||
    !roomMembers(room).includes(move.playerId) ||
    reached(room, move)
  )
    return room;
  if (move.seat && room.gameType !== "gomoku") return room;
  if (move.seat && room.players.includes(move.playerId)) {
    const seats = [...gomokuSeats(room)] as [string | null, string | null],
      from = seats.indexOf(move.playerId),
      to = move.seat - 1;
    [seats[from], seats[to]] = [seats[to], seats[from]];
    return {
      ...room,
      gomokuSeats: seats,
      players: seats.filter((id): id is string => id !== null),
    };
  }
  // A competing join may arrive before this request is rejected.
  if (move.role === "player" && room.gameType === "gomoku" &&
      (room.players.length >= 2 || (move.seat && gomokuSeats(room)[move.seat - 1]))) return room;
  const players = room.players.filter((id) => id !== move.playerId);
  const spectators = (room.spectatorIds ?? []).filter(
    (id) => id !== move.playerId,
  );
  (move.role === "player" ? players : spectators).push(move.playerId);
  if (room.gameType === "gomoku") {
    const seats = gomokuSeats(room).map((id) =>
      id && players.includes(id) ? id : null,
    ) as [string | null, string | null];
    if (move.seat && !seats[move.seat - 1]) seats[move.seat - 1] = move.playerId;
    for (const id of players)
      if (!seats.includes(id)) seats[seats.indexOf(null)] = id;
    return {
      ...room,
      players: seats.filter((id): id is string => id !== null),
      spectatorIds: spectators,
      gomokuSeats: seats,
    };
  }
  return { ...room, players, spectatorIds: spectators };
}

export function createRoleMoveController(confirmationTimeout = 6000) {
  let snapshot = initial;
  let latestRoom: GameRoom | null = null;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const update = (next: Snapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const finish = (notice: string) => {
    clearTimeout(timeout);
    update({ move: null, notice });
  };
  const success = (move: Move) =>
    finish(
      move.seat
        ? `${move.seat}번 ${move.seat === 1 ? "흑" : "백"} 자리로 이동`
        : move.role === "player"
          ? "참가자로 이동"
          : "관전으로 이동",
    );
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initial,
    sync(room: GameRoom, connected: boolean) {
      latestRoom = room;
      const move = snapshot.move;
      if (!move) return;
      if (
        !connected ||
        room.roomCode !== move.roomCode ||
        room.status !== "watting" ||
        !roomMembers(room).includes(move.playerId)
      ) {
        finish(connected ? "" : "연결이 끊어져 이동을 확정하지 못했습니다.");
      } else if (move.acknowledged && reached(room, move)) success(move);
    },
    move(
      room: GameRoom,
      playerId: string,
      role: RoomRole,
      send: () => Promise<unknown>,
      seat?: 1 | 2,
    ) {
      if (
        snapshot.move ||
        room.status !== "watting" ||
        !roomMembers(room).includes(playerId) ||
        (seat
          ? room.gameType !== "gomoku" ||
            role !== "player" ||
            (!room.players.includes(playerId) && !!gomokuSeats(room)[seat - 1]) ||
            gomokuSeats(room)[seat - 1] === playerId
          : hasRole(room, playerId, role))
      )
        return false;
      latestRoom = room;
      const move: Move = {
        roomCode: room.roomCode,
        playerId,
        role,
        seat,
        acknowledged: false,
      };
      update({ move, notice: "" });
      // Publish the destination before starting the authoritative request.
      void (async () => {
        try {
          await send();
          if (snapshot.move !== move) return;
          if (latestRoom && reached(latestRoom, move)) success(move);
          else {
            const acknowledged = { ...move, acknowledged: true };
            update({ move: acknowledged, notice: "" });
            if (snapshot.move !== acknowledged) return;
            timeout = setTimeout(() => {
              if (snapshot.move === acknowledged)
                finish("서버에서 이동 상태를 확인하지 못했습니다.");
            }, confirmationTimeout);
          }
        } catch (cause) {
          if (snapshot.move !== move) return;
          if (latestRoom && reached(latestRoom, move)) success(move);
          else
            finish(
              cause instanceof Error ? cause.message : "이동하지 못했습니다.",
            );
        }
      })();
      return true;
    },
    cancel() {
      clearTimeout(timeout);
      if (snapshot.move) update({ move: null, notice: "" });
    },
  };
}
