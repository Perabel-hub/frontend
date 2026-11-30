import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
function harness({ cookie = 'private-refresh', status = 200, tokenStatus = 200 } = {}) {
  const calls = [], exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../app/api/admin/overview/route.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, {
    exports, Response, AbortSignal, process: { env: { AUTH_API_URL: 'https://backend.test/' } },
    require: () => ({ cookies: async () => ({ get: () => cookie ? { value: cookie } : undefined }) }),
    fetch: async (url, options) => { calls.push({ url, ...options }); return Response.json(url.includes('/auth/') ? { accessToken: 'private-access' } : { metrics: { rooms: 3 } }, { status: url.includes('/auth/') ? tokenStatus : status }); },
  });
  return { calls, get: exports.GET };
}
test('admin proxy denies anonymous requests without contacting the backend', async () => {
  const h = harness({ cookie: '' }); assert.equal((await h.get()).status, 401); assert.equal(h.calls.length, 0);
});
test('admin proxy checks the backend with a cookie-derived token and preserves 403 without exposing credentials', async () => {
  const h = harness({ status: 403 }); const response = await h.get();
  assert.equal(response.status, 403); assert.equal(h.calls[1].headers.Authorization, 'Bearer private-access');
  assert.equal(h.calls[0].url, 'https://backend.test/auth/accessToken');
  assert.equal(JSON.stringify(await response.json()).includes('private-'), false);
});
test('successful admin data is never cached and expired sessions never reach the admin endpoint', async () => {
  const h = harness(); const response = await h.get(); assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal((await response.json()).metrics.rooms, 3);
  const expired = harness({ tokenStatus: 401 }); assert.equal((await expired.get()).status, 401); assert.equal(expired.calls.length, 1);
});
