import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as zustand from "zustand/vanilla";

const exports = {};
vm.runInNewContext(ts.transpileModule(
  readFileSync(new URL("../features/auth/auth-session.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText, {
  exports, AbortController, AbortSignal,
  require: name => {
    if (name === "zustand/vanilla") return zustand;
    throw new Error(`Unexpected dependency: ${name}`);
  },
});
const { createSessionStore, createSessionSync } = exports;
const signedOut = { authenticated: false, userId: null };
const signedIn = { authenticated: true, userId: "member" };
const response = session => new Response(JSON.stringify(session), { status: 200 });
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

test("failed validation clears the current session and permits retry", async () => {
  const store = createSessionStore();
  store.getState().update(signedIn);
  let calls = 0;
  const sync = createSessionSync(store, async () => {
    if (++calls === 1) throw new Error("Offline");
    return response(signedOut);
  });
  await sync.refresh();
  assert.equal(store.getState().userId, null);
  assert.equal(store.getState().ready, true);
  await sync.refresh();
  assert.equal(store.getState().authenticated, false);
  sync.dispose();
});

test("a failed initial read releases the loading state", async () => {
  const store = createSessionStore();
  const sync = createSessionSync(store, async () => new Response(null, { status: 503 }));
  await sync.refresh();
  assert.equal(store.getState().ready, true);
  assert.equal(store.getState().authenticated, false);
  sync.dispose();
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
