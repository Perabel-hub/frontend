import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
function harness({ cookie = 'private-refresh', status = 200 } = {}) {
  const calls = [], exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../app/api/admin/maintenance/route.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports, URL, Response, AbortSignal, process: { env: { AUTH_API_URL: 'https://backend.test/', APP_ORIGIN: 'https://front.test' } },
    require: () => ({ cookies: async () => ({ get: () => cookie ? { value: cookie } : undefined }) }),
    fetch: async (url, options) => { calls.push({ url, ...options }); return Response.json(url.includes('/auth/') ? { accessToken: 'private-access' } : { mode: 'draining' }, { status: url.includes('/auth/') ? 200 : status }); },
  });
  return { calls, post: (locked, origin = 'https://front.test') => exports.POST(new Request('https://front.test/api/admin/maintenance', { method: 'POST', headers: { origin, 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' }, body: JSON.stringify({ locked }) })) };
}
test('maintenance rejects cross-origin, malformed lock state and unauthenticated requests', async () => {
  const h = harness();
  assert.equal((await h.post(true, 'https://evil.test')).status, 403);
  assert.equal((await h.post('true')).status, 400);
  assert.equal(h.calls.length, 0);
  const guest = harness({ cookie: '' });
  assert.equal((await guest.post(true)).status, 401);
  assert.equal(guest.calls.length, 0);
});
test('maintenance forwards only cookie-derived authorization and lock state; preserves denied access', async () => {
  const h = harness({ status: 403 });
  assert.equal((await h.post(true)).status, 403);
  assert.equal(h.calls[1].headers.Authorization, 'Bearer private-access');
  assert.equal(h.calls[1].url, 'https://backend.test/admin/maintenance');
  assert.deepEqual(JSON.parse(h.calls[1].body), { locked: true });
  const ok = harness();
  const response = await ok.post(false);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).mode, 'draining');
});
