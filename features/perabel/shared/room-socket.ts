import { io, type Socket } from "socket.io-client";
import {
  isRoomMessage,
  ROOM_CHAT_PENDING_LIMIT,
  roomMembers,
  isGameRoom,
  isRoomList,
  normalizeRoomCode,
  validateRoomInput,
  type ConnectionStatus,
  type CreateRoomInput,
  type GameRoom,
  type MemberProfile,
  type GameType,
  type RoomSettingsInput,
  type RoomMessage,
} from "@/features/perabel/shared/types";
import type { OutgoingRoomMessage } from "@/features/perabel/room/room-chat-messages";

export const gameServerUrl =
  process.env.NEXT_PUBLIC_PERABEL_SERVER_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://game.perabel.net"
    : "http://localhost:3001");
export type GameSnapshot = {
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

// Access tokens live only in memory; the long-lived session stays in an HttpOnly cookie.
function createAuthenticatedSocket(isAuthenticated: () => boolean) {
  let renewal: ReturnType<typeof setTimeout> | undefined;
  const expired = () => window.dispatchEvent(new Event("perabel:unauthorized"));
  async function token(): Promise<string> {
    const response = await fetch("/api/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 401) expired();
    if (!response.ok) throw new Error("인증 서버에 연결하지 못했습니다.");
    const body = await response.json();
    if (typeof body.accessToken !== "string")
      throw new Error("인증 응답을 확인해 주세요.");
    return body.accessToken;
  }
  const socket = io(gameServerUrl, {
    autoConnect: false,
    reconnectionAttempts: 5,
    timeout: 20_000,
    auth: (done) => {
      if (!isAuthenticated()) { done({ guest: true }); return; }
      void token()
        .then((value) => done({ token: value }))
        .catch(() => done({ token: "" }));
    },
  });
  function scheduleRenewal(delay = 600_000) {
    clearTimeout(renewal);
    if (!isAuthenticated()) return;
    renewal = setTimeout(() => {
      if (!socket.connected) return;
      void token()
        .then(async (value) => {
          if (!socket.connected) return;
          const reply = await socket
            .timeout(10_000)
            .emitWithAck("auth:refresh", { token: value });
          if (!reply?.success) throw new Error("Authentication failed");
          scheduleRenewal();
        })
        .catch(() => {
          if (socket.connected) scheduleRenewal(30_000);
        });
    }, delay);
  }
  socket.on("connect", () => scheduleRenewal());
  socket.on("disconnect", () => clearTimeout(renewal));
  socket.on("auth:expired", () => {
    clearTimeout(renewal);
    socket.disconnect();
    expired();
  });
  socket.on("connect_error", (error) => {
    if (error.message === "UNAUTHORIZED") expired();
  });
  return socket;
}

export function createGameClient(providedSocket?: Socket, initiallyAuthenticated = true) {
  let authenticated = initiallyAuthenticated;
  const socket = providedSocket ?? createAuthenticatedSocket(() => authenticated);
  let snapshot: Snapshot = {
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
  let chatReadyAt = 0;
  let chatQueue: Promise<void> = Promise.resolve();
  let chatSequence = 0;
  let activeChatId: string | null = null;
  let leaveRequest: Promise<void> | null = null;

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

  async function request(event: string, payload?: unknown): Promise<unknown> {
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
        throw new Error(
          "message" in response && typeof response.message === "string"
            ? response.message
            : "요청이 거절되었습니다.",
        );
      }

      return response;
    } catch (cause) {
      if (!socket.connected) {
        throw new Error("서버 연결이 끊어졌습니다. 다시 연결해 주세요.");
      }

      if (cause instanceof Error && cause.message.includes("timed out")) {
        throw new Error(
          "서버 응답이 지연되고 있습니다. 중복 요청 전에 방 목록에서 처리 결과를 확인해 주세요.",
        );
      }

      throw cause instanceof Error
        ? cause
        : new Error("서버 응답을 확인할 수 없습니다.");
    }
  }

  function readRoom(response: unknown): GameRoom {
    if (
      !response ||
      typeof response !== "object" ||
      !("success" in response) ||
      response.success !== true ||
      !("room" in response) ||
      !isGameRoom(response.room) ||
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
        }),
      );
      if (room.roomCode !== roomCode) {
        throw new Error("입장한 방 정보를 확인해 주세요.");
      }

      desiredRoomCode = room.roomCode;
      update({ room });
      return room;
    });
  }

  socket.on("connect", () => {
    connectionVersion++;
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
      try {
        const response = await request("room:recover");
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
          recovered = readRoom(await request("room:join", { roomCode: code }));
          if (recovered.roomCode !== code) throw new Error("입장한 방 정보를 확인해 주세요.");
        } catch (cause) {
          recovered = null;
          recoveryError = cause instanceof Error ? cause.message : "방에 다시 입장하지 못했어요.";
        }
      }
      if (!active || version !== connectionVersion) return;
      desiredRoomCode = recovered?.roomCode ?? null;
      update({ status: "connected", room: recovered, viewerId: socket.id ?? "" });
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

  socket.on("disconnect", () => {
    connectionVersion++;
    update({
      pending: false,
      status: socket.active ? "reconnecting" : "closed",
      loading: false,
    });
  });

  socket.on("connect_error", () =>
    update({
      status: socket.active ? "reconnecting" : "closed",
      loading: false,
      error:
        "게임 서버에 연결할 수 없습니다. 서버 주소와 CORS 설정을 확인해 주세요.",
    }),
  );

  socket.io.on("reconnect_failed", () =>
    update({ status: "closed", loading: false }),
  );

  socket.on("room:list", (rooms: unknown) => {
    if (!isRoomList(rooms)) {
      update({ error: "방 목록 응답 형식을 확인해 주세요." });
      return;
    }
    listVersion++;
    update({ rooms, loading: false });
  });

  socket.on("room:kicked", (data: { roomCode?: string }) => {
    if (data?.roomCode !== snapshot.room?.roomCode) return;
    desiredRoomCode = null;
    update({ room: null, error: "방장에 의해 퇴장했어요." });
  });
  function receiveChat(roomCode: string, message: RoomMessage) {
    const room = snapshot.room;
    if (!room || room.roomCode !== roomCode) return;
    const previous = room.chat ?? [];
    const index = previous.findIndex((item) => item.id === message.id || (message.clientMessageId && item.clientMessageId === message.clientMessageId && item.playerId === message.playerId));
    const chat = index < 0 ? [...previous, message].slice(-100) : previous.map((item, i) => i === index ? message : item);
    update({ room: { ...room, chat } });
  }
  socket.on("room:chat", (value: unknown) => {
    if (!value || typeof value !== "object") return;
    const event = value as { roomCode?: string; message?: unknown };
    const room = snapshot.room;
    if (
      !room ||
      event.roomCode !== room.roomCode ||
      !isRoomMessage(event.message)
    )
      return;
    let message = event.message;
    // Older servers broadcast before acknowledging and do not echo client IDs.
    const pending = snapshot.chatOutbox.find((item) => item.clientMessageId === activeChatId && item.playerId === message.playerId && item.text === message.text);
    if (!message.clientMessageId && pending) message = { ...message, clientMessageId: pending.clientMessageId };
    receiveChat(room.roomCode, message);
  });
  socket.on("room:update", (room: unknown) => {
    if (!isGameRoom(room)) {
      update({ error: "게임방 응답 형식을 확인해 주세요." });
      return;
    }
    if (
      room.roomCode === snapshot.room?.roomCode &&
      roomMembers(room).includes(socket.id ?? "")
    ) {
      update({ room, viewerId: socket.id ?? "" });
    }
  });

  async function gameAction(event: string, payload?: unknown) {
    return mutate(async () => {
      const response = await request(event, payload);
      if (
        !response ||
        typeof response !== "object" ||
        !("success" in response) ||
        response.success !== true
      )
        throw new Error("게임 응답을 확인해 주세요.");
    });
  }

  function sendChat(text: string) {
    const code = snapshot.room?.roomCode;
    const version = connectionVersion;
    if (!code) return Promise.reject(new Error("메시지를 보낼 방을 확인해 주세요."));
    if (snapshot.chatOutbox.filter((item) => item.roomCode === code && item.delivery === "sending").length >= ROOM_CHAT_PENDING_LIMIT)
      return Promise.reject(new Error("전송 대기 메시지가 5개예요. 잠시 기다려 주세요."));
    const clientMessageId = globalThis.crypto?.randomUUID?.() ?? `chat-${Date.now().toString(36)}-${++chatSequence}`;
    const message: OutgoingRoomMessage = { id: `local:${clientMessageId}`, clientMessageId, roomCode: code, playerId: snapshot.viewerId, text: text.trim(), sentAt: Date.now(), delivery: "sending" };
    update({ chatOutbox: [...snapshot.chatOutbox, message] });
    const send = async () => {
      for (;;) {
        const delay = chatReadyAt - Date.now();
        if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay));
        if (!active || version !== connectionVersion || snapshot.room?.roomCode !== code || !code)
          throw new Error("연결이 변경되었습니다. 메시지를 다시 확인해 주세요.");
        try {
          activeChatId = clientMessageId;
          const response = await request("room:chat", { text: message.text, clientMessageId });
          if (!response || typeof response !== "object" || !("success" in response) || response.success !== true)
            throw new Error("채팅 응답을 확인해 주세요.");
          chatReadyAt = Date.now() + 750;
          if ("message" in response) {
            if (!isRoomMessage(response.message) || response.message.clientMessageId !== clientMessageId || response.message.playerId !== message.playerId || !("roomCode" in response) || response.roomCode !== code)
              throw new Error("채팅 전송 결과를 확인해 주세요.");
            receiveChat(code, response.message);
          } else if (!snapshot.room?.chat?.some((item) => item.clientMessageId === clientMessageId && item.playerId === message.playerId)) {
            receiveChat(code, { id: message.id, clientMessageId, playerId: message.playerId, text: message.text, sentAt: Date.now() });
          }
          return;
        } catch (cause) {
          // Only retry an explicit rate-limit rejection; delivery is still pending.
          if (cause instanceof Error && /잠시\s*후\s*다시\s*보내\s*주세요/.test(cause.message)) {
            chatReadyAt = Date.now() + 750;
            continue;
          }
          throw cause;
        } finally {
          if (activeChatId === clientMessageId) activeChatId = null;
        }
      }
    };
    const queued = chatQueue.catch(() => {}).then(send).catch((cause: unknown) => {
      if (snapshot.room?.chat?.some((item) => item.clientMessageId === clientMessageId && item.playerId === message.playerId)) return;
      update({ chatOutbox: snapshot.chatOutbox.map((item) => item.clientMessageId === clientMessageId ? { ...item, delivery: "failed", error: cause instanceof Error ? cause.message : "전송에 실패했어요." } : item) });
      throw cause;
    });
    chatQueue = queued;
    return queued;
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
    boardMove: (id: string, moveNumber: number, move: {from?:number;to?:number;pass?:boolean;promotion?:string;action?:string}) =>
      gameAction("board:move", { id, moveNumber, ...move }),
    boardResign: (id: string) => gameAction("board:resign", { id }),
    selectGame: (gameType: GameType) => gameAction("room:game", { gameType }),
    gomokuMove: (id: string, x: number, y: number, moveNumber: number) =>
      gameAction("gomoku:move", { id, x, y, moveNumber }),
    gomokuResign: (id: string) => gameAction("gomoku:resign", { id }),
    gomokuUndo: (
      id: string,
      moveNumber: number,
      action: "request" | "accept" | "reject",
    ) => gameAction("gomoku:undo", { id, moveNumber, action }),
    gomokuDraw: (id: string, moveNumber: number, action: "request" | "accept" | "reject", requestId?: string) =>
      gameAction("gomoku:draw", { id, moveNumber, action, requestId }),
    configureRoom: (settings: RoomSettingsInput) =>
      gameAction("room:settings", { settings }),
    pokerAction: (
      id: string,
      action: "fold" | "call" | "raise",
      amount?: number,
    ) =>
      gameAction("poker:action", {
        id,
        action,
        ...(amount === undefined ? {} : { amount }),
      }),
    updateProfile: (profile: MemberProfile) =>
      request("room:profile", { profile }),
    sendChat,
    changeSeat: (seat: 1 | 2, playerId?: string) =>
      gameAction("room:seat", { seat, ...(playerId ? { playerId } : {}) }),
    changeRole: (role: "player" | "spectator", playerId?: string, seat?: 1 | 2) =>
      gameAction("room:role", { role, ...(seat ? { seat } : {}), ...(playerId ? { playerId } : {}) }),
    transferHost: (playerId: string) => gameAction("room:host", { playerId }),
    kick: (playerId: string) => gameAction("room:kick", { playerId }),
    ready: (ready: boolean) => gameAction("room:ready", { ready }),
    startGame: () => gameAction("game:start"),
    stopGame: () => gameAction("game:stop"),
    resetGame: () => gameAction("game:reset"),
    returnToRoom: () => gameAction("game:return"),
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
