import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import * as jsx from "react/jsx-runtime";

function harness(request) {
  const exports = {}, states = [], updates = [], destinations = [];
  const dependencies = {
    "react": { useRef: value => ({ current: value }), useState: value => { const index = states.push(value) - 1; return [value, next => { states[index] = next; }]; } },
    "react/jsx-runtime": jsx,
    "next/navigation": { useRouter: () => ({ replace: value => destinations.push(value) }) },
    "lucide-react": { LoaderCircle: () => null, LogOut: () => null },
    "@/features/auth/use-auth-session": { useAuthSession: () => ({ update: value => updates.push(value) }) },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL("../features/auth/logout-button.tsx", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText, { exports, AbortSignal, fetch: request, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : dependencies[name] });
  const button = exports.LogoutButton().props.children[0];
  return { click: button.props.onClick, states, updates, destinations };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test("logout revokes the cookie session before clearing UI and navigating", async () => {
  let finish;
  const h = harness((url, options) => {
    assert.equal(url, "/api/auth/logout");
    assert.equal(options.method, "POST");
    assert.equal(options.cache, "no-store");
    return new Promise(resolve => { finish = resolve; });
  });
  h.click();
  assert.equal(h.updates.length, 0);
  assert.equal(h.destinations.length, 0);
  finish({ ok: true });
  await tick();
  assert.deepEqual(JSON.parse(JSON.stringify(h.updates)), [{ authenticated: false, userId: null }]);
  assert.deepEqual(h.destinations, ["/login"]);
});

test("failed logout retains the current session and permits a retry", async () => {
  let calls = 0;
  const h = harness(async () => ({ ok: ++calls > 1 }));
  h.click();
  await tick();
  assert.equal(h.updates.length, 0);
  assert.equal(h.destinations.length, 0);
  assert.equal(h.states[0], false);
  assert.match(h.states[1], /로그아웃 실패/);
  h.click();
  await tick();
  assert.equal(h.updates.length, 1);
});

test("repeated clicks share the pending logout instead of revoking twice", async () => {
  let calls = 0, finish;
  const h = harness(() => { calls++; return new Promise(resolve => { finish = resolve; }); });
  h.click(); h.click();
  assert.equal(calls, 1);
  finish({ ok: true });
  await tick();
  assert.equal(h.updates.length, 1);
});
