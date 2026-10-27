import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const refreshCookie = "moa-refresh-token";
const userCookie = "moa-user-id";
const signedOut = { authenticated: false, userId: null };
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export async function GET(_request: Request, context: RouteContext<"/api/auth/[action]">) {
  if ((await context.params).action !== "session") {
    return json({ message: "지원하지 않는 요청입니다." }, 404);
  }
  const jar = await cookies();
  return json(jar.get(refreshCookie)?.value ? { authenticated: true, userId: jar.get(userCookie)?.value || null } : signedOut);
}

export async function POST(request: Request, context: RouteContext<"/api/auth/[action]">) {
  const { action } = await context.params;
  if (!["login", "signup", "logout"].includes(action)) {
    return json({ message: "지원하지 않는 요청입니다." }, 404);
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return json({ message: "허용되지 않은 요청입니다." }, 403);
  }

  const jar = await cookies();
  let payload: Record<string, string>;
  if (action === "logout") {
    const refreshToken = jar.get(refreshCookie)?.value;
    if (!refreshToken) {
      jar.delete(refreshCookie);
      jar.delete(userCookie);
      return json(signedOut);
    }
    payload = { refreshToken };
  } else {
    const body = object(await request.json().catch(() => null));
    if (typeof body.id !== "string" || !body.id.trim() || typeof body.password !== "string" || !body.password) {
      return json({ message: "아이디와 비밀번호를 입력해 주세요." }, 400);
    }
    payload = { id: body.id.trim(), password: body.password };
  }

  let response: Response;
  try {
    const baseUrl = (process.env.AUTH_API_URL || "https://api.perabel.xyz").replace(/\/$/, "");
    response = await fetch(`${baseUrl}/auth/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return json({ message: "인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요." }, 502);
  }

  const body = object(await response.json().catch(() => null));
  // An already expired/revoked refresh token also completes local logout.
  if (action === "logout" && (response.ok || response.status === 401)) {
    jar.delete(refreshCookie);
    jar.delete(userCookie);
    return json(signedOut);
  }
  if (!response.ok) {
    const message = typeof body.message === "string" ? body.message : Array.isArray(body.message) ? body.message.filter((item) => typeof item === "string").join(" ") : null;
    return json({ message: message || (response.status === 401 ? "아이디 또는 비밀번호를 확인해 주세요." : "요청을 처리하지 못했습니다. 다시 시도해 주세요.") }, response.status);
  }

  // Signup always requires a separate login, even when the API returns tokens.
  if (action === "signup") return json(signedOut);

  // Support both a direct token response and a { data: ... } envelope.
  const tokens = typeof body.refreshToken === "string" ? body : object(body.data);
  const refreshToken = tokens.refreshToken;
  if (typeof refreshToken !== "string" || !refreshToken.trim()) {
    return json({ message: "로그인 응답에 refresh 토큰이 없습니다. 다시 시도해 주세요." }, 502);
  }
  jar.set(refreshCookie, refreshToken, cookieOptions);
  jar.set(userCookie, payload.id, cookieOptions);
  return json({ authenticated: true, userId: payload.id });
}
