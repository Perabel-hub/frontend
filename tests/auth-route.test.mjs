import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import nextServer from "next/server.js";

// Exercise the route with real Request/Response objects and isolated API/cookie adapters.
const source = ts.transpileModule(
  readFileSync(new URL("../app/api/auth/[action]/route.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function setup({ status = 200, body = {}, initialCookies = {}, networkError = false } = {}) {
  const values = new Map(Object.entries(initialCookies));
  const writes = [];
  const requests = [];
  const jar = {
    get: (name) => values.has(name) ? { value: values.get(name) } : undefined,
    set: (name, value, options) => { values.set(name, value); writes.push({ name, value, options }); },
    delete: (name) => values.delete(name),
  };
  const exports = {};
  vm.runInNewContext(source, {
    exports,
    require: (name) => {
      if (name === "next/headers") return { cookies: async () => jar };
      if (name === "next/server") return nextServer;
      throw new Error(`Unexpected route dependency: ${name}`);
    },
    process: { env: { NODE_ENV: "production", AUTH_API_URL: "https://api.example.test/" } },
    URL,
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
      new Request(`https://app.example.test/api/auth/${action}`, {
        method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify(payload),
      }),
      { params: Promise.resolve({ action }) },
    ),
    session: () => exports.GET(new Request("https://app.example.test/api/auth/session"), {
      params: Promise.resolve({ action: "session" }),
    }),
  };
}

test("login forwards only credentials, keeps tokens HttpOnly, and restores the session", async () => {
  const h = setup({ body: { accessToken: "private-access", refreshToken: "private-refresh" } });
  const response = await h.post("login", { id: " member ", password: "secret", extra: "ignored" });
  assert.equal(response.status, 200);
  assert.deepEqual(h.requests[0].body, { id: "member", password: "secret" });
  assert.equal(h.requests[0].url, "https://api.example.test/auth/login");
  assert.equal(h.requests[0].method, "POST");
  assert.equal(h.requests[0].headers["Content-Type"], "application/json");
  assert.deepEqual(await response.json(), { authenticated: true, userId: "member" });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(h.values.get("moa-refresh-token"), "private-refresh");
  for (const { options } of h.writes) {
    assert.equal(options.httpOnly, true);
    assert.equal(options.secure, true);
    assert.equal(options.sameSite, "lax");
  }
  assert.deepEqual(await (await h.session()).json(), { authenticated: true, userId: "member" });
});

test("nested token responses also establish a session", async () => {
  const h = setup({ body: { data: { refreshToken: "nested-refresh" } } });
  assert.equal((await h.post("login", { id: "member", password: "secret" })).status, 200);
  assert.equal(h.values.get("moa-refresh-token"), "nested-refresh");
});

test("a successful login without a token cannot create a logged-in state", async () => {
  const h = setup({ body: { refreshToken: "  " } });
  assert.equal((await h.post("login", { id: "member", password: "secret" })).status, 502);
  assert.equal(h.writes.length, 0);
  assert.deepEqual(await (await h.session()).json(), { authenticated: false, userId: null });
});

test("signup without a token succeeds without creating a session", async () => {
  const h = setup({ status: 201, body: { id: "member" } });
  const response = await h.post("signup", { id: "member", password: "secret" });
  assert.equal(response.status, 200);
  assert.equal(h.requests[0].url, "https://api.example.test/auth/signup");
  assert.deepEqual(await response.json(), { authenticated: false, userId: null });
  assert.equal(h.writes.length, 0);
});

test("signup with direct or nested tokens still requires a separate login", async () => {
  for (const body of [{ refreshToken: "signup-refresh" }, { data: { refreshToken: "signup-refresh" } }]) {
    const h = setup({ status: 201, body });
    assert.deepEqual(await (await h.post("signup", { id: "member", password: "secret" })).json(), {
      authenticated: false, userId: null,
    });
    assert.equal(h.writes.length, 0);
    assert.deepEqual(await (await h.session()).json(), { authenticated: false, userId: null });
  }
});

test("failed login propagates validation errors without setting cookies", async () => {
  const h = setup({ status: 401, body: { message: ["Invalid credentials"] } });
  const response = await h.post("login", { id: "member", password: "wrong" });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { message: "Invalid credentials" });
  assert.equal(h.writes.length, 0);
});

test("logout sends the stored refresh token and clears both cookies", async () => {
  for (const status of [204, 401]) {
    const h = setup({ status, initialCookies: { "moa-refresh-token": "stored", "moa-user-id": "member" } });
    const response = await h.post("logout", { refreshToken: "untrusted-client-value" });
    assert.equal(h.requests[0].url, "https://api.example.test/auth/logout");
    assert.deepEqual(h.requests[0].body, { refreshToken: "stored" });
    assert.equal(response.status, 200);
    assert.equal(h.values.size, 0);
    assert.deepEqual(await (await h.session()).json(), { authenticated: false, userId: null });
  }
});

test("logout failure keeps the token available for retry", async () => {
  for (const networkError of [false, true]) {
    const h = setup({ status: 503, networkError, initialCookies: { "moa-refresh-token": "stored" } });
    assert.equal((await h.post("logout")).status, networkError ? 502 : 503);
    assert.equal(h.values.get("moa-refresh-token"), "stored");
  }
});

test("logout without a token is idempotent and does not call the API", async () => {
  const h = setup({ initialCookies: { "moa-user-id": "stale" } });
  assert.equal((await h.post("logout")).status, 200);
  assert.equal(h.requests.length, 0);
  assert.equal(h.values.size, 0);
});

test("reject invalid input, unknown actions, and cross-origin writes before API calls", async () => {
  const h = setup();
  assert.equal((await h.post("login", { id: "  ", password: "secret" })).status, 400);
  assert.equal((await h.post("login", { id: "member" })).status, 400);
  assert.equal((await h.post("unknown")).status, 404);
  assert.equal((await h.post("logout", {}, "https://other.example.test")).status, 403);
  assert.equal(h.requests.length, 0);
});
