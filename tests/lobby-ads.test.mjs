import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
const code = ts.transpileModule(readFileSync(new URL('../features/ads/ad-pages.ts', import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { isAdPage, isAdHost } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

test('ads: only the lobby and the menus have them', () => {
  for (const page of ['/', '/en', '/ja', '/solo', '/solo/', '/simulation']) assert.equal(isAdPage(page), true, page);
  for (const page of ['/solo/petris', '/simulation/rps', '/rooms/ABC123', '/rooms/ABC123/game', '/perabel/ABC123', '/login', '/admin', '/privacy', '/terms'])
    assert.equal(isAdPage(page), false, page);
});

test('ads: only the real site asks for them', () => {
  assert.equal(isAdHost('perabel.net'), true);
  for (const host of ['develop.perabel.net', 'localhost', 'perabel.net.example.com']) assert.equal(isAdHost(host), false, host);
});
