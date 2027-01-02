import { createAuthenticatedSocket } from "@/features/perabel/shared/room-socket-auth";
import { createRoomChat } from "@/features/perabel/shared/room-socket-chat";
import { createRoomCommands } from "@/features/perabel/shared/room-commands";
import type { Socket } from "socket.io-client";
import {
  roomMembers,
  isGameRoom,
  isRoomList,
  normalizeRoomCode,
  validateRoomInput,
  type ConnectionStatus,
  type CreateRoomInput,
  type GameRoom,
} from "@/features/perabel/shared/types";
import type { OutgoingRoomMessage } from "@/features/perabel/room/room-chat-messages";

export { gameServerUrl } from "@/features/perabel/shared/room-socket-auth";

export type MaintenanceMode = 'unknown' | 'normal' | 'draining' | 'maintenance';
export type GameSnapshot = {
  maintenanceMode: MaintenanceMode;
  maintenanceRedirect: boolean;
  /** The code of a room that the viewer wanted to enter and that no longer exists. */
  goneRoom: string | null;
  rooms: GameRoom[];
  room: GameRoom | null;
  viewerId: string;
  status: ConnectionStatus;
  loading: boolean;
  pending: boolean;
  error: string;
  errorVersion?: number;
  replaced: boolean;
  chatOutbox: OutgoingRoomMessage[];
  guest?: boolean;
};
type Snapshot = GameSnapshot;

class RequestRejected extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
  }
}
/** The server removes a room once its last member has been away for a minute. */
class RoomGone extends Error {
  constructor() {
    super("참가자가 모두 나가서 사라진 방이에요.");
  }
}
const RETRY_DELAY = 2_000;

export function createGameClient(providedSocket?: Socket, initiallyAuthenticated = true) {
  let authenticated = initiallyAuthenticated;
  const socket = providedSocket ?? createAuthenticatedSocket(() => authenticated);
  let snapshot: Snapshot = {
    maintenanceMode: 'unknown',
    maintenanceRedirect: false,
    goneRoom: null,
    rooms: [],
    room: null,
    viewerId: "",
    status: "connecting",
    loading: true,
    pending: false,
    error: "",
    replaced: false,
    chatOutbox: [],
    guest: !authenticated,
  };
  const initialSnapshot = snapshot;
  const listeners = new Set<() => void>();
  let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
  let started = false;
  let active = false;
  let listVersion = 0;
  let connectionVersion = 0;
  let desiredRoomCode: string | null = null;
  /** Lets the viewer back into a private room after a long absence; never leaves this page. */
  let desiredPassword: string | undefined;
  let leaveRequest: Promise<void> | null = null;
  let connectionErrorShown = false;
  const closedRooms = new Set<string>();

  function waitForPendingCommand() {
    if (!snapshot.pending) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      const listener = () => {
        if (snapshot.status !== "connected") {
          listeners.delete(listener);
          reject(new Error("서버에 다시 연결한 뒤 방을 나가 주세요."));
        } else if (!snapshot.pending) {
          listeners.delete(listener);
          resolve();
        }
      };
      listeners.add(listener);
    });
  }

  function update(next: Partial<Snapshot>) {
    if (snapshot.replaced && !("replaced" in next)) return;
    snapshot = { ...snapshot, ...next, ...(next.error ? { errorVersion: (snapshot.errorVersion ?? 0) + 1 } : {}) };
    if ("room" in next) {
      const room = snapshot.room;
      snapshot.chatOutbox = snapshot.chatOutbox.filter((pending) => pending.roomCode === room?.roomCode && !room.chat?.some((message) => message.playerId === pending.playerId && message.clientMessageId === pending.clientMessageId));
    }
    listeners.forEach((listener) => listener());
  }

  // Only a rejected join/create can be redirected. Never replay a timed-out mutation.
  let handoff: (() => void) | undefined;
  function route(owner: string) {
    socket.io.opts.query = { delta: "1", frame: "1", owner };
  }
  async function transfer(owner: string) {
    if (handoff || snapshot.room || !active) throw new Error("진행 중인 방을 먼저 확인해 주세요.");
    route(owner);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        handoff = undefined;
        update({ pending: false });
        reject(new Error("담당 서버에 다시 연결해 주세요."));
      }, 15000);
      handoff = () => { clearTimeout(timer); resolve(); };
      socket.disconnect();
      socket.connect();
    });
  }

  async function request(event: string, payload?: unknown, routed = false): Promise<unknown> {
    if (!authenticated && event !== 'room:list') throw new Error('로그인이 필요합니다.');
    if (!socket.connected) {
      throw new Error("게임 서버 연결을 기다려 주세요.");
    }
    const version = connectionVersion;
    try {
      const response: unknown =
        payload === undefined
          ? await socket.timeout(10_000).emitWithAck(event)
          : await socket.timeout(10_000).emitWithAck(event, payload);

      if (version !== connectionVersion || !active) {
        throw new Error("연결이 변경되었습니다. 최신 상태를 확인해 주세요.");
      }

      if (
        response &&
        typeof response === "object" &&
        "success" in response &&
        response.success === false
      ) {
        if (!routed && (event === "room:join" || event === "room:create") &&
            "owner" in response && typeof response.owner === "string" && /^[abc]$/.test(response.owner)) {
          await transfer(response.owner);
          try {
            return await request(event, payload, true);
          } finally {
            update({ pending: false });
          }
        }
        if (event === "room:join" && "message" in response && response.message === "Room not found") throw new RoomGone();
        throw new RequestRejected(
          "message" in response && typeof response.message === "string"
            ? response.message
            : "요청이 거절되었습니다.",
          "retryable" in response && response.retryable === true,
        );
      }

      return response;
    } catch (cause) {
      if (!socket.connected) {
        throw new Error("서버 연결이 끊어졌습니다. 다시 연결해 주세요.");
      }

      if (cause instanceof Error && cause.message.includes("timed out")) {
        throw new RequestRejected(
          "서버 응답이 지연되고 있습니다. 중복 요청 전에 방 목록에서 처리 결과를 확인해 주세요.",
          // A room on screen is kept until the server answers.
          !!snapshot.room,
        );
      }

      throw cause instanceof Error
        ? cause
        : new Error("서버 응답을 확인할 수 없습니다.");
    }
  }

  /** Repeat a request the server could not process yet, for as long as this connection lasts. */
  async function requestWhenAvailable(event: string, payload?: unknown): Promise<unknown> {
    const version = connectionVersion;
    for (;;) {
      try {
        return await request(event, payload);
      } catch (cause) {
        if (!(cause instanceof RequestRejected) || !cause.retryable) throw cause;
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
        if (!active || version !== connectionVersion) throw cause;
      }
    }
  }

  /** Socket.IO does not retry by itself after the server closes or refuses a connection. */
  function scheduleReconnect() {
    const version = connectionVersion;
    setTimeout(() => {
      if (active && version === connectionVersion && !socket.connected) socket.connect();
    }, RETRY_DELAY);
  }

  function readRoom(response: unknown): GameRoom {
    if (
      !response ||
      typeof response !== "object" ||
      !("success" in response) ||
      response.success !== true ||
      !("room" in response) ||
      !isGameRoom(response.room) ||
      snapshot.maintenanceMode === 'maintenance' ||
      closedRooms.has(response.room.roomCode) ||
      !roomMembers(response.room).includes(socket.id ?? "")
    ) {
      throw new Error("게임방 응답 형식을 확인해 주세요.");
    }
    return response.room;
  }

  // Lobby navigation can reuse an already connected socket, so connect may not fire.
  let lobbyRecovery: Promise<void> | undefined;
  function recoverLobbyRoom() {
    if (!authenticated || snapshot.status !== "connected" || snapshot.room || snapshot.pending || leaveRequest) return;
    if (lobbyRecovery) return lobbyRecovery;
    const version = connectionVersion;
    lobbyRecovery = request("room:recover").then(response => {
      if (version !== connectionVersion || snapshot.room || snapshot.pending || leaveRequest) return;
      if (!response || typeof response !== "object" || !("room" in response) || !response.room) return;
      const room = readRoom(response);
      desiredRoomCode = room.roomCode;
      update({ room, viewerId: socket.id ?? "" });
    }).catch(() => {
      // A failed lookup must not prevent browsing the lobby.
    }).finally(() => { lobbyRecovery = undefined; });
    return lobbyRecovery;
  }

  async function refresh() {
    const version = ++listVersion;
    const connection = connectionVersion;
    const current = () => version === listVersion && connection === connectionVersion;
    update({ loading: true, error: "" });
    try {
      const response = await request("room:list");
      if (!isRoomList(response)) {
        throw new Error("방 목록 응답 형식을 확인해 주세요.");
      }

      if (current()) {
        update({ rooms: response });
      }
    } catch (cause) {
      if (!current()) return;
      update({
        error:
          cause instanceof Error
            ? cause.message
            : "방 목록을 불러오지 못했습니다.",
      });
    } finally {
      if (current()) update({ loading: false });
    }
  }

  async function mutate<T>(action: () => Promise<T>): Promise<T> {
    if (snapshot.pending) {
      throw new Error("이전 요청이 처리 중입니다.");
    }
    const connection = connectionVersion;
    update({ pending: true, error: "" });

    try {
      return await action();
    } catch (cause) {
      if (connection !== connectionVersion) throw cause;
      update({
        error:
          cause instanceof Error
            ? cause.message
            : "요청을 처리하지 못했습니다.",
      });
      throw cause;
    } finally {
      if (connection === connectionVersion) update({ pending: false });
    }
  }

  async function join(value: string, password?: string) {
    return mutate(async () => {
      const roomCode = normalizeRoomCode(value);
      if (
        snapshot.room?.roomCode === roomCode &&
        roomMembers(snapshot.room).includes(socket.id ?? "")
      ) {
        return snapshot.room;
      }

      if (snapshot.room) {
        throw new Error("현재 방에서 나간 뒤 다른 방에 입장해 주세요.");
      }

      const room = readRoom(
        await request("room:join", {
          roomCode,
          ...(password !== undefined ? { password } : {}),
        }).catch((cause) => {
          if (cause instanceof RoomGone) update({ goneRoom: roomCode });
          throw cause;
        }),
      );
      if (room.roomCode !== roomCode) {
        throw new Error("입장한 방 정보를 확인해 주세요.");
      }

      desiredRoomCode = room.roomCode;
      desiredPassword = password;
      update({ room });
      return room;
    });
  }

  socket.on("connect", () => {
    connectionVersion++;
    connectionErrorShown = false;
    if (handoff && authenticated && active) {
      const ready = handoff;
      handoff = undefined;
      update({ status: "connected", viewerId: socket.id ?? "", pending: true });
      ready();
      void refresh();
      return;
    }
    const version = connectionVersion;
    if (!authenticated) {
      update({ status: 'connected', room: null, viewerId: '', pending: false, error: '' });
      void refresh();
      return;
    }
    // Keep the last board and its identity together until recovery is confirmed.
    // Clearing either here unmounts the game or briefly turns a player into a spectator.
    update({
      status: snapshot.room ? "reconnecting" : "connecting",
      error: "",
      pending: false,
    });
    void (async () => {
      let recovered: GameRoom | null = null;
      let recoveryError = "";
      let goneRoom: string | null = null;
      try {
        const response = await requestWhenAvailable("room:recover");
        if (
          response &&
          typeof response === "object" &&
          "room" in response &&
          response.room
        )
          recovered = readRoom(response);
      } catch {
        /* Older servers may not support recovery. Normal room entry still validates access. */
      }
      if (!active || version !== connectionVersion) return;
      if (!recovered && desiredRoomCode) {
        const code = desiredRoomCode;
        try {
          recovered = readRoom(await requestWhenAvailable("room:join", { roomCode: code, ...(desiredPassword !== undefined ? { password: desiredPassword } : {}) }));
          if (recovered.roomCode !== code) throw new Error("입장한 방 정보를 확인해 주세요.");
        } catch (cause) {
          recovered = null;
          if (cause instanceof RoomGone) goneRoom = code;
          recoveryError = cause instanceof Error ? cause.message : "방에 다시 입장하지 못했어요.";
        }
      }
      if (!active || version !== connectionVersion) return;
      if (recovered && (closedRooms.has(recovered.roomCode) || snapshot.maintenanceMode === 'maintenance')) recovered = null;
      desiredRoomCode = recovered?.roomCode ?? null;
      update({ status: "connected", room: recovered, viewerId: socket.id ?? "", ...(goneRoom ? { goneRoom } : {}) });
      void refresh();
      if (recoveryError) update({ error: recoveryError });
    })();
  });

  socket.on("auth:replaced", () => {
    desiredRoomCode = null;
    connectionVersion++;
    socket.disconnect();
    update({
      replaced: true,
      room: null,
      rooms: [],
      viewerId: "",
      status: "closed",
      loading: false,
      pending: false,
      error: "",
    });
  });

  socket.on("disconnect", (reason?: string) => {
    connectionVersion++;
    const closedByServer = reason === "io server disconnect";
    update({
      pending: !!handoff,
      status: handoff || socket.active || closedByServer ? "reconnecting" : "closed",
      loading: false,
    });
    if (closedByServer) scheduleReconnect();
  });

  socket.on("connect_error", (cause?: Error) => {
    const owner = /^ROOM_OWNER_([abc])$/.exec(cause?.message ?? "")?.[1];
    if (owner && active) {
      route(owner);
      scheduleReconnect();
      return;
    }
    const rejected = cause?.message === "UNAUTHORIZED";
    // Report an outage once. A preserved room already shows its own reconnecting state.
    const report = !rejected && !snapshot.room && !connectionErrorShown;
    if (report) connectionErrorShown = true;
    update({
      status: rejected ? "closed" : "reconnecting",
      loading: false,
      ...(report ? { error: "게임 서버에 연결하지 못했어요. 연결될 때까지 자동으로 다시 시도할게요." } : {}),
    });
    if (!socket.active && !rejected) scheduleReconnect();
  });

  socket.on("release:lobby", () => {
    if (!active || snapshot.room || snapshot.pending || desiredRoomCode || snapshot.status !== "connected") return;
    route("");
    socket.disconnect();
    socket.connect();
  });

  socket.on("room:delta", (patch: { upsert?: unknown; remove?: unknown }) => {
    if (snapshot.loading || !isRoomList(patch?.upsert) || !Array.isArray(patch.remove) ||
        !patch.remove.every(code => typeof code === "string")) {
      void refresh();
      return;
    }
    const rooms = new Map(snapshot.rooms.map(room => [room.roomCode, room]));
    for (const code of patch.remove) rooms.delete(code);
    for (const room of patch.upsert) rooms.set(room.roomCode, room);
    listVersion++;
    update({ rooms: [...rooms.values()] });
  });

  socket.on("room:list", (rooms: unknown) => {
    if (!isRoomList(rooms)) {
      update({ error: "방 목록 응답 형식을 확인해 주세요." });
      return;
    }
    listVersion++;
    update({ rooms, loading: false });
  });

  socket.on('server:maintenance', (state: { mode?: unknown }) => {
    const mode = state?.mode;
    if (mode !== 'normal' && mode !== 'draining' && mode !== 'maintenance') return;
    if (mode === 'normal') closedRooms.clear();
    if (mode === 'maintenance') {
      desiredRoomCode = null;
      update({ maintenanceMode: mode, maintenanceRedirect: true, room: null, error: '' });
    } else update({ maintenanceMode: mode, ...(mode === 'normal' ? { maintenanceRedirect: false } : {}) });
  });

  socket.on('room:maintenance-closed', (data: { roomCode?: string }) => {
    if (typeof data?.roomCode !== 'string') return;
    closedRooms.add(data.roomCode);
    desiredRoomCode = null;
    update({ room: null, maintenanceRedirect: true, error: '' });
  });

  socket.on("room:idle-closed", (data: { roomCode?: string }) => {
    if (!data?.roomCode || data.roomCode !== snapshot.room?.roomCode) return;
    desiredRoomCode = null;
    update({ room: null, goneRoom: data.roomCode, error: "30분 동안 아무도 입력하지 않아 방이 닫혔어요." });
  });

  socket.on("room:kicked", (data: { roomCode?: string }) => {
    if (data?.roomCode !== snapshot.room?.roomCode) return;
    desiredRoomCode = null;
    update({ room: null, error: "방장에 의해 퇴장했어요." });
  });
  const sendChat = createRoomChat({
    socket,
    snapshot: () => snapshot,
    update,
    request,
    connectionVersion: () => connectionVersion,
    isActive: () => active,
  });

  let frameNumber = 0;
  let resyncing = false;
  async function resyncRoom() {
    if (resyncing || !snapshot.room) return;
    resyncing = true;
    const id = snapshot.room.id;
    try {
      const room = readRoom(await request("room:recover"));
      if (snapshot.room?.id === id && room.id === id) update({ room });
    } catch {
      if (snapshot.room?.id === id) update({ error: "방 정보를 다시 확인하고 있어요." });
    } finally { resyncing = false; }
  }

  socket.on("room:patch", (patch: { id: string; number: number; changed: Partial<GameRoom>; remove: string[] }) => {
    const current = snapshot.room;
    if (!current || current.id !== patch?.id) return;
    if (patch.number !== frameNumber + 1 || !Array.isArray(patch.remove)) {
      void resyncRoom();
      return;
    }
    const next = { ...current, ...patch.changed };
    for (const key of patch.remove) Reflect.deleteProperty(next, key);
    if (next.id !== current.id || !isGameRoom(next) || !roomMembers(next).includes(socket.id ?? "")) {
      void resyncRoom();
      return;
    }
    frameNumber = patch.number;
    update({ room: next, viewerId: socket.id ?? "" });
  });

  socket.on("room:update", (room: unknown, number = 0) => {
    if (!isGameRoom(room)) {
      update({ error: "게임방 응답 형식을 확인해 주세요." });
      return;
    }
    frameNumber = number;
    if (
      room.roomCode === snapshot.room?.roomCode &&
      roomMembers(room).includes(socket.id ?? "")
    ) {
      update({ room, viewerId: socket.id ?? "" });
    }
  });

  async function gameAction(event: string, payload?: unknown) {
    return mutate(async () => {
      const track = /^(gomoku|board|table):/.test(event) && payload && typeof payload === 'object';
      const commandId = track && globalThis.crypto?.randomUUID?.();
      const response = await request(event, commandId ? { ...payload as object, commandId } : payload);
      if (
        !response ||
        typeof response !== "object" ||
        !("success" in response) ||
        response.success !== true
      )
        throw new Error("게임 응답을 확인해 주세요.");
    });
  }

  return {
    setAuthenticated(value: boolean) {
      if (authenticated === value) return;
      authenticated = value;
      desiredRoomCode = null;
      connectionVersion++;
      socket.disconnect();
      update({ guest: !value, room: null, viewerId: '', rooms: [], error: '', pending: false, loading: true, status: 'connecting', replaced: false });
      if (active) socket.connect();
    },
    ...createRoomCommands(gameAction, request),
    sendChat,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initialSnapshot,
    start() {
      clearTimeout(cleanupTimer);
      active = true;
      if (!started) {
        started = true;
        socket.connect();
      }
    },
    stop() {
      // Do not create a second player during React Strict Mode's effect replay.
      cleanupTimer = setTimeout(() => {
        active = false;
        started = false;
        desiredRoomCode = null;
        // Unmounts and reloads preserve membership during the server's grace period.
        // Only the explicit leave action sends room:leave.
        socket.disconnect();
      }, 0);
    },
    refresh,
    recoverLobbyRoom,
    join,
    create(input: CreateRoomInput) {
      return mutate(async () => {
        const settings = validateRoomInput(input);
        if (snapshot.room) {
          throw new Error("현재 방에서 나간 뒤 새 방을 만들어 주세요.");
        }
        const room = readRoom(await request("room:create", settings));
        desiredRoomCode = room.roomCode;
        desiredPassword = settings.password;
        update({ room });
        return room;
      });
    },
    leave() {
      if (leaveRequest) return leaveRequest;
      const roomCode = snapshot.room?.roomCode;
      leaveRequest = (async () => {
        // A logo tap during a move should leave after its acknowledgment, not be ignored.
        await waitForPendingCommand();
        if (!snapshot.room) return;
        if (snapshot.room.roomCode !== roomCode) throw new Error("방 정보가 변경되었습니다. 다시 확인해 주세요.");
        await mutate(async () => {
          const response = await request("room:leave");
          if (
            !response ||
            typeof response !== "object" ||
            !("success" in response) ||
            response.success !== true
          ) {
            throw new Error("방 퇴장 응답을 확인해 주세요.");
          }
          desiredRoomCode = null;
          update({ room: null });
        });
      })().finally(() => { leaveRequest = null; });
      return leaveRequest;
    },
    reconnect() {
      update({
        replaced: false,
        error: "",
        status: "connecting",
        loading: true,
      });
      socket.connect();
    },
    pageResume(event: PageTransitionEvent) {
      if (
        event.persisted &&
        active &&
        snapshot.room &&
        snapshot.status === "closed" &&
        !snapshot.replaced
      )
        socket.connect();
    },
    pageLeave() {
      if (socket.connected && snapshot.room) {
        socket.disconnect();
      }
    },
  };
}

export type GameClient = ReturnType<typeof createGameClient>;
