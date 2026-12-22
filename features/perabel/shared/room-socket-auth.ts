import { io } from "socket.io-client";

export const gameServerUrl =
  process.env.NEXT_PUBLIC_PERABEL_SERVER_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://game.perabel.net"
    : "http://localhost:3001");

// Access tokens live only in memory; the long-lived session stays in an HttpOnly cookie.
export function createAuthenticatedSocket(isAuthenticated: () => boolean) {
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
