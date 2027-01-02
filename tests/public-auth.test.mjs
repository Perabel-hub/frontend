import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';
function harness(pathname, authenticated) {
  const exports = {}, routes = [];
  const deps = {
    react: { useEffect: effect => effect() }, 'react/jsx-runtime': { jsx: () => 'loading' },
    'next/navigation': { usePathname: () => pathname, useRouter: () => ({ replace: path => routes.push(path) }) },
    '@/features/auth/use-auth-session': { useAuthSession: () => ({ ready: true, authenticated }) },
    '@/features/auth/auth-loading': {}, '@/features/auth/redirect': { safeDestination: value => value },
  };
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../features/auth/auth-guard.tsx', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, { exports, require: name => name==='@/features/i18n/language-provider' ? {useTranslation:()=>key=>key} : deps[name] });
  return { routes, result: exports.AuthGuard({ children: 'content' }) };
}
test('anonymous visitors can browse room finders while room and admin routes require login', () => {
  for (const path of ['/', '/en', '/ja', '/perabel', '/perabel/lobby', '/perabel/robby', '/solo', '/solo/petris', '/solo/tetris', '/solo/blocks', '/simulation', '/simulation/rps']) {
    const h = harness(path, false); assert.equal(h.result, 'content'); assert.equal(h.routes.length, 0);
  }
  for (const path of ['/rooms/ABC123', '/rooms/ABC123/game', '/admin', '/solobox', '/enter']) {
    const h = harness(path, false); assert.equal(h.result, 'loading'); assert.equal(h.routes[0], `/login?next=${encodeURIComponent(path)}`);
    assert.equal(harness(path, true).result, 'content');
  }
});
