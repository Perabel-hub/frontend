import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as zustand from "zustand/vanilla";

const exports = {}, retries = [];
vm.runInNewContext(ts.transpileModule(
  readFileSync(new URL("../features/auth/auth-session.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText, {
  exports, AbortController, AbortSignal,
  setTimeout: (callback, delay) => { retries.push({ callback, delay }); return retries.length; },
  clearTimeout: id => { if (id) retries[id - 1].cleared = true; },
  require: name => {
    if (name === "zustand/vanilla") return zustand;
    throw new Error(`Unexpected dependency: ${name}`);
  },
});
const { createSessionStore, createSessionSync } = exports;
const signedOut = { authenticated: false, userId: null };
const signedIn = { authenticated: true, userId: "member" };
const response = session => new Response(JSON.stringify(session), { status: 200 });
test("nicknames refresh from the account and stale saves cannot update another account or a signed-out session", async () => {
  const store = createSessionStore();
  store.getState().update({ ...signedIn, nickname: "이전 이름" });
  assert.equal(store.getState().setNickname("other", "잘못된 이름"), false);
  assert.equal(store.getState().nickname, "이전 이름");
  assert.equal(store.getState().setNickname("member", "새 이름"), true);
  const sync = createSessionSync(store, async () => response({ ...signedIn, nickname: "계정 이름" }));
  await sync.refresh();
  assert.equal(store.getState().nickname, "계정 이름");
  store.getState().update(signedOut);
  assert.equal(store.getState().nickname, null);
  assert.equal(store.getState().setNickname("member", "늦게 도착한 저장"), false);
  sync.dispose();
});
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test("session stores are isolated between providers", () => {
  const first = createSessionStore();
  const second = createSessionStore();
  first.getState().update(signedIn);
  assert.equal(first.getState().userId, "member");
  assert.equal(second.getState().authenticated, false);
  assert.equal(second.getState().ready, false);
});

test("overlapping session reads share one request and refresh again later", async () => {
  const store = createSessionStore();
  const pending = deferred();
  let calls = 0;
  const sync = createSessionSync(store, async (url, options) => {
    calls++;
    assert.equal(url, "/api/auth/session");
    assert.equal(options.cache, "no-store");
    return calls === 1 ? pending.promise : response(signedOut);
  });
  const first = sync.refresh();
  assert.equal(sync.refresh(), first);
  assert.equal(calls, 1);
  pending.resolve(response(signedIn));
  await first;
  assert.equal(store.getState().ready, true);
  assert.equal(store.getState().userId, "member");
  await sync.refresh();
  assert.equal(calls, 2);
  assert.equal(store.getState().authenticated, false);
  sync.dispose();
});

test("late reads cannot overwrite a newer login or logout", async () => {
  for (const [oldSession, newSession] of [[signedOut, signedIn], [signedIn, signedOut]]) {
    const store = createSessionStore();
    const pending = deferred();
    const sync = createSessionSync(store, () => pending.promise);
    const read = sync.refresh();
    store.getState().update(newSession);
    const updated = store.getState();
    pending.resolve(response(oldSession));
    await read;
    assert.equal(store.getState(), updated);
    sync.dispose();
  }
});

test("an outage keeps the signed-in session and retries until the server answers", async () => {
  const store = createSessionStore();
  store.getState().update(signedIn);
  let calls = 0;
  const sync = createSessionSync(store, async () => {
    if (++calls <= 6) return new Response(null, { status: 503 });
    return response(signedOut);
  });
  retries.length = 0;
  await sync.refresh();
  for (let i = 0; i < 5; i++) {
    assert.equal(store.getState().userId, "member");
    retries.at(-1).callback();
    await sync.refresh();
  }
  assert.deepEqual(retries.map(retry => retry.delay), [1000, 2000, 4000, 8000, 15000, 15000]);
  assert.equal(store.getState().userId, "member");
  await sync.refresh();
  assert.equal(store.getState().authenticated, false);
  assert.equal(retries.length, 6);
  sync.dispose();
});

test("a failed initial read is retried before the page treats the visitor as signed out", async () => {
  const store = createSessionStore();
  const sync = createSessionSync(store, async () => { throw new Error("Offline"); });
  retries.length = 0;
  for (let i = 0; i < 3; i++) await sync.refresh();
  assert.equal(store.getState().ready, false);
  await sync.refresh();
  assert.equal(store.getState().ready, true);
  assert.equal(store.getState().authenticated, false);
  sync.dispose();
  assert.equal(retries.at(-1).cleared, true);
});

test("disposing cancels requests and prevents updates from the old provider", async () => {
  const store = createSessionStore();
  const initial = store.getState();
  const pending = deferred();
  let signal;
  let calls = 0;
  const sync = createSessionSync(store, (_url, options) => {
    calls++;
    signal = options.signal;
    return pending.promise;
  });
  const read = sync.refresh();
  sync.dispose();
  assert.equal(signal.aborted, true);
  pending.resolve(response(signedIn));
  await read;
  await sync.refresh();
  assert.equal(store.getState(), initial);
  assert.equal(calls, 1);
});
test("account photo persists across refresh and is cleared on logout", async () => {
  const store = createSessionStore();
  const photo = "https://cdn.perabel.net/profiles/123/example.webp";
  store.getState().update({ ...signedIn, photo });
  assert.equal(store.getState().photo, photo);
  assert.equal(store.getState().setNickname("other", "test", ""), false);
  assert.equal(store.getState().setNickname("member", "test", ""), true);
  assert.equal(store.getState().photo, "");
  await createSessionSync(store, async () => response({ ...signedIn, photo })).refresh();
  assert.equal(store.getState().photo, photo);
  store.getState().update(signedOut);
  assert.equal(store.getState().photo, null);
});
