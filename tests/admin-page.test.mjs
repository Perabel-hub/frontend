import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';

function harness({ cookie = 'private-refresh', status = 200, session = { authenticated: true, userId: 'user', isAdmin: false }, failure } = {}) {
  const calls = [], exports = {};
  const dashboard = () => {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../app/(main)/admin/page.tsx', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports, AbortSignal, process: { env: { AUTH_API_URL: 'https://backend.test/' } },
    require(name) {
      return {
        'next/headers': { cookies: async () => ({ get: () => cookie ? { value: cookie } : undefined }) },
        'next/navigation': { redirect: path => { throw new Error(`redirect:${path}`); } },
        '@/features/admin/admin-dashboard': { AdminDashboard: dashboard },
        'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
      }[name];
    },
    fetch: async (url, options) => {
      calls.push({ url, ...options });
      if (failure) throw failure;
      return Response.json(session, { status });
    },
  });
  return { calls, dashboard, render: exports.default };
}

test('anonymous and expired sessions cannot render the admin page', async () => {
  const anonymous = harness({ cookie: '' });
  await assert.rejects(anonymous.render(), /redirect:\/login\?next=%2Fadmin/);
  assert.equal(anonymous.calls.length, 0);
  await assert.rejects(harness({ status: 401 }).render(), /redirect:\/login/);
});

test('ordinary users and non-boolean admin claims never render the dashboard', async () => {
  for (const isAdmin of [false, undefined, 'true', 1]) {
    await assert.rejects(harness({ session: { authenticated: true, userId: 'user', isAdmin } }).render(), /^Error: redirect:\/$/);
  }
  await assert.rejects(harness({ session: { authenticated: false, userId: 'user', isAdmin: true } }).render(), /redirect:\/login/);
});

test('only a validated administrator renders the dashboard and session checks bypass caching', async () => {
  const h = harness({ session: { authenticated: true, userId: 'admin', isAdmin: true } });
  assert.equal((await h.render()).type, h.dashboard);
  assert.equal(h.calls[0].url, 'https://backend.test/auth/session');
  assert.equal(h.calls[0].cache, 'no-store');
  assert.equal(JSON.parse(h.calls[0].body).refreshToken, 'private-refresh');
});

test('failed authority checks never fall back to rendering the dashboard', async () => {
  await assert.rejects(harness({ status: 503 }).render());
  await assert.rejects(harness({ failure: new Error('unavailable') }).render());
  await assert.rejects(harness({ session: null }).render());
});
