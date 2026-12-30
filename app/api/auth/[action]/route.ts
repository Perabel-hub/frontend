import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { safeDestination } from "@/features/auth/redirect";
import { allowLogin } from "@/features/auth/login-limit";

const refreshCookie = "perabel-session";
const flowCookie = "perabel-oauth";
const signedOut = { authenticated: false, userId: null };
const cookieOptions = (request: Request) => ({ httpOnly: true, secure: process.env.NODE_ENV === "production" && !localOrigin(request)?.startsWith("http:"), sameSite: "lax" as const, path: "/" });
const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
function json(body: unknown, status = 200) { return NextResponse.json(body, { status, headers }); }
function redirect(request: Request, path: string) {
  // Relative Location keeps the browser's public origin behind a reverse proxy.
  // request.url can contain the standalone server's internal bind address.
  if (path.startsWith("/") && !path.startsWith("//")) {
    return new NextResponse(null, { status: 303, headers: { ...headers, Location: path } });
  }
  return NextResponse.redirect(new URL(path, request.url), { status: 303, headers });
}
// Only explicit loopback hosts override deployment settings. Forwarded hosts are not trusted.
function localOrigin(request: Request): string | undefined {
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  if (!/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host)) return;
  try { return new URL(`${url.protocol}//${host}`).origin; } catch { return; }
}
function localRedirectUri(request: Request) {
  const origin = localOrigin(request);
  return origin ? `${origin}/api/auth/callback` : undefined;
}
async function backend(action: string, body: unknown) {
  return fetch(`${(process.env.AUTH_API_URL || (process.env.NODE_ENV === "production" ? "https://api.perabel.net" : "http://localhost:3001")).replace(/\/$/, "")}/auth/${action}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    cache: "no-store", signal: AbortSignal.timeout(15_000),
  });
}

export async function GET(request: Request, context: RouteContext<"/api/auth/[action]">) {
  const { action } = await context.params;
  const jar = await cookies();
  const url = new URL(request.url);
  if (action === "google") {
    const next = safeDestination(url.searchParams.get("next"));
    if (!allowLogin(request.headers)) return redirect(request, `/login?error=limited&next=${encodeURIComponent(next)}`);
    try {
      const redirectUri = localRedirectUri(request);
      const response = await backend("google/start", redirectUri ? { redirectUri } : {});
      if (!response.ok) throw new Error();
      const flow = await response.json();
      if (typeof flow.state !== "string" || typeof flow.verifier !== "string" || typeof flow.url !== "string") throw new Error();
      const target = new URL(flow.url);
      if (target.origin !== "https://accounts.google.com") throw new Error();
      if (redirectUri && target.searchParams.get("redirect_uri") !== redirectUri) throw new Error("Local callback was not accepted");
      jar.set(flowCookie, JSON.stringify({ state: flow.state, verifier: flow.verifier, next, ...(redirectUri ? { redirectUri } : {}) }), { ...cookieOptions(request), maxAge: 600 });
      return redirect(request, flow.url);
    } catch { return redirect(request, `/login?error=unavailable&next=${encodeURIComponent(next)}`); }
  }
  if (action === "callback") {
    let flow: { state?: string; verifier?: string; next?: string; redirectUri?: string } = {};
    try {
      const value: unknown = JSON.parse(jar.get(flowCookie)?.value || "{}");
      if (value && typeof value === "object" && !Array.isArray(value)) {
        const parsed = value as Record<string, unknown>;
        if (typeof parsed.state === "string" && /^[A-Za-z0-9_-]{43}$/.test(parsed.state) &&
            typeof parsed.verifier === "string" && /^[A-Za-z0-9_-]{43}$/.test(parsed.verifier)) {
          flow = { state: parsed.state, verifier: parsed.verifier, next: typeof parsed.next === "string" ? parsed.next : undefined, redirectUri: typeof parsed.redirectUri === "string" ? parsed.redirectUri : undefined };
        }
      }
    } catch {}
    jar.delete(flowCookie);
    const next = safeDestination(flow.next);
    const fail = () => redirect(request, `/login?error=google&next=${encodeURIComponent(next)}`);
    const state = url.searchParams.get("state") || "";
    if (!flow.state || !flow.verifier || !state || Buffer.byteLength(state) !== Buffer.byteLength(flow.state) ||
        !timingSafeEqual(Buffer.from(state), Buffer.from(flow.state)) || url.searchParams.has("error") || !url.searchParams.get("code")) return fail();
    if (flow.redirectUri !== localRedirectUri(request)) return fail();
    if (!allowLogin(request.headers)) return redirect(request, `/login?error=limited&next=${encodeURIComponent(next)}`);
    try {
      const response = await backend("google", { code: url.searchParams.get("code"), verifier: flow.verifier, ...(flow.redirectUri ? { redirectUri: flow.redirectUri } : {}) });
      if (!response.ok) return fail();
      const session = await response.json();
      if (typeof session.refreshToken !== "string" || !session.refreshToken || session.refreshToken.length > 4096) return fail();
      jar.set(refreshCookie, session.refreshToken, { ...cookieOptions(request), maxAge: 604800 });
      jar.delete("moa-refresh-token"); jar.delete("moa-user-id");
      return redirect(request, next);
    } catch { return fail(); }
  }
  if (action !== "session") return json({ message: "지원하지 않는 요청입니다." }, 404);
  const refreshToken = jar.get(refreshCookie)?.value;
  if (!refreshToken) return json(signedOut);
  try {
    const response = await backend("session", { refreshToken });
    if (response.status === 401) { jar.delete(refreshCookie); return json(signedOut); }
    if (!response.ok) throw new Error();
    const session = await response.json();
    if (!session.authenticated || typeof session.userId !== "string") throw new Error();
    return json({ authenticated: true, userId: session.userId, isAdmin: session.isAdmin === true, ...(session.testBots === true ? { testBots: true } : {}), ...(typeof session.nickname === "string" ? { nickname: session.nickname } : {}), ...(typeof session.bio === "string" ? { bio: session.bio } : {}), ...(typeof session.photo === "string" ? { photo: session.photo } : {}) });
  } catch { return json({ message: "로그인 상태를 확인하지 못했습니다." }, 503); }
}

export async function POST(request: Request, context: RouteContext<"/api/auth/[action]">) {
  const { action } = await context.params;
  if (!["logout", "token", "profile", "block-controls"].includes(action)) return json({ message: "지원하지 않는 요청입니다." }, 404);
  // Every browser mutation must originate from this app, including token issuance.
  const expectedOrigin = localOrigin(request) || new URL(process.env.APP_ORIGIN || request.url).origin;
  if (request.headers.get("origin") !== expectedOrigin || request.headers.get("sec-fetch-site") === "cross-site")
    return json({ message: "허용되지 않은 요청입니다." }, 403);
  const jar = await cookies();
  const refreshToken = jar.get(refreshCookie)?.value;
  if (!refreshToken) return action === "logout" ? json(signedOut) : json({ message: "로그인이 필요합니다." }, 401);
  try {
    if (action === "block-controls") {
      const input = await request.json().catch(() => null);
      if (typeof input?.userId !== "string") return json({}, 400);
      const response = await backend(action, { refreshToken, userId: input.userId, controls: input.controls });
      if (!response.ok) return json({}, response.status);
      const { controls } = await response.json();
      return json({ controls });
    }
    let nickname: string | undefined;
    let bio: string | undefined;
    let photo: string | undefined;
    if (action === "profile") {
      let input: unknown;
      try { input = await request.json(); } catch { return json({ message: "닉네임을 확인해 주세요." }, 400); }
      if (!input || typeof input !== "object" || !("nickname" in input) || typeof input.nickname !== "string")
        return json({ message: "닉네임을 확인해 주세요." }, 400);
      if ("bio" in input) {
        if (typeof input.bio !== "string" || input.bio.length > 60 || /[\u0000-\u001f\u007f\u2028\u2029]/u.test(input.bio))
          return json({ message: "한 줄 소개는 60자 이내로 입력해 주세요." }, 400);
        bio = input.bio.trim();
      }
      if ("photo" in input) {
        if (typeof input.photo !== "string" || input.photo.length > 80000 || (input.photo !== "" && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(input.photo)))
          return json({ message: "프로필 사진 형식을 확인해 주세요." }, 400);
        photo = input.photo;
      }
      nickname = input.nickname.trim().normalize("NFC");
      if (!nickname || nickname.length > 16 || /[\u0000-\u001f\u007f]/u.test(nickname))
        return json({ message: "닉네임은 제어 문자를 제외한 1~16자로 입력해 주세요." }, 400);
    }
    const response = await backend(action === "token" ? "accessToken" : action, { refreshToken, ...(nickname !== undefined ? { nickname } : {}), ...(bio !== undefined ? { bio } : {}), ...(photo !== undefined ? { photo } : {}) });
    if (response.status === 401 || (action === "logout" && response.ok)) {
      jar.delete(refreshCookie);
      jar.delete("moa-refresh-token"); jar.delete("moa-user-id");
      return action === "logout" ? json(signedOut) : json({ message: "다시 로그인해 주세요." }, 401);
    }
    if (action === "profile" && [400, 409, 503].includes(response.status)) {
      const error = await response.json();
      return json({ message: typeof error.message === "string" ? error.message : "프로필을 저장하지 못했어요." }, response.status);
    }
    if (!response.ok) throw new Error();
    if (action === "profile") {
      const profile = await response.json();
      if (typeof profile.userId !== "string" || !profile.userId || typeof profile.nickname !== "string" || !profile.nickname.trim() || profile.nickname.length > 16) throw new Error();
      return json({ userId: profile.userId, nickname: profile.nickname, ...(typeof profile.bio === "string" ? { bio: profile.bio } : {}), ...(typeof profile.photo === "string" ? { photo: profile.photo } : {}) });
    }
    const tokens = await response.json();
    if (typeof tokens.accessToken !== "string" || typeof tokens.expiresIn !== "number") throw new Error();
    return json({ accessToken: tokens.accessToken, expiresIn: tokens.expiresIn });
  } catch { return json({ message: "인증 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요." }, 502); }
}
