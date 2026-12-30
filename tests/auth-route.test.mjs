import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import * as crypto from "node:crypto";
import * as net from "node:net";
import ts from "typescript";
import nextServer from "next/server.js";

// Exercise the route with real Request/Response objects and isolated API/cookie adapters.
const source = ts.transpileModule(
  readFileSync(new URL("../app/api/auth/[action]/route.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

const redirectExports = {};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/auth/redirect.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: redirectExports });

function loadLoginLimit() {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/auth/login-limit.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports, require: name => { if (name === "node:net") return net; throw new Error(name); },
  });
  return exports;
}
const visitor = (peer, cf) => new Headers({ "x-forwarded-for": `198.51.100.1, ${peer}`, ...(cf ? { "cf-connecting-ip": cf } : {}) });

test("login attempts are limited per visitor, not per proxy, and recover after a minute", () => {
  const { allowLogin } = loadLoginLimit();
  const attempts = (headers, now) => Array.from({ length: 25 }, () => allowLogin(headers, now)).filter(Boolean).length;
  assert.equal(attempts(visitor("203.0.113.1"), 0), 20);
  assert.equal(attempts(visitor("203.0.113.2"), 0), 20);
  assert.equal(attempts(visitor("::ffff:203.0.113.1"), 59_999), 0);
  assert.equal(attempts(visitor("203.0.113.1"), 60_000), 20);
  // Visitors behind the same Cloudflare edge are counted separately.
  assert.equal(attempts(visitor("172.68.1.1", "203.0.113.3"), 0), 20);
  assert.equal(attempts(visitor("172.68.1.1", "203.0.113.4"), 0), 20);
  // Outside Cloudflare that header is only a claim by the browser.
  assert.equal(attempts(visitor("203.0.113.5", "203.0.113.6"), 0), 20);
  assert.equal(attempts(visitor("203.0.113.5", "203.0.113.7"), 0), 0);
  // An address shared by every user is never used as the key.
  for (const headers of [new Headers(), visitor("172.18.0.1"), visitor("172.68.1.1")]) assert.equal(attempts(headers, 0), 25);
});

test("a limited login returns to the login page without calling the backend", async () => {
  const h = setup({ requestHeaders: { "x-forwarded-for": "203.0.113.9" }, networkError: true });
  for (let i = 0; i < 20; i++) await h.get("google");
  const limited = await h.get("google", "?next=%2Frooms%2FABC123");
  assert.equal(h.requests.length, 20);
  assert.equal(limited.headers.get("location"), "/login?error=limited&next=%2Frooms%2FABC123");
});

test('login return paths preserve Snowflake room IDs and reject unsafe URLs', () => {
  for (const path of ['/rooms/253000000000000001', '/rooms/253000000000000001/game', '/perabel/253000000000000001']) {
    assert.equal(redirectExports.safeDestination(path), path);
  }
  for (const path of ['//evil.test/rooms/253000000000000001', '/rooms/253000000000000001%2Fadmin', '/rooms/123456789012345678901']) {
    assert.equal(redirectExports.safeDestination(path), redirectExports.defaultDestination);
  }
});

function setup({ status = 200, body = {}, initialCookies = {}, networkError = false, requestBase = "https://app.example.test", appOrigin, requestHeaders = {} } = {}) {
  const values = new Map(Object.entries(initialCookies));
  const writes = [];
  const requests = [];
  const jar = {
    get: (name) => values.has(name) ? { value: values.get(name) } : undefined,
    set: (name, value, options) => { values.set(name, value); writes.push({ name, value, options }); },
    delete: (name) => values.delete(name),
  };
  const exports = {}, loginLimit = loadLoginLimit();
  vm.runInNewContext(source, {
    exports,
    require: (name) => {
      if (name === "node:crypto") return crypto;
      if (name === "@/features/auth/redirect") return redirectExports;
      if (name === "@/features/auth/login-limit") return loginLimit;
      if (name === "next/headers") return { cookies: async () => jar };
      if (name === "next/server") return nextServer;
      throw new Error(`Unexpected route dependency: ${name}`);
    },
    process: { env: { NODE_ENV: "production", AUTH_API_URL: "https://api.example.test/", APP_ORIGIN: appOrigin } },
    URL, Buffer,
    AbortSignal,
    fetch: async (url, options) => {
      requests.push({ url, ...options, body: JSON.parse(options.body) });
      if (networkError) throw new Error("Offline");
      return new Response(status === 204 ? null : JSON.stringify(body), { status });
    },
  });
  return {
    values, writes, requests,
    post: (action, payload = {}, origin = "https://app.example.test") => exports.POST(
      new Request(`${requestBase}/api/auth/${action}`, {
        method: "POST", headers: { ...requestHeaders, origin, "Content-Type": "application/json" }, body: JSON.stringify(payload),
      }),
      { params: Promise.resolve({ action }) },
    ),
    get: (action, query = "") => exports.GET(new Request(`${requestBase}/api/auth/${action}${query}`, { headers: requestHeaders }), { params: Promise.resolve({ action }) }),
    session: () => exports.GET(new Request("https://app.example.test/api/auth/session"), {
      params: Promise.resolve({ action: "session" }),
    }),
  };
}

test("nickname updates use the cookie's authenticated account and return no credentials", async () => {
  const h = setup({ initialCookies: { "perabel-session": "private-refresh" }, body: { userId: "member", nickname: "오목 친구", refreshToken: "never-expose" } });
  const result = await h.post("profile", { nickname: "  오목 친구  ", userId: "injected-user", refreshToken: "injected-token" });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { userId: "member", nickname: "오목 친구" });
  assert.equal(h.requests[0].url, "https://api.example.test/auth/profile");
  assert.deepEqual(h.requests[0].body, { refreshToken: "private-refresh", nickname: "오목 친구" });
  assert.equal(h.writes.length, 0);
});

test("nickname updates reject CSRF, missing sessions and invalid names before contacting the backend", async () => {
  const h = setup({ initialCookies: { "perabel-session": "private-refresh" } });
  assert.equal((await h.post("profile", { nickname: "이름" }, "https://elsewhere.test")).status, 403);
  for (const nickname of ["", "   ", "x".repeat(17), "line\nbreak", {}, null])
    assert.equal((await h.post("profile", { nickname })).status, 400);
  assert.equal(h.requests.length, 0);
  assert.equal((await setup().post("profile", { nickname: "이름" })).status, 401);
});

test("account nicknames are restored by session validation and profile outages remain failures", async () => {
  const h = setup({ initialCookies: { "perabel-session": "private-refresh" }, body: { authenticated: true, userId: "member", nickname: "계정 이름" } });
  assert.deepEqual(await (await h.session()).json(), { authenticated: true, userId: "member", nickname: "계정 이름", isAdmin: false });
  const admin = { authenticated: true, userId: "admin", isAdmin: true };
  for (const [testBots, expected] of [[true, { ...admin, testBots: true }], ["true", admin], [undefined, admin]])
    assert.deepEqual(await (await setup({ initialCookies: { "perabel-session": "private-refresh" }, body: { ...admin, testBots } }).session()).json(), expected);
  const failed = setup({ initialCookies: { "perabel-session": "private-refresh" }, networkError: true });
  assert.equal((await failed.post("profile", { nickname: "새 이름" })).status, 502);
  assert.equal(failed.values.get("perabel-session"), "private-refresh");
});

const refreshToken = `${"h".repeat(50)}.${"p".repeat(100)}.${"s".repeat(43)}`;
const flow = { state: "s".repeat(43), verifier: "v".repeat(43), next: "/rooms/ABC123/game" };

test("Google start stores the flow HttpOnly and allows only Google redirects", async () => {
  const h = setup({ body: { ...flow, url: "https://accounts.google.com/o/oauth2/v2/auth?state=test" } });
  const response = await h.get("google", "?next=/rooms/ABC123/game");
  assert.equal(response.status, 303);
  assert.ok(response.headers.get("location").startsWith("https://accounts.google.com/"));
  assert.equal(h.requests[0].url, "https://api.example.test/auth/google/start");
  const write = h.writes[0];
  assert.equal(write.options.httpOnly, true);
  assert.equal(write.options.secure, true);
  assert.equal(write.options.sameSite, "lax");
  assert.equal(write.options.maxAge, 600);
  assert.equal(JSON.parse(write.value).next, flow.next);
  const bad = setup({ body: { ...flow, url: "https://evil.test/" } });
  assert.match((await bad.get("google")).headers.get("location"), /login\?error=unavailable/);
});

test("callback exchanges only a state-bound code and stores the session without exposing tokens", async () => {
  const h = setup({ body: { refreshToken }, initialCookies: { "perabel-oauth": JSON.stringify(flow) } });
  const response = await h.get("callback", `?state=${flow.state}&code=google-code`);
  assert.equal(response.headers.get("location"), "/rooms/ABC123/game");
  assert.deepEqual(h.requests[0].body, { code: "google-code", verifier: flow.verifier });
  assert.equal(h.values.get("perabel-session"), refreshToken);
  assert.equal(h.values.has("perabel-oauth"), false);
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(h.writes[0].options.maxAge, 604800);
});

test("missing, mismatched and replayed OAuth state never reach the backend", async () => {
  for (const initialCookies of [{}, { "perabel-oauth": "bad json" }, { "perabel-oauth": "null" }, { "perabel-oauth": "[]" }, { "perabel-oauth": JSON.stringify({ state: 123, verifier: true }) }, { "perabel-oauth": JSON.stringify(flow) }]) {
    const h = setup({ initialCookies });
    assert.match((await h.get("callback", "?state=invalid&code=code")).headers.get("location"), /error=google/);
    assert.equal(h.requests.length, 0);
    assert.equal(h.values.has("perabel-session"), false);
    assert.equal(h.values.has("perabel-oauth"), false);
  }
  const h = setup({ body: { refreshToken }, initialCookies: { "perabel-oauth": JSON.stringify(flow) } });
  await h.get("callback", `?state=${flow.state}&code=code`);
  await h.get("callback", `?state=${flow.state}&code=code`);
  assert.equal(h.requests.length, 1);
});

test("failed or malformed code exchange never creates a session", async () => {
  for (const options of [{ status: 401 }, { body: {} }, { networkError: true }]) {
    const h = setup({ ...options, initialCookies: { "perabel-oauth": JSON.stringify(flow) } });
    assert.match((await h.get("callback", `?state=${flow.state}&code=code`)).headers.get("location"), /error=google/);
    assert.equal(h.values.has("perabel-session"), false);
  }
});

test("session status validates with the backend, never trusts mere cookie presence", async () => {
  const h = setup({ body: { authenticated: true, userId: "google:123", accessToken: "private" }, initialCookies: { "perabel-session": refreshToken } });
  assert.deepEqual(await (await h.session()).json(), { authenticated: true, userId: "google:123", isAdmin: false });
  assert.deepEqual(h.requests[0].body, { refreshToken });
  assert.equal(h.requests[0].url, "https://api.example.test/auth/session");
  const invalid = setup({ status: 401, initialCookies: { "perabel-session": "forged" } });
  assert.deepEqual(await (await invalid.session()).json(), { authenticated: false, userId: null });
  assert.equal(invalid.values.size, 0);
  const old = setup({ initialCookies: { "moa-refresh-token": "old" } });
  assert.deepEqual(await (await old.session()).json(), { authenticated: false, userId: null });
});

test("token requests require same-origin POST and never expose the refresh token", async () => {
  const h = setup({ body: { accessToken: "short-lived", expiresIn: 900, refreshToken: "private" }, initialCookies: { "perabel-session": refreshToken } });
  assert.deepEqual(await (await h.post("token")).json(), { accessToken: "short-lived", expiresIn: 900 });
  assert.equal(h.requests[0].url, "https://api.example.test/auth/accessToken");
  assert.equal((await h.post("token", {}, "https://evil.test")).status, 403);
  assert.equal((await h.post("token", {}, "")).status, 403);
  assert.equal(h.requests.length, 1);
  assert.equal((await setup().post("token")).status, 401);
  assert.equal((await h.get("token")).status, 404);
});

test("logout revokes only the cookie session, clears it on success, and permits retry on outage", async () => {
  const h = setup({ initialCookies: { "perabel-session": refreshToken } });
  assert.deepEqual(await (await h.post("logout", { refreshToken: "forged" })).json(), { authenticated: false, userId: null });
  assert.deepEqual(h.requests[0].body, { refreshToken });
  assert.equal(h.values.size, 0);
  const offline = setup({ networkError: true, initialCookies: { "perabel-session": refreshToken } });
  assert.equal((await offline.post("logout")).status, 502);
  assert.equal(offline.values.get("perabel-session"), refreshToken);
});

test("legacy password endpoints are removed and invalid tokens expire the local session", async () => {
  const h = setup({ status: 401, initialCookies: { "perabel-session": "expired" } });
  assert.equal((await h.post("login")).status, 404);
  assert.equal((await h.post("signup")).status, 404);
  assert.equal((await h.post("token")).status, 401);
  assert.equal(h.values.size, 0);
});

test("destinations allow rooms and reject external URLs and encoded redirect tricks", () => {
  const safe = redirectExports.safeDestination;
  for (const path of ["/rooms/ABC123", "/perabel/rooms/ABC123/game", "/perabel/lobby", "/"]) assert.equal(safe(path), path);
  for (const path of ["https://evil.test", "//evil.test", "/\\evil.test", "/%2f%2fevil.test", "/login", "/api/auth/google", "/rooms/ABC123?next=evil", " /rooms/ABC123"]) assert.equal(safe(path), "/perabel/lobby");
});

test("callback cancellation preserves the room destination for a retry", async () => {
  const h = setup({ initialCookies: { "perabel-oauth": JSON.stringify(flow) } });
  const response = await h.get("callback", `?state=${flow.state}&error=access_denied`);
  const url = new URL(response.headers.get("location"), "https://app.example.test");
  assert.equal(url.pathname, "/login");
  assert.equal(url.searchParams.get("next"), flow.next);
  assert.equal(h.requests.length, 0);
});


test("proxy-internal bind addresses never appear in login or callback redirects", async () => {
  const unavailable = setup({ requestBase: "https://0.0.0.0:3000", status: 502 });
  const response = await unavailable.get("google", "?next=/rooms/ABC123");
  assert.equal(response.headers.get("location"), "/login?error=unavailable&next=%2Frooms%2FABC123");
  const success = setup({ requestBase: "https://0.0.0.0:3000", body: { refreshToken }, initialCookies: { "perabel-oauth": JSON.stringify(flow) } });
  assert.equal((await success.get("callback", `?state=${flow.state}&code=code`)).headers.get("location"), flow.next);
});

test("configured public origin validates token requests behind a proxy without trusting forwarded headers", async () => {
  const h = setup({ requestBase: "http://0.0.0.0:3000", appOrigin: "https://app.example.test", initialCookies: { "perabel-session": refreshToken }, body: { accessToken: "short-lived", expiresIn: 900 } });
  assert.equal((await h.post("token")).status, 200);
  assert.equal((await h.post("token", {}, "https://evil.test")).status, 403);
  assert.equal((await h.post("logout", {}, "http://0.0.0.0:3000")).status, 403);
  assert.equal(h.requests.length, 1);
});


test("loopback Google login overrides production settings and binds code exchange to the same callback", async () => {
  for (const host of ["localhost:3000", "127.0.0.1:3000"]) {
    const requestBase = `http://${host}`, redirectUri = `${requestBase}/api/auth/callback`;
    const start = setup({ requestBase, appOrigin: "https://front.example.test", body: { ...flow, url: `https://accounts.google.com/o/oauth2/v2/auth?redirect_uri=${encodeURIComponent(redirectUri)}` } });
    assert.equal((await start.get("google", "?next=/rooms/ABC123/game")).status, 303);
    assert.deepEqual(start.requests[0].body, { redirectUri });
    const cookie = start.values.get("perabel-oauth");
    assert.equal(JSON.parse(cookie).redirectUri, redirectUri);
    assert.equal(start.writes[0].options.secure, false);
    const callback = setup({ requestBase, body: { refreshToken }, initialCookies: { "perabel-oauth": cookie } });
    assert.equal((await callback.get("callback", `?state=${flow.state}&code=local-code`)).headers.get("location"), flow.next);
    assert.deepEqual(callback.requests[0].body, { code: "local-code", verifier: flow.verifier, redirectUri });
    assert.equal(callback.writes[0].options.secure, false);
  }
});
test("local login cannot silently use a production callback or switch callback hosts", async () => {
  const h = setup({ requestBase: "http://localhost:3000", body: { ...flow, url: "https://accounts.google.com/o/oauth2/v2/auth?redirect_uri=https://front.example.test/api/auth/callback" } });
  assert.match((await h.get("google")).headers.get("location"), /error=unavailable/);
  assert.equal(h.values.has("perabel-oauth"), false);
  const callback = setup({ requestBase: "http://localhost:3000", initialCookies: { "perabel-oauth": JSON.stringify({ ...flow, redirectUri: "https://evil.example/api/auth/callback" }) } });
  assert.match((await callback.get("callback", `?state=${flow.state}&code=code`)).headers.get("location"), /error=google/);
  assert.equal(callback.requests.length, 0);
});
test("local container hosts allow local token requests even when APP_ORIGIN is production", async () => {
  const h = setup({ requestBase: "http://0.0.0.0:3000", requestHeaders: { host: "localhost:3000" }, appOrigin: "https://front.example.test", initialCookies: { "perabel-session": refreshToken }, body: { accessToken: "local-token", expiresIn: 900 } });
  assert.equal((await h.post("token", {}, "http://localhost:3000")).status, 200);
  assert.equal((await h.post("logout", {}, "https://evil.example")).status, 403);
  const forwarded = setup({ requestBase: "http://0.0.0.0:3000", appOrigin: "https://front.example.test", requestHeaders: { "x-forwarded-host": "localhost:3000" }, initialCookies: { "perabel-session": refreshToken } });
  assert.equal((await forwarded.post("token", {}, "http://localhost:3000")).status, 403);
});
test("profile photos are forwarded only as bounded image data or an explicit removal", async () => {
  const photo = "data:image/webp;base64,UklGRg==";
  const url = "https://cdn.perabel.net/profiles/123/file.webp";
  const h = setup({ initialCookies: { "perabel-session": "private-refresh" }, body: { userId: "member", nickname: "test", photo: url } });
  const result = await h.post("profile", { nickname: "test", photo });
  assert.equal(result.status, 200);
  assert.equal((await result.json()).photo, url);
  assert.equal(h.requests[0].body.photo, photo);
  for (const bad of [url, "data:image/svg+xml;base64,PHN2Zz4=", "x".repeat(80001), null])
    assert.equal((await h.post("profile", { nickname: "test", photo: bad })).status, 400);
  assert.equal(h.requests.length, 1);
  await h.post("profile", { nickname: "test", photo: "" });
  assert.equal(h.requests[1].body.photo, "");
  const session = setup({ initialCookies: { "perabel-session": "private-refresh" }, body: { authenticated: true, userId: "member", photo: url } });
  assert.equal((await (await session.session()).json()).photo, url);
});

test("one-line bio can be saved and cleared but rejects invalid values", async () => {
  const h = setup({ initialCookies: { "perabel-session": "private-refresh" }, body: { userId: "member", nickname: "test", bio: "오목" } });
  const result = await h.post("profile", { nickname: "test", bio: " 오목 " });
  assert.equal((await result.json()).bio, "오목");
  assert.equal(h.requests[0].body.bio, "오목");
  await h.post("profile", { nickname: "test", bio: "" });
  assert.equal(h.requests[1].body.bio, "");
  for (const bio of ["a\nb", null, 1, "x".repeat(61)])
    assert.equal((await h.post("profile", { nickname: "test", bio })).status, 400);
  assert.equal(h.requests.length, 2);
});
