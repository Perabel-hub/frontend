import { io } from "socket.io-client";

export const gameServerUrl =
  process.env.NEXT_PUBLIC_PERABEL_SERVER_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://game.perabel.net"
    : "http://localhost:3001");

class SignedOut extends Error {}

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
    if (response.status === 401) {
      expired();
      throw new SignedOut("다시 로그인해 주세요.");
    }
    if (!response.ok) throw new Error("인증 서버에 연결하지 못했습니다.");
    const body = await response.json();
    if (typeof body.accessToken !== "string")
      throw new Error("인증 응답을 확인해 주세요.");
    return body.accessToken;
  }
  let handshake = 0;
  // An unavailable auth server must not look like a rejected login, so wait for a token
  // instead of connecting without one. A newer connection attempt takes over this one.
  async function authenticate(done: (auth: object) => void) {
    const attempt = ++handshake;
    for (let failures = 0; ; failures++) {
      try {
        const value = await token();
        if (attempt === handshake) done({ token: value });
        return;
      } catch (cause) {
        if (cause instanceof SignedOut) {
          if (attempt === handshake) done({ token: "" });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, Math.min(1_000 * 2 ** failures, 10_000)));
        if (attempt !== handshake || !socket.active || !isAuthenticated()) return;
      }
    }
  }
  // Keep reconnecting: a match resumes as soon as the server is reachable again.
  const socket = io(gameServerUrl, {
    autoConnect: false,
    query: { delta: '1', frame: '1' },
    reconnectionDelayMax: 10_000,
    timeout: 20_000,
    auth: (done) => {
      if (isAuthenticated()) void authenticate(done);
      else done({ guest: true });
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
