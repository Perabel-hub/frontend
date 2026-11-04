import { io, type Socket } from "socket.io-client";
import {
  isStroke,
  isRoomMessage,
  roomMembers,
  type Stroke,
  isGameRoom,
  isRoomList,
  normalizeRoomCode,
  validateRoomInput,
  type ConnectionStatus,
  type CreateRoomInput,
  type GameRoom,
} from "./types";

export const gameServerUrl =
  process.env.NEXT_PUBLIC_PERABEL_SERVER_URL || (process.env.NODE_ENV === "production" ? "https://game.perabel.xyz" : "http://localhost:3002");
type Snapshot = {
  rooms: GameRoom[];
  room: GameRoom | null;
  viewerId: string;
  status: ConnectionStatus;
  loading: boolean;
  pending: boolean;
  error: string;
};

// Access tokens live only in memory; the long-lived session stays in an HttpOnly cookie.
function createAuthenticatedSocket() {
  let renewal: ReturnType<typeof setTimeout> | undefined;
  const expired = () => window.dispatchEvent(new Event("perabel:unauthorized"));
  async function token(): Promise<string> {
    const response = await fetch("/api/auth/token", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      cache: "no-store", signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 401) expired();
    if (!response.ok) throw new Error("인증 서버에 연결하지 못했습니다.");
    const body = await response.json();
    if (typeof body.accessToken !== "string") throw new Error("인증 응답을 확인해 주세요.");
    return body.accessToken;
  }
  const socket = io(gameServerUrl, {
    autoConnect: false, reconnectionAttempts: 5, timeout: 20_000,
    auth: (done) => { void token().then((value) => done({ token: value })).catch(() => done({ token: "" })); },
  });
  function scheduleRenewal(delay = 600_000) {
    clearTimeout(renewal);
    renewal = setTimeout(() => {
      if (!socket.connected) return;
      void token().then(async (value) => {
        if (!socket.connected) return;
        const reply = await socket.timeout(10_000).emitWithAck("auth:refresh", { token: value });
        if (!reply?.success) throw new Error("Authentication failed");
        scheduleRenewal();
      }).catch(() => { if (socket.connected) scheduleRenewal(30_000); });
    }, delay);
  }
  socket.on("connect", () => scheduleRenewal());
  socket.on("disconnect", () => clearTimeout(renewal));
  socket.on("auth:expired", () => { clearTimeout(renewal); socket.disconnect(); expired(); });
  socket.on("connect_error", (error) => { if (error.message === "UNAUTHORIZED") expired(); });
  return socket;
}

export function createGameClient(socket: Socket = createAuthenticatedSocket()) {
  let snapshot: Snapshot = {
    rooms: [],
    room: null,
    viewerId: "",
    status: "connecting",
    loading: true,
    pending: false,
    error: "",
  };
  const initialSnapshot = snapshot;
  const listeners = new Set<() => void>();
  let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
  let started = false;
  let active = false;
  let listVersion = 0;
  let connectionVersion = 0;
  let drawTimer: ReturnType<typeof setTimeout> | undefined;
  let drawQueue: {
    turnId: string;
    canvasVersion: number;
    stroke: Stroke;
    resolve: (ok: boolean) => void;
  }[] = [];
  async function flushDraws() {
    drawTimer = undefined;
    const items = drawQueue;
    drawQueue = [];
    if (!items.length) return;
    const first = items[0];
    const batch = items.filter(
      (item) =>
        item.turnId === first.turnId &&
        item.canvasVersion === first.canvasVersion,
    );
    items
      .filter((item) => !batch.includes(item))
      .forEach((item) => item.resolve(false));
    try {
      const response = await request("game:draw-batch", {
        turnId: first.turnId,
        canvasVersion: first.canvasVersion,
        strokes: batch.map((item) => item.stroke),
      });
      if (
        !response ||
        typeof response !== "object" ||
        !("success" in response) ||
        response.success !== true
      )
        throw new Error("그림 전송 응답을 확인해 주세요.");
      batch.forEach((item) => item.resolve(true));
    } catch (cause) {
      batch.forEach((item) => item.resolve(false));
      update({
        error:
          cause instanceof Error ? cause.message : "그림 전송에 실패했어요.",
      });
    }
  }
  let desiredRoomCode: string | null = null;

  function update(next: Partial<Snapshot>) {
    snapshot = { ...snapshot, ...next };
    listeners.forEach((listener) => listener());
  }

  async function request(event: string, payload?: unknown): Promise<unknown> {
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

  async function refresh() {
    const version = listVersion;
    update({ loading: true, error: "" });
    try {
      const response = await request("room:list");
      if (!isRoomList(response)) {
        throw new Error("방 목록 응답 형식을 확인해 주세요.");
      }

      if (version === listVersion) {
        update({ rooms: response });
      }
    } catch (cause) {
      update({
        error:
          cause instanceof Error
            ? cause.message
            : "방 목록을 불러오지 못했습니다.",
      });
    } finally {
      update({ loading: false });
    }
  }

  async function mutate<T>(action: () => Promise<T>): Promise<T> {
    if (snapshot.pending) {
      throw new Error("이전 요청이 처리 중입니다.");
    }
    update({ pending: true, error: "" });

    try {
      return await action();
    } catch (cause) {
      update({
        error:
          cause instanceof Error
            ? cause.message
            : "요청을 처리하지 못했습니다.",
      });
      throw cause;
    } finally {
      update({ pending: false });
    }
  }

  async function join(value: string) {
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

      const room = readRoom(await request("room:join", { roomCode }));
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
    update({
      status: "connected",
      viewerId: socket.id ?? "",
      room: null,
      error: "",
    });

    void refresh();
    if (desiredRoomCode) {
      void join(desiredRoomCode).catch(() => {});
    }
  });

  socket.on("disconnect", () => {
    connectionVersion++;
    clearTimeout(drawTimer);
    drawTimer = undefined;
    drawQueue.forEach((item) => item.resolve(false));
    drawQueue = [];
    update({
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
    const message = event.message;
    if (room.chat?.some((m) => m.id === message.id)) return;
    update({
      room: {
        ...room,
        chat: [...(room.chat ?? []), event.message].slice(-100),
      },
    });
  });
  socket.on("room:state", (value: unknown) => {
    if (!value || typeof value !== "object") return;
    const partial = value as GameRoom;
    const current = snapshot.room;
    if (!current || partial.roomCode !== current.roomCode || !partial.game)
      return;
    const old = current.game;
    const strokes =
      old &&
      old.turnId === partial.game.turnId &&
      old.canvasVersion === partial.game.canvasVersion
        ? old.strokes
        : [];
    const room = { ...partial, game: { ...partial.game, strokes } };
    if (isGameRoom(room) && roomMembers(room).includes(socket.id ?? ""))
      update({ room });
  });
  socket.on("game:strokes", (value: unknown) => {
    if (!value || typeof value !== "object") return;
    const event = value as {
      roomCode: string;
      turnId: string;
      canvasVersion: number;
      strokes: Stroke[];
    };
    const room = snapshot.room,
      game = room?.game;
    if (
      !room ||
      !game ||
      room.roomCode !== event.roomCode ||
      game.turnId !== event.turnId ||
      game.canvasVersion !== event.canvasVersion ||
      !Array.isArray(event.strokes) ||
      event.strokes.length > 16 ||
      !event.strokes.every(isStroke)
    )
      return;
    update({
      room: {
        ...room,
        game: { ...game, strokes: [...game.strokes, ...event.strokes] },
      },
    });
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
      update({ room });
    }
  });

  socket.on("game:stroke", (value: unknown) => {
    if (!value || typeof value !== "object") return;
    const event = value as {
      roomCode: string;
      turnId: string;
      canvasVersion: number;
      stroke: unknown;
    };
    const room = snapshot.room;
    const game = room?.game;
    if (
      !room ||
      !game ||
      game.phase !== "drawing" ||
      room.roomCode !== event.roomCode ||
      game.turnId !== event.turnId ||
      game.canvasVersion !== event.canvasVersion ||
      !isStroke(event.stroke)
    )
      return;
    update({
      room: {
        ...room,
        game: { ...game, strokes: [...game.strokes, event.stroke] },
      },
    });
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

  return {
    configureRoom: (settings: { name: string; maxPlayers: number }) =>
      gameAction("room:settings", { settings }),
    pokerAction: (id: string, action: "fold" | "call" | "raise") =>
      gameAction("poker:action", { id, action }),
    sendChat: (text: string) => gameAction("room:chat", { text }),
    changeRole: (role: "player" | "spectator", playerId?: string) =>
      gameAction("room:role", { role, ...(playerId ? { playerId } : {}) }),
    transferHost: (playerId: string) => gameAction("room:host", { playerId }),
    kick: (playerId: string) => gameAction("room:kick", { playerId }),
    configureDrawing: (settings: import("./types").DrawingSettings) =>
      gameAction("drawing:settings", { settings }),
    chooseWord: (turnId: string, text: string) =>
      gameAction("drawing:word", { turnId, text }),
    selectGame: (gameType: "drawing" | "gomoku" | "poker") =>
      gameAction("room:game", { gameType }),
    move: (matchId: string, x: number, y: number) =>
      gameAction("gomoku:move", { matchId, x, y }),
    ready: (ready: boolean) => gameAction("room:ready", { ready }),
    startGame: () => gameAction("game:start"),
    stopGame: () => gameAction("game:stop"),
    resetGame: () => gameAction("game:reset"),
    guess: (turnId: string, text: string) =>
      gameAction("game:guess", { turnId, text }),
    clearCanvas: (turnId: string) => gameAction("game:clear", { turnId }),
    draw(
      turnId: string,
      canvasVersion: number,
      stroke: Stroke,
    ): Promise<boolean> {
      if (drawQueue.length >= 16) return Promise.resolve(false);
      return new Promise((resolve) => {
        drawQueue.push({ turnId, canvasVersion, stroke, resolve });
        drawTimer ??= setTimeout(() => void flushDraws(), 40);
      });
    },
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
        if (socket.connected && snapshot.room) {
          socket.timeout(1500).emit("room:leave", () => socket.disconnect());
        } else {
          socket.disconnect();
        }
      }, 0);
    },
    refresh,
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
      return mutate(async () => {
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
    },
    reconnect() {
      socket.connect();
    },
    pageLeave() {
      if (socket.connected && snapshot.room) {
        socket.emit("room:leave");
      }
    },
  };
}

export type GameClient = ReturnType<typeof createGameClient>;
